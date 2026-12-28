import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Download,
  Info,
  Loader2,
  LogIn,
  LogOut,
  Map as MapIcon,
  MessageSquare,
  Newspaper,
  PanelLeftClose,
  Pencil,
  Plus,
  Settings,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { AuthUserProfile, ChatSession } from '../types';
import { ZYNXOS_PORTAL_URL } from '../models';
import type { UITranslations } from '../i18n';
import { BrandPerspectiveHeader } from './RabbitLogo';

interface SidebarDrawerProps {
  isOpen: boolean;
  isMobileDrawer: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  activeSessionId: string;
  activeTab: 'chat' | 'map' | 'about';
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onRenameSession: (id: string, newTitle: string) => void;
  onAutoTitleSession?: (id: string) => void;
  autoNamingSessionId?: string | null;
  onDeleteSession: (id: string) => void;
  onOpenSettings: () => void;
  onOpenAboutTab: () => void;
  onOpenPortal: () => void;
  onOpenMapTab: () => void;
  isOnline?: boolean;
  authUser: AuthUserProfile | null;
  isOwner: boolean;
  onOpenAuthModal: () => void;
  onSignOut: () => void;
  pwaInstall: {
    isInstallable: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    install: () => Promise<boolean>;
  };
  onOpenIOSGuide: () => void;
  isThinking: boolean;
  t: UITranslations;
  introClassName?: string;
  introStyle?: React.CSSProperties;
}

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  isOpen,
  isMobileDrawer,
  onClose,
  sessions,
  activeSessionId,
  activeTab,
  onSelectSession,
  onNewChat,
  onRenameSession,
  onAutoTitleSession,
  autoNamingSessionId = null,
  onDeleteSession,
  onOpenSettings,
  onOpenAboutTab,
  onOpenPortal,
  onOpenMapTab,
  isOnline = true,
  authUser,
  isOwner,
  onOpenAuthModal,
  onSignOut,
  pwaInstall,
  onOpenIOSGuide,
  isThinking,
  t,
  introClassName = '',
  introStyle,
}) => {
  const [mobileMounted, setMobileMounted] = useState(isOpen);
  const [mobileVisible, setMobileVisible] = useState(isOpen);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const beginRename = (session: ChatSession) => {
    setEditingSessionId(session.id);
    setDraftTitle(session.title || 'New Chat');
  };

  const commitRename = (session: ChatSession) => {
    const cleaned = draftTitle.trim().slice(0, 80);
    setEditingSessionId(null);
    if (cleaned && cleaned !== (session.title || '').trim()) {
      onRenameSession(session.id, cleaned);
    }
  };

  const cancelRename = () => {
    setEditingSessionId(null);
    setDraftTitle('');
  };

  useEffect(() => {
    if (!isMobileDrawer) return;
    if (isOpen) {
      setMobileMounted(true);
      const raf = requestAnimationFrame(() => setMobileVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setMobileVisible(false);
      const timer = window.setTimeout(() => setMobileMounted(false), 300);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, isMobileDrawer]);

  if (isMobileDrawer && !mobileMounted) return null;

  const content = (
    <aside
      aria-label="Rabbit AI Navigation and Chat History"
      aria-hidden={!isMobileDrawer && !isOpen}
      style={!isMobileDrawer ? introStyle : undefined}
      className={`h-full flex flex-col justify-between bg-[#E4E7EC]/92 dark:bg-[#131314]/94 liquid-glass-strong select-none ${
        isMobileDrawer
          ? `w-[260px] max-w-[82vw] rounded-r-3xl pt-safe pb-safe transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mobileVisible ? 'translate-x-0' : '-translate-x-full'
            }`
          : `shrink-0 overflow-hidden transition-[width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isOpen ? 'w-[244px] opacity-100' : 'w-0 opacity-0 pointer-events-none'
            } ${introClassName}`
      }`}
    >
      <div
        className={`h-full flex flex-col justify-between ${
          isMobileDrawer
            ? 'w-full'
            : `w-[244px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isOpen ? 'translate-x-0' : '-translate-x-4'
              }`
        }`}
      >
      {/* Top Header + New Chat */}
      <div className="p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2 px-1">
          <BrandPerspectiveHeader isThinking={isThinking} isOwner={isOwner} />
          <button
            type="button"
            onClick={onClose}
            aria-label={isMobileDrawer ? 'Close navigation drawer' : 'Collapse sidebar'}
            className="spring-tap min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-neutral-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10"
          >
            {isMobileDrawer ? (
              <X className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onNewChat();
            if (isMobileDrawer) onClose();
          }}
          className="spring-tap icon-rotate-hover w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black font-medium text-xs flex items-center justify-between hover:opacity-92"
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.newChat}</span>
          </span>
          <span className="hidden lg:inline text-[10px] opacity-65 font-mono-code shrink-0">
            Ctrl+K
          </span>
        </button>

        {/* Google & Apple Sign-In / Synced Account Card */}
        {authUser ? (
          <div className="p-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenAuthModal();
                if (isMobileDrawer) onClose();
              }}
              className="spring-tap flex items-center gap-2 min-w-0 text-left flex-1 rounded-lg"
            >
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-black flex items-center justify-center text-[11px] font-semibold shrink-0">
                  {authUser.displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-[11px] font-semibold text-neutral-900 dark:text-white truncate">
                    {authUser.displayName}
                  </span>
                  {isOwner && (
                    <span className="shrink-0 text-[10px] font-semibold text-teal-600 dark:text-teal-300 whitespace-nowrap">
                      | Owner
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                  {authUser.email || t.synced}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              title={t.signOut}
              aria-label={t.signOut}
              className="spring-tap min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onOpenAuthModal();
              if (isMobileDrawer) onClose();
            }}
            className="spring-tap w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/[0.08] text-neutral-900 dark:text-white text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-white dark:hover:bg-white/[0.12]"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.signIn} (Google / Apple)</span>
          </button>
        )}
      </div>

      {/* Chat History List */}
      <div className="flex-1 overflow-y-auto px-2.5 space-y-0.5">
        <div className="px-2 py-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
          {t.recentChats}
        </div>

        {sessions.length === 0 ? (
          <div className="px-2.5 py-4 text-[11px] text-neutral-500 dark:text-neutral-400">
            {t.noSavedChats}
          </div>
        ) : (
          sessions.map((session, idx) => {
            const isActive = activeTab === 'chat' && session.id === activeSessionId;
            const isEditing = editingSessionId === session.id;
            const isAutoNaming = autoNamingSessionId === session.id;
            return (
              <div
                key={session.id}
                style={{ animationDelay: `${Math.min(idx, 10) * 28}ms` }}
                className={`list-item-fade-in group flex items-center gap-0.5 rounded-xl transition-colors duration-200 ${
                  isActive || isEditing
                    ? 'bg-white/85 dark:bg-white/[0.11] text-neutral-950 dark:text-white'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                }`}
              >
                {isEditing ? (
                  <div className="flex-1 flex items-center gap-1 px-1.5 py-1 min-w-0">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitRename(session);
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          cancelRename();
                        }
                      }}
                      onBlur={() => commitRename(session)}
                      maxLength={80}
                      autoFocus
                      onFocus={(e) => e.currentTarget.select()}
                      aria-label="Edit chat name"
                      className="flex-1 min-w-0 h-[28px] px-2 rounded-lg bg-black/[0.06] dark:bg-white/[0.10] text-xs text-neutral-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-400/70"
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        commitRename(session);
                      }}
                      title="Save chat name"
                      aria-label="Save chat name"
                      className="spring-tap min-h-[28px] min-w-[28px] flex items-center justify-center rounded-lg text-teal-600 dark:text-teal-400 hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        cancelRename();
                      }}
                      title="Cancel rename"
                      aria-label="Cancel rename"
                      className="spring-tap min-h-[28px] min-w-[28px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-neutral-950 dark:hover:text-white shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSession(session.id);
                        if (isMobileDrawer) onClose();
                      }}
                      onDoubleClick={() => beginRename(session)}
                      className="spring-tap flex-1 min-h-[36px] px-2.5 py-1.5 flex items-center gap-2 text-left min-w-0"
                      title={`${session.title || 'New Chat'} (double-click to rename)`}
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      <span className="text-xs truncate">{session.title || 'New Chat'}</span>
                    </button>
                    <div
                      className={`flex items-center pr-0.5 shrink-0 transition-opacity duration-150 ${
                        isActive || isAutoNaming
                          ? 'opacity-80 sm:opacity-70 sm:group-hover:opacity-100'
                          : 'opacity-55 sm:opacity-0 sm:group-hover:opacity-100'
                      }`}
                    >
                      {onAutoTitleSession && session.messages.length > 0 && (
                        <button
                          type="button"
                          disabled={isAutoNaming}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAutoTitleSession(session.id);
                          }}
                          title="Auto-name with AI"
                          aria-label={`Auto-name ${session.title} with AI`}
                          className="spring-tap min-h-[28px] min-w-[26px] flex items-center justify-center rounded-lg text-teal-600 dark:text-teal-400 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-60"
                        >
                          {isAutoNaming ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          beginRename(session);
                        }}
                        title="Rename chat"
                        aria-label={`Rename ${session.title}`}
                        className="spring-tap min-h-[28px] min-w-[26px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-neutral-950 dark:hover:text-white"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSession(session.id);
                        }}
                        title="Delete chat"
                        aria-label={`Delete ${session.title}`}
                        className="spring-tap min-h-[28px] min-w-[26px] flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 hover:text-neutral-950 dark:hover:text-white"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Links */}
      <div className="p-2.5 space-y-0.5 border-t border-black/[0.06] dark:border-white/[0.07]">
        {/* Compact Liquid Glass Android App Advertisement Card */}
        <a
          href={ZYNXOS_PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            if (isMobileDrawer) onClose();
          }}
          className="spring-tap icon-nudge-hover w-full p-2 rounded-2xl liquid-glass water-ripple-overlay text-left flex items-center justify-between gap-2 mb-1 hover:bg-white/75 dark:hover:bg-white/[0.10] group"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-teal-400/20 to-purple-500/25 flex items-center justify-center text-teal-600 dark:text-teal-300 shrink-0">
              <Smartphone className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-neutral-950 dark:text-white truncate">
                {t.getAndroidApp}
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                ZynxOS News &amp; APK Portal
              </div>
            </div>
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-white transition-colors" />
        </a>

        <button
          type="button"
          onClick={() => {
            onOpenMapTab();
            if (isMobileDrawer) onClose();
          }}
          className={`spring-tap w-full min-h-[34px] px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-xs ${
            activeTab === 'map'
              ? 'bg-white/85 dark:bg-white/[0.11] text-neutral-950 dark:text-white font-medium'
              : 'text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/[0.07]'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <MapIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.map}</span>
          </span>
          <span
            className={`text-[10px] shrink-0 ${
              isOnline
                ? 'text-teal-600 dark:text-teal-400 font-medium'
                : 'text-amber-600 dark:text-amber-400 font-medium'
            }`}
          >
            {isOnline ? 'Live' : 'Offline'}
          </span>
        </button>

        <a
          href={ZYNXOS_PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            if (isMobileDrawer) onClose();
          }}
          className="spring-tap w-full min-h-[34px] px-2.5 py-1.5 rounded-xl flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/[0.07]"
        >
          <Newspaper className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{t.newsPortal}</span>
        </a>

        <button
          type="button"
          onClick={() => {
            onOpenAboutTab();
            if (isMobileDrawer) onClose();
          }}
          className={`spring-tap w-full min-h-[34px] px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-xs ${
            activeTab === 'about'
              ? 'bg-white/85 dark:bg-white/[0.11] text-neutral-950 dark:text-white font-medium'
              : 'text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/[0.07]'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.aboutApp}</span>
          </span>
          <span className="text-[10px] font-mono-code text-neutral-400 dark:text-neutral-500 shrink-0">
            V4.5.9
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            if (isMobileDrawer) onClose();
          }}
          className="spring-tap w-full min-h-[34px] px-2.5 py-1.5 rounded-xl flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/[0.07]"
        >
          <Settings className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{t.settings}</span>
        </button>

        {!pwaInstall.isInstalled && pwaInstall.isInstallable && (
          <button
            type="button"
            onClick={() => void pwaInstall.install()}
            className="spring-tap w-full min-h-[34px] px-2.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-medium bg-neutral-900/10 dark:bg-white/10 text-neutral-950 dark:text-white hover:bg-neutral-900/15 dark:hover:bg-white/15"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Install Rabbit AI</span>
          </button>
        )}

        {!pwaInstall.isInstalled && !pwaInstall.isInstallable && pwaInstall.isIOS && (
          <button
            type="button"
            onClick={onOpenIOSGuide}
            className="spring-tap w-full min-h-[34px] px-2.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-medium bg-neutral-900/10 dark:bg-white/10 text-neutral-950 dark:text-white hover:bg-neutral-900/15 dark:hover:bg-white/15"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Add to Home Screen</span>
          </button>
        )}

        <div className="pt-1.5 px-2.5 flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
          <span className="truncate">ZynxOS 4 by Mahmoud</span>
          <span className="font-mono-code text-[10px]">V4.5.9</span>
        </div>
      </div>
      </div>
    </aside>
  );

  if (isMobileDrawer) {
    return (
      <div
        className={`fixed inset-0 z-50 flex ${
          mobileVisible ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          className={`fixed inset-0 bg-black/55 backdrop-blur-sm transition-opacity duration-300 ${
            mobileVisible ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={onClose}
          aria-hidden="true"
        />
        <div className="relative z-10 h-full">{content}</div>
      </div>
    );
  }

  return content;
};
