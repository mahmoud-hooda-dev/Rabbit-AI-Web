import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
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
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { ChatMessage, ChatSession } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleAccount(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  await upsertUserProfile(user);
  return user;
}

export async function signOutGoogleAccount(): Promise<void> {
  await signOut(auth);
}

export async function upsertUserProfile(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: (user.displayName || 'Rabbit User').slice(0, 120),
        email: (user.email || '').slice(0, 200),
        photoURL: (user.photoURL || '').slice(0, 600),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          uid: user.uid,
          displayName: (user.displayName || 'Rabbit User').slice(0, 120),
          email: (user.email || '').slice(0, 200),
          photoURL: (user.photoURL || '').slice(0, 600),
          createdAt: snap.data().createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function syncChatSessionToFirestore(
  uid: string,
  session: ChatSession
): Promise<void> {
  const chatPath = `users/${uid}/chats/${session.id}`;
  const chatRef = doc(db, 'users', uid, 'chats', session.id);

  try {
    const existingSnap = await getDoc(chatRef);
    const safeTitle = (session.title || 'New Chat').slice(0, 160);
    await setDoc(chatRef, {
      id: session.id,
      ownerId: uid,
      title: safeTitle,
      messageCount: session.messages.length,
      createdAt: existingSnap.exists()
        ? existingSnap.data().createdAt ?? serverTimestamp()
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const msg of session.messages) {
      const msgPath = `${chatPath}/messages/${msg.id}`;
      const msgRef = doc(db, 'users', uid, 'chats', session.id, 'messages', msg.id);
      try {
        const msgSnap = await getDoc(msgRef);
        const safeContent = (msg.content || '').slice(0, 32000);
        if (!msgSnap.exists()) {
          await setDoc(msgRef, {
            id: msg.id,
            ownerId: uid,
            chatId: session.id,
            role: msg.role,
            content: safeContent,
            createdAt: serverTimestamp(),
          });
        } else if (msgSnap.data().content !== safeContent) {
          await setDoc(
            msgRef,
            {
              id: msg.id,
              ownerId: uid,
              chatId: session.id,
              role: msg.role,
              content: safeContent,
              createdAt: msgSnap.data().createdAt ?? serverTimestamp(),
            },
            { merge: true }
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, msgPath);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, chatPath);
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

export async function deleteChatFromFirestore(uid: string, chatId: string): Promise<void> {
  const chatPath = `users/${uid}/chats/${chatId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'chats', chatId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, chatPath);
  }
}
