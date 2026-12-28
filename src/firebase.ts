import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type AuthProvider,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { ChatMessage, ChatSession } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Embedded iframes or strict privacy browsers can manage in-memory persistence
});

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');

export type AuthProviderKind = 'google' | 'apple';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Firestore connection on startup
export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testFirestoreConnection();

export function formatFirebaseAuthError(
  error: unknown,
  provider: AuthProviderKind = 'google'
): string {
  const errObj = error as { code?: string; message?: string } | null;
  const code = (errObj?.code || '').toLowerCase();
  const rawMessage = errObj?.message || (error instanceof Error ? error.message : String(error || ''));
  const combined = `${code} ${rawMessage}`.toLowerCase();
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
  const providerLabel = provider === 'apple' ? 'Apple' : 'Google';

  if (
    combined.includes('auth/popup-closed-by-user') ||
    combined.includes('auth/cancelled-popup-request')
  ) {
    return `${providerLabel} sign-in window was closed before completing.`;
  }

  if (combined.includes('auth/unauthorized-domain')) {
    return `Domain "${host}" is not authorized yet for sign-in. Open Firebase Console → Authentication → Settings → Authorized domains and add "${host}".`;
  }

  if (combined.includes('auth/operation-not-allowed')) {
    if (provider === 'apple') {
      return 'Apple Sign-In is not enabled yet in Firebase Console. Open Firebase Console → Authentication → Sign-in method → Apple to enable it.';
    }
    return 'Google Sign-In is not enabled yet in Firebase Console → Authentication → Sign-in method.';
  }

  if (combined.includes('auth/popup-blocked')) {
    return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
  }

  if (combined.includes('auth/account-exists-with-different-credential')) {
    return 'An account with this email already exists using a different sign-in method. Sign in with your original provider first.';
  }

  if (combined.includes('auth/network-request-failed')) {
    return 'Network error while connecting to authentication. Check your internet connection and try again.';
  }

  if (combined.includes('auth/too-many-requests')) {
    return 'Too many sign-in attempts. Please wait a moment and try again.';
  }

  if (combined.includes('auth/internal-error') || combined.includes('auth/invalid-credential')) {
    if (provider === 'apple') {
      return 'Apple Sign-In configuration is incomplete in Firebase Console (Service ID / Key ID / Team ID).';
    }
    return 'Unable to complete authentication right now. Please try again.';
  }

  // Never expose raw JSON or scary Firebase internal blobs
  if (rawMessage.trim().startsWith('{')) {
    return `Signed in with ${providerLabel}, but cloud sync could not complete right now.`;
  }

  const cleaned = rawMessage
    .replace(/^Firebase:\s*/i, '')
    .replace(/\(auth\/[^)]+\)\.?/gi, '')
    .trim();

  return cleaned || `Unable to sign in with ${providerLabel} right now.`;
}

function isInsideIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

async function signInWithProvider(
  provider: AuthProvider,
  providerKind: AuthProviderKind
): Promise<User> {
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    void upsertUserProfile(user).catch((syncErr) => {
      console.warn(`Profile sync deferred after ${providerKind} login:`, syncErr);
    });
    return user;
  } catch (err: unknown) {
    const errCode = ((err as { code?: string })?.code || '').toLowerCase();
    // Only use redirect fallback on standalone top-level tabs when popup is blocked
    if (errCode === 'auth/popup-blocked' && !isInsideIframe()) {
      await signInWithRedirect(auth, provider);
    }
    throw err;
  }
}

export async function completePendingAuthRedirect(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      void upsertUserProfile(result.user).catch(() => {});
      return result.user;
    }
  } catch {
    // Ignore stale redirect errors on normal page loads
  }
  return null;
}

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleAccount(): Promise<User> {
  return signInWithProvider(googleProvider, 'google');
}

export async function signInWithAppleAccount(): Promise<User> {
  return signInWithProvider(appleProvider, 'apple');
}

export async function signOutGoogleAccount(): Promise<void> {
  await signOut(auth);
}

export async function upsertUserProfile(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const fallbackName =
    user.displayName ||
    (user.email ? user.email.split('@')[0] : '') ||
    'Rabbit User';

  try {
    const snap = await getDocFromServer(ref).catch(() => getDoc(ref));
    if (!snap.exists()) {
      try {
        await setDoc(ref, {
          uid: user.uid,
          displayName: fallbackName.slice(0, 120),
          email: (user.email || '').slice(0, 200),
          photoURL: (user.photoURL || '').slice(0, 600),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (createErr) {
        const retrySnap = await getDocFromServer(ref).catch(() => null);
        if (retrySnap?.exists()) {
          await updateDoc(ref, {
            displayName: fallbackName.slice(0, 120),
            email: (user.email || retrySnap.data().email || '').slice(0, 200),
            photoURL: (user.photoURL || retrySnap.data().photoURL || '').slice(0, 600),
            updatedAt: serverTimestamp(),
          });
        } else {
          throw createErr;
        }
      }
    } else {
      await updateDoc(ref, {
        displayName: fallbackName.slice(0, 120),
        email: (user.email || snap.data().email || '').slice(0, 200),
        photoURL: (user.photoURL || snap.data().photoURL || '').slice(0, 600),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

const chatSyncLocks = new Map<string, Promise<void>>();

function isValidFirestoreId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

export async function syncChatSessionToFirestore(
  uid: string,
  session: ChatSession
): Promise<void> {
  if (!isValidFirestoreId(uid) || !isValidFirestoreId(session.id)) {
    return;
  }

  const lockKey = `${uid}:${session.id}`;
  const prev = chatSyncLocks.get(lockKey) ?? Promise.resolve();

  const task = prev
    .catch(() => {
      // Allow subsequent syncs for the same chat to proceed even if a previous attempt failed
    })
    .then(async () => {
      const chatPath = `users/${uid}/chats/${session.id}`;
      const chatRef = doc(db, 'users', uid, 'chats', session.id);

      try {
        const safeTitle = (session.title || '').trim().slice(0, 160) || 'New Chat';
        const validMessages = session.messages.filter((m) => isValidFirestoreId(m.id));
        const existingSnap = await getDocFromServer(chatRef).catch(() => getDoc(chatRef));

        if (!existingSnap.exists()) {
          try {
            await setDoc(chatRef, {
              id: session.id,
              ownerId: uid,
              title: safeTitle,
              messageCount: validMessages.length,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (createErr) {
            // Concurrent tab or auto-title sync may have just created this chat doc;
            // switch to updateDoc so createdAt remains untouched per security rules.
            const retrySnap = await getDocFromServer(chatRef).catch(() => null);
            if (retrySnap?.exists()) {
              await updateDoc(chatRef, {
                title: safeTitle,
                messageCount: validMessages.length,
                updatedAt: serverTimestamp(),
              });
            } else {
              throw createErr;
            }
          }
        } else {
          await updateDoc(chatRef, {
            title: safeTitle,
            messageCount: validMessages.length,
            updatedAt: serverTimestamp(),
          });
        }

        for (const msg of validMessages) {
          const msgPath = `${chatPath}/messages/${msg.id}`;
          const msgRef = doc(db, 'users', uid, 'chats', session.id, 'messages', msg.id);
          try {
            const msgSnap = await getDocFromServer(msgRef).catch(() => getDoc(msgRef));
            const safeContent = (msg.content || '').slice(0, 32000);
            if (!msgSnap.exists()) {
              try {
                await setDoc(msgRef, {
                  id: msg.id,
                  ownerId: uid,
                  chatId: session.id,
                  role: msg.role === 'assistant' ? 'assistant' : 'user',
                  content: safeContent,
                  createdAt: serverTimestamp(),
                });
              } catch (msgCreateErr) {
                const retryMsgSnap = await getDocFromServer(msgRef).catch(() => null);
                if (retryMsgSnap?.exists()) {
                  if (retryMsgSnap.data().content !== safeContent) {
                    await updateDoc(msgRef, { content: safeContent });
                  }
                } else {
                  throw msgCreateErr;
                }
              }
            } else if (msgSnap.data().content !== safeContent) {
              await updateDoc(msgRef, { content: safeContent });
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, msgPath);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, chatPath);
      }
    });

  chatSyncLocks.set(lockKey, task);
  try {
    await task;
  } finally {
    if (chatSyncLocks.get(lockKey) === task) {
      chatSyncLocks.delete(lockKey);
    }
  }
}

export async function loadUserChatsFromFirestore(uid: string): Promise<ChatSession[]> {
  const chatsPath = `users/${uid}/chats`;
  try {
    const q = query(
      collection(db, 'users', uid, 'chats'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    const loaded: ChatSession[] = [];

    for (const chatDoc of snap.docs) {
      const d = chatDoc.data();
      const msgsPath = `${chatsPath}/${chatDoc.id}/messages`;
      let messages: ChatMessage[] = [];
      try {
        const mq = query(
          collection(db, 'users', uid, 'chats', chatDoc.id, 'messages'),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'asc'),
          limit(100)
        );
        const msgSnap = await getDocs(mq);
        messages = msgSnap.docs.map((md) => {
          const m = md.data();
          const ts = m.createdAt?.toMillis ? m.createdAt.toMillis() : Date.now();
          return {
            id: String(m.id || md.id),
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: String(m.content || ''),
            createdAt: ts,
          };
        });
      } catch (msgErr) {
        handleFirestoreError(msgErr, OperationType.LIST, msgsPath);
      }

      const createdMs = d.createdAt?.toMillis ? d.createdAt.toMillis() : Date.now();
      const updatedMs = d.updatedAt?.toMillis ? d.updatedAt.toMillis() : Date.now();
      loaded.push({
        id: String(d.id || chatDoc.id),
        title: String(d.title || 'New Chat'),
        createdAt: createdMs,
        updatedAt: updatedMs,
        messages,
      });
    }

    return loaded;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chatsPath);
  }
}

export async function renameChatInFirestore(
  uid: string,
  chatId: string,
  newTitle: string
): Promise<void> {
  if (!uid || !isValidFirestoreId(chatId)) return;
  const safeTitle = newTitle.trim().slice(0, 160) || 'New Chat';
  const lockKey = `${uid}:${chatId}`;
  const prev = chatSyncLocks.get(lockKey) ?? Promise.resolve();

  const task = prev
    .catch(() => {
      // Allow subsequent operations even if an earlier sync failed
    })
    .then(async () => {
      const chatPath = `users/${uid}/chats/${chatId}`;
      const chatRef = doc(db, 'users', uid, 'chats', chatId);
      try {
        const snap = await getDocFromServer(chatRef).catch(() => getDoc(chatRef));
        if (!snap.exists()) return;
        await updateDoc(chatRef, {
          title: safeTitle,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, chatPath);
      }
    });

  chatSyncLocks.set(lockKey, task);
  try {
    await task;
  } finally {
    if (chatSyncLocks.get(lockKey) === task) {
      chatSyncLocks.delete(lockKey);
    }
  }
}

export async function deleteChatFromFirestore(uid: string, chatId: string): Promise<void> {
  const chatPath = `users/${uid}/chats/${chatId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'chats', chatId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, chatPath);
  }
}
