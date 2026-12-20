import React, { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  Keyboard,
  Loader2,
  LogOut,
  Map as MapIcon,
  Monitor,
  Moon,
  Newspaper,
  Play,
  RefreshCw,
  Search,
  Share,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import type { AuthUserProfile, ChatSession, ThemePreference } from '../types';
import {
  GEMINI_MODEL_PRESETS,
  GEMINI_VOICE_PRESETS,
  RABBIT_APP_LAST_UPDATED,
  RABBIT_APP_VERSION,
  ZYNXOS_PORTAL_URL,
  type GeminiVoiceId,
} from '../models';
import {
  ALL_LANGUAGES,
  getLanguageOption,
  type UITranslations,
} from '../i18n';
import { RabbitLogo } from './RabbitLogo';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  focusSection?: 'model' | 'language' | null;
  themePreference: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  selectedModel: string;
  onChangeModel: (modelId: string) => void;
  customModelId: string;
  onChangeCustomModelId: (customId: string) => void;
  selectedLanguage: string;
  onChangeLanguage: (langCode: string) => void;
  t: UITranslations;
  selectedVoice: GeminiVoiceId;
  onChangeVoice: (voice: GeminiVoiceId) => void;
  wakeWordEnabled: boolean;
  onToggleWakeWord: () => void;
  sessions: ChatSession[];
  onImportSessions: (imported: ChatSession[]) => void;
  onClearAllChats: () => void;
  pwaInstall: {
    isInstallable: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    install: () => Promise<boolean>;
  };
  onOpenIOSGuide: () => void;
  hasServerKey: boolean;
  fallbackApiKey: string;
  onChangeFallbackApiKey: (key: string) => void;
  onReplayIntro: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  focusSection = null,
  themePreference,
  onChangeTheme,
  selectedModel,
  onChangeModel,
  customModelId,
  onChangeCustomModelId,
  selectedLanguage,
  onChangeLanguage,
  t,
  selectedVoice,
  onChangeVoice,
  wakeWordEnabled,
  onToggleWakeWord,
  sessions,
  onImportSessions,
  onClearAllChats,
  pwaInstall,
  onOpenIOSGuide,
  hasServerKey,
  fallbackApiKey,
  onChangeFallbackApiKey,
  onReplayIntro,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modelSectionRef = useRef<HTMLElement | null>(null);
  const languageSectionRef = useRef<HTMLElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [languageSearch, setLanguageSearch] = useState('');

  const isPresetSelected = GEMINI_MODEL_PRESETS.some((p) => p.id === selectedModel);
  const [useCustomMode, setUseCustomMode] = useState(!isPresetSelected);

  useEffect(() => {
    setUseCustomMode(!GEMINI_MODEL_PRESETS.some((p) => p.id === selectedModel));
  }, [selectedModel]);

  useEffect(() => {
    if (!isOpen) {
      setLanguageSearch('');
      return;
    }
    if (focusSection === 'model') {
      window.setTimeout(() => {
        modelSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    } else if (focusSection === 'language') {
      window.setTimeout(() => {
        languageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
  }, [isOpen, focusSection]);

  if (!isOpen) return null;

  const activeLanguageOption = getLanguageOption(selectedLanguage);
  const queryText = languageSearch.trim().toLowerCase();
  const filteredLanguages = queryText
    ? ALL_LANGUAGES.filter(
        (l) =>
          l.nativeName.toLowerCase().includes(queryText) ||
          l.englishName.toLowerCase().includes(queryText) ||
          l.code.toLowerCase().includes(queryText)
      )
    : ALL_LANGUAGES;

  const handleExport = () => {
    const payload = {
      app: 'Rabbit AI',
      version: 'V1.0.0',
      exportedAt: new Date().toISOString(),
      sessions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rabbit-ai-chats-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage(`Exported ${sessions.length} chat(s) to JSON.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { sessions?: ChatSession[] } | ChatSession[];
      const list = Array.isArray(parsed) ? parsed : parsed.sessions;
      if (!Array.isArray(list)) {
        setStatusMessage('Invalid backup file format.');
        return;
      }
      const valid = list.filter(
        (s) => s && typeof s.id === 'string' && Array.isArray(s.messages)
      );
      onImportSessions(valid);
      setStatusMessage(`Imported ${valid.length} chat(s) successfully.`);
    } catch {
      setStatusMessage('Could not read the selected JSON backup file.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="spring-modal-in relative z-10 w-full max-w-md max-h-[86dvh] overflow-y-auto rounded-3xl liquid-glass-strong p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="font-display text-lg font-semibold text-neutral-950 dark:text-white">
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="spring-tap min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* All World Languages Selector (88 Languages) */}
        <section
          ref={languageSectionRef}
          className={`space-y-2 rounded-2xl transition-colors ${
            focusSection === 'language' ? 'p-2.5 -mx-2.5 bg-black/[0.04] dark:bg-white/[0.05]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>{t.languageLabel}</span>
            </div>
            <span className="text-[10px] font-medium text-neutral-600 dark:text-neutral-300 truncate max-w-[175px]">
              {activeLanguageOption.nativeName}
            </span>
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {t.languageDesc}
          </p>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={languageSearch}
              onChange={(e) => setLanguageSearch(e.target.value)}
              placeholder={t.searchLanguagesPlaceholder}
              aria-label={t.searchLanguagesPlaceholder}
              className="w-full min-h-[34px] pl-8 pr-7 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] text-xs text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none"
            />
            {languageSearch && (
              <button
                type="button"
                onClick={() => setLanguageSearch('')}
                aria-label="Clear language search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5 rounded-xl">
            {filteredLanguages.length === 0 ? (
              <div className="px-3 py-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                {t.noLanguagesFound}
              </div>
            ) : (
              filteredLanguages.map((lang) => {
                const isSelected = activeLanguageOption.code === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onChangeLanguage(lang.code)}
                    className={`spring-tap w-full min-h-[34px] px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-left ${
                      isSelected
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                        : 'bg-black/[0.04] dark:bg-white/[0.05] text-neutral-900 dark:text-neutral-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.09]'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-xs font-semibold truncate">{lang.nativeName}</span>
                      {lang.nativeName !== lang.englishName && (
                        <span
                          className={`text-[10px] truncate ${
                            isSelected
                              ? 'text-neutral-300 dark:text-neutral-600'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {lang.englishName}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[9px] font-mono-code uppercase px-1 py-0.5 rounded ${
                          isSelected
                            ? 'bg-white/15 text-white dark:bg-black/10 dark:text-black'
                            : 'bg-black/[0.06] dark:bg-white/[0.08] text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {lang.code}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* AI Model Selector */}
        <section
          ref={modelSectionRef}
          className={`space-y-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.07] rounded-2xl transition-colors ${
            focusSection === 'model' ? 'p-2.5 -mx-2.5 bg-black/[0.04] dark:bg-white/[0.05]' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>{t.aiModel}</span>
            </div>
            <span className="text-[10px] font-mono-code text-neutral-500 dark:text-neutral-400 truncate max-w-[170px]">
              {selectedModel}
            </span>
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {t.aiModelDesc}
          </p>

          <div className="space-y-1">
            {GEMINI_MODEL_PRESETS.map((preset) => {
              const isSelected = !useCustomMode && selectedModel === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setUseCustomMode(false);
                    onChangeModel(preset.id);
                  }}
                  className={`spring-tap w-full min-h-[40px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2 text-left ${
                    isSelected
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                      : 'bg-black/[0.05] dark:bg-white/[0.06] text-neutral-900 dark:text-neutral-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.10]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                      <span>{preset.name}</span>
                      <span
                        className={`text-[10px] font-mono-code px-1.5 py-0.5 rounded ${
                          isSelected
                            ? 'bg-white/15 text-white dark:bg-black/10 dark:text-black'
                            : 'bg-black/[0.06] dark:bg-white/[0.08] text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {preset.id}
                      </span>
                    </div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        isSelected
                          ? 'text-neutral-300 dark:text-neutral-600'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {preset.description}
                    </div>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}

            {/* Custom Model ID Option */}
            <div
              className={`rounded-xl p-2.5 space-y-1.5 transition-colors ${
                useCustomMode
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                  : 'bg-black/[0.05] dark:bg-white/[0.06] text-neutral-900 dark:text-neutral-100'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setUseCustomMode(true);
                  if (customModelId.trim()) {
                    onChangeModel(customModelId.trim());
                  }
                }}
                className="w-full flex items-center justify-between gap-2 text-left"
              >
                <div>
                  <div className="text-xs font-semibold">Custom Model ID</div>
                  <div
                    className={`text-[10px] ${
                      useCustomMode
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    Enter any Gemini model string anytime
                  </div>
                </div>
                {useCustomMode && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>

              <input
                type="text"
                value={customModelId}
                onFocus={() => setUseCustomMode(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeCustomModelId(val);
                  setUseCustomMode(true);
                  if (val.trim()) {
                    onChangeModel(val.trim());
                  }
                }}
                placeholder="e.g. gemini-3.5-flash-lite"
                aria-label="Custom Gemini Model ID"
                className={`w-full min-h-[34px] px-2.5 rounded-lg text-[11px] font-mono-code focus:outline-none ${
                  useCustomMode
                    ? 'bg-white/15 text-white placeholder:text-neutral-300 dark:bg-black/10 dark:text-black dark:placeholder:text-neutral-500'
                    : 'bg-white/75 dark:bg-black/30 text-neutral-950 dark:text-white placeholder:text-neutral-400'
                }`}
              />
            </div>
          </div>
        </section>

        {/* Human Gemini Neural Voice Selector */}
        <section className="space-y-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>{t.voiceLabel}</span>
            </div>
            <span className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
              {selectedVoice}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {GEMINI_VOICE_PRESETS.map((voice) => {
              const active = selectedVoice === voice.id;
              return (
                <button
                  key={voice.id}
                  type="button"
                  onClick={() => onChangeVoice(voice.id)}
                  className={`spring-tap px-2.5 py-2 rounded-xl text-left transition-colors ${
                    active
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                      : 'bg-black/[0.05] dark:bg-white/[0.06] text-neutral-800 dark:text-neutral-200 hover:bg-black/[0.08] dark:hover:bg-white/[0.10]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{voice.name}</span>
                    {active && <Check className="w-3 h-3 shrink-0" />}
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 line-clamp-1 ${
                      active
                        ? 'text-neutral-300 dark:text-neutral-600'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {voice.description}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Appearance / Theme */}
        <section className="space-y-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            {t.appearance}
          </div>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.06]">
            {(
              [
                { id: 'system', label: t.system, icon: Monitor },
                { id: 'light', label: t.light, icon: Sun },
                { id: 'dark', label: t.dark, icon: Moon },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTheme(id)}
                className={`spring-tap min-h-[36px] rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 ${
                  themePreference === id
                    ? 'bg-white text-neutral-950 shadow-sm dark:bg-[#242426] dark:text-white'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onReplayIntro}
            className="spring-tap w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.06] text-xs font-medium text-neutral-900 dark:text-neutral-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.10] flex items-center justify-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{t.replayIntro}</span>
          </button>
        </section>

        {/* Hands-Free Voice Wake-Word */}
        <section className="flex items-center justify-between gap-3 py-1.5 border-t border-black/[0.06] dark:border-white/[0.07]">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
              <AudioWaveform className="w-3.5 h-3.5" />
              <span>{t.wakeWordLabel}</span>
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {t.wakeWordDesc}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={wakeWordEnabled}
            onClick={onToggleWakeWord}
            className={`spring-tap min-h-[30px] w-12 rounded-full p-1 transition-colors shrink-0 ${
              wakeWordEnabled
                ? 'bg-neutral-900 dark:bg-white'
                : 'bg-neutral-300 dark:bg-white/15'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full transition-transform ${
                wakeWordEnabled
                  ? 'translate-x-5 bg-white dark:bg-black'
                  : 'translate-x-0 bg-white dark:bg-neutral-300'
              }`}
            />
          </button>
        </section>

        {/* Fallback API Key */}
        {!hasServerKey && (
          <section className="space-y-1.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
            <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Fallback Gemini API Key</span>
            </div>
            <input
              type="password"
              value={fallbackApiKey}
              onChange={(e) => onChangeFallbackApiKey(e.target.value)}
              placeholder="Paste Gemini API key..."
              aria-label="Fallback Gemini API key"
              className="w-full min-h-[38px] px-3 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] text-xs text-neutral-950 dark:text-white placeholder:text-neutral-500 focus:outline-none"
            />
          </section>
        )}

        {/* Portable Chat Backup */}
        <section className="space-y-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            {t.backupLabel}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="spring-tap min-h-[38px] px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-xs font-medium flex items-center justify-center gap-1.5 hover:opacity-90"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.exportJson}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="spring-tap min-h-[38px] px-3 py-1.5 rounded-xl bg-black/[0.06] dark:bg-white/[0.09] text-neutral-900 dark:text-neutral-100 text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-black/10 dark:hover:bg-white/15"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t.importJson}</span>
            </button>
          </div>

          {statusMessage && (
            <div className="flex items-center gap-1.5 text-[11px] text-neutral-700 dark:text-neutral-300">
              <Check className="w-3 h-3" />
              <span>{statusMessage}</span>
            </div>
          )}

          <div>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="spring-tap min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white flex items-center gap-1.5"
              >
                <Trash2 className="w-3 h-3" />
                <span>{t.clearAllChats}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllChats();
                    setConfirmClear(false);
                    setStatusMessage('All local chats cleared.');
                  }}
                  className="spring-tap min-h-[34px] px-3 py-1 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-black text-[11px] font-medium"
                >
                  {t.confirmDeleteAll}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="spring-tap min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] text-neutral-600 dark:text-neutral-400"
                >
                  {t.cancel}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* PWA Installation */}
        {!pwaInstall.isInstalled && (
          <section className="space-y-1.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
            <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Install as Native App (PWA)
            </div>
            {pwaInstall.isInstallable ? (
              <button
                type="button"
                onClick={() => void pwaInstall.install()}
                className="spring-tap w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-black/[0.06] dark:bg-white/[0.10] text-xs font-medium flex items-center justify-center gap-2 hover:bg-black/10 dark:hover:bg-white/15"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install Rabbit AI on This Device</span>
              </button>
            ) : pwaInstall.isIOS ? (
              <button
                type="button"
                onClick={onOpenIOSGuide}
                className="spring-tap w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-black/[0.06] dark:bg-white/[0.10] text-xs font-medium flex items-center justify-center gap-2"
              >
                <Share className="w-3.5 h-3.5" />
                <span>View iOS Home Screen Install Steps</span>
              </button>
            ) : (
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Use your browser&apos;s address bar install button or &ldquo;Add to Home Screen&rdquo; menu.
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export const MapNoticeModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onOpenPortal: () => void;
}> = ({ isOpen, onClose, onOpenPortal }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-notice-title"
        className="spring-modal-in relative z-10 w-full max-w-sm rounded-3xl liquid-glass-strong p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-black/[0.06] dark:bg-white/[0.09] flex items-center justify-center text-neutral-900 dark:text-white shrink-0">
              <MapIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 id="map-notice-title" className="font-display text-base font-semibold text-neutral-950 dark:text-white">
                Rabbit AI Maps
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Android App Exclusive
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close map notice"
            className="spring-tap min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm leading-relaxed text-neutral-800 dark:text-neutral-200">
          Maps are only available in the Rabbit AI Android App.
        </p>

        <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
          Download the official Rabbit AI APK (Android 6.0 – Android 17) from the Rabbit AI News &amp; APK Portal.
        </p>

        <div className="flex flex-col sm:flex-row gap-2 pt-0.5">
          <a
            href={ZYNXOS_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              onClose();
              onOpenPortal();
            }}
            className="spring-tap flex-1 min-h-[38px] px-3.5 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-xs font-medium flex items-center justify-center gap-1.5 hover:opacity-90"
          >
            <Newspaper className="w-3.5 h-3.5" />
            <span>Open News &amp; APK Portal</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="spring-tap min-h-[38px] px-3.5 py-2 rounded-xl bg-black/[0.06] dark:bg-white/[0.09] text-xs font-medium text-neutral-800 dark:text-neutral-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export const GoogleAuthModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  authUser: AuthUserProfile | null;
  isOwner: boolean;
  authLoadingProvider: 'google' | 'apple' | null;
  authError: string | null;
  syncStatus: string | null;
  onSignInGoogle: () => void;
  onSignInApple: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  t: UITranslations;
}> = ({
  isOpen,
  onClose,
  authUser,
  isOwner,
  authLoadingProvider,
  authError,
  syncStatus,
  onSignInGoogle,
  onSignInApple,
  onSignOut,
  onSyncNow,
  t,
}) => {
  const [copiedDomain, setCopiedDomain] = useState(false);

  if (!isOpen) return null;

  const isUnauthorizedDomainError = Boolean(
    authError &&
      (authError.toLowerCase().includes('not authorized') ||
        authError.toLowerCase().includes('authorized domains'))
  );
  const currentHost =
    typeof window !== 'undefined' ? window.location.hostname : 'rabbit-ai-web.vercel.app';

  const handleCopyDomain = async () => {
    try {
      await navigator.clipboard.writeText(currentHost);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="google-auth-title"
        className="spring-modal-in relative z-10 w-full max-w-sm rounded-3xl liquid-glass-strong p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <RabbitLogo size={26} />
            <div>
              <h2 id="google-auth-title" className="font-display text-base font-semibold text-neutral-950 dark:text-white">
                {authUser ? t.account : t.signIn}
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {t.cloudSync}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="spring-tap min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {authUser ? (
          <div className="space-y-3">
            <div className="p-3 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] flex items-center gap-3">
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-neutral-900 text-white dark:bg-white dark:text-black flex items-center justify-center text-sm font-semibold shrink-0">
                  {authUser.displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                    {authUser.displayName}
                  </span>
                  {isOwner && (
                    <span className="shrink-0 text-[11px] font-semibold text-teal-600 dark:text-teal-300">
                      | Owner
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  {authUser.email || 'Private Apple Relay'}
                </div>
                <div className="mt-0.5 text-[10px] font-medium text-teal-600 dark:text-teal-400">
                  {syncStatus || t.synced}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onSyncNow}
                className="spring-tap min-h-[38px] px-3 py-1.5 rounded-xl bg-black/[0.06] dark:bg-white/[0.09] text-xs font-medium flex items-center justify-center gap-1.5 text-neutral-900 dark:text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t.syncNow}</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="spring-tap min-h-[38px] px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.signOut}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              {t.signInDesc}
            </p>

            {authError && (
              <div className="p-2.5 rounded-xl bg-black/[0.06] dark:bg-white/[0.08] text-[11px] leading-relaxed text-neutral-800 dark:text-neutral-200 space-y-2">
                <p>{authError}</p>
                {isUnauthorizedDomainError && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyDomain()}
                      className="spring-tap min-h-[30px] px-2.5 py-1 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-black text-[10px] font-semibold inline-flex items-center gap-1"
                    >
                      {copiedDomain ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedDomain ? 'Domain copied' : `Copy ${currentHost}`}</span>
                    </button>
                    <a
                      href="https://console.firebase.google.com/project/gen-lang-client-0395318233/authentication/settings"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="spring-tap min-h-[30px] px-2.5 py-1 rounded-lg bg-black/[0.08] dark:bg-white/[0.12] text-[10px] font-medium inline-flex items-center gap-1 hover:opacity-90"
                    >
                      <span>Firebase Console</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2 pt-0.5">
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={authLoadingProvider !== null}
                className="spring-tap w-full min-h-[42px] px-4 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-xs font-semibold flex items-center justify-center gap-2.5 hover:opacity-92 disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>
                  {authLoadingProvider === 'google' ? t.connecting : t.continueWithGoogle}
                </span>
              </button>

              <button
                type="button"
                onClick={onSignInApple}
                disabled={authLoadingProvider !== null}
                className="spring-tap w-full min-h-[42px] px-4 py-2 rounded-xl bg-black/[0.08] text-neutral-950 dark:bg-white/[0.12] dark:text-white text-xs font-semibold flex items-center justify-center gap-2.5 hover:bg-black/[0.12] dark:hover:bg-white/[0.18] disabled:opacity-60"
              >
                <svg
                  className="w-4 h-4 shrink-0 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                </svg>
                <span>
                  {authLoadingProvider === 'apple' ? t.connecting : t.continueWithApple}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const ShortcutsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const shortcuts = [
    { label: 'New Chat', keys: 'Ctrl + K / Ctrl + N' },
    { label: 'Toggle Sidebar', keys: 'Ctrl + B' },
    { label: 'Map Notice', keys: 'Ctrl + M' },
    { label: 'Toggle Light / Dark Mode', keys: 'Ctrl + Shift + L' },
    { label: 'Send Message', keys: 'Enter' },
    { label: 'Insert New Line', keys: 'Shift + Enter' },
    { label: 'View Shortcuts', keys: 'Ctrl + /' },
    { label: 'Close Modals / Drawers', keys: 'Esc' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="spring-modal-in relative z-10 w-full max-w-sm rounded-3xl liquid-glass-strong p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-neutral-900 dark:text-white" />
            <h2 id="shortcuts-title" className="font-display text-base font-semibold text-neutral-950 dark:text-white">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="spring-tap min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5 text-xs">
          {shortcuts.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between py-1.5 border-b border-black/[0.05] dark:border-white/[0.06] last:border-none"
            >
              <span className="text-neutral-700 dark:text-neutral-300">{item.label}</span>
              <span className="font-mono-code text-[11px] px-2 py-0.5 rounded-md bg-black/[0.06] dark:bg-white/[0.08] text-neutral-900 dark:text-neutral-100">
                {item.keys}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PortalModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  pwaInstall: {
    isInstallable: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    install: () => Promise<boolean>;
  };
}> = ({ isOpen, onClose, pwaInstall }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="portal-title"
        className="spring-modal-in relative z-10 w-full max-w-md max-h-[84dvh] overflow-y-auto rounded-3xl liquid-glass-strong p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Newspaper className="w-4 h-4 text-neutral-900 dark:text-white" />
            <h2 id="portal-title" className="font-display text-lg font-semibold text-neutral-950 dark:text-white">
              Rabbit AI News &amp; APK Portal
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portal"
            className="spring-tap min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="p-3.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] space-y-1">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Official Android Release · Android 6.0 – Android 17
            </div>
            <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              <span>Rabbit AI Android APK &amp; Native Maps</span>
            </div>
            <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-300">
              Supports Android 6.0 through Android 17 with native interactive Maps, system-level voice triggers, and full companion sync with this Web App.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] space-y-1">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Cross-Device Web App (PWA) · V1.0.0
            </div>
            <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Install Rabbit AI on Android, iOS, Windows &amp; Mac
            </div>
            <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-300">
              Run Rabbit AI standalone with Google cloud sync, Gemini neural voices, AI image generation, and multi-model switching.
            </p>
            {!pwaInstall.isInstalled && pwaInstall.isInstallable && (
              <button
                type="button"
                onClick={() => void pwaInstall.install()}
                className="spring-tap mt-1.5 min-h-[36px] px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install Web App Now</span>
              </button>
            )}
          </div>
        </div>

        <div className="pt-0.5 flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
          <span>ZynxOS 3 by Mahmoud</span>
          <span className="inline-flex items-center gap-1">
            <span>V1.0.0</span>
            <ExternalLink className="w-3 h-3" />
          </span>
        </div>
      </div>
    </div>
  );
};

export const IOSInstallModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-title"
        className="spring-modal-in relative z-10 w-full max-w-xs rounded-3xl liquid-glass-strong p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 id="ios-install-title" className="font-display text-base font-semibold text-neutral-950 dark:text-white">
            Install Rabbit AI on iOS
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close iOS install instructions"
            className="spring-tap min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="space-y-2 text-xs text-neutral-700 dark:text-neutral-300 list-decimal pl-4">
          <li>
            Tap the <strong>Share</strong> button in the Safari toolbar.
          </li>
          <li>
            Scroll down and tap <strong>Add to Home Screen</strong>.
          </li>
          <li>
            Tap <strong>Add</strong> to launch Rabbit AI full-screen.
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="spring-tap w-full min-h-[38px] rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-xs font-medium"
        >
          Got it
        </button>
      </div>
    </div>
  );
};

export const UpdateCheckModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  isOnline: boolean;
}> = ({ isOpen, onClose, isOnline }) => {
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [version, setVersion] = useState<string>(RABBIT_APP_VERSION);
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>(RABBIT_APP_LAST_UPDATED);
  const [updateStatus, setUpdateStatus] = useState<
    'idle' | 'up-to-date' | 'offline' | 'error'
  >('idle');

  const runCheck = async () => {
    setChecking(true);
    if (!isOnline) {
      setUpdateStatus('offline');
      setCheckedAt(new Date().toLocaleTimeString());
      setChecking(false);
      return;
    }

    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          version?: string;
          lastUpdated?: string;
        };
        if (data.version) setVersion(data.version);
        if (data.lastUpdated) {
          const parsed = new Date(data.lastUpdated);
          if (!Number.isNaN(parsed.getTime())) {
            setLastUpdatedLabel(
              parsed.toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })
            );
          }
        }
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update().catch(() => {});
      }
      setUpdateStatus('up-to-date');
    } catch {
      setUpdateStatus('error');
    } finally {
      setCheckedAt(new Date().toLocaleTimeString());
      setChecking(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      void runCheck();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-check-title"
        className="spring-modal-in relative z-10 w-full max-w-sm rounded-3xl liquid-glass-strong p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-black/[0.06] dark:bg-white/[0.09] flex items-center justify-center text-neutral-900 dark:text-white shrink-0">
              {checking ? (
                <Loader2 className="w-4 h-4 animate-spin text-teal-500" />
              ) : updateStatus === 'offline' ? (
                <WifiOff className="w-4 h-4 text-amber-500" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-teal-500" />
              )}
            </div>
            <div>
              <h2
                id="update-check-title"
                className="font-display text-base font-semibold text-neutral-950 dark:text-white"
              >
                App Updates
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-code">
                Rabbit AI {version}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close updates dialog"
            className="spring-tap min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-neutral-500 dark:text-neutral-400">Status</span>
            <span className="font-semibold text-neutral-950 dark:text-white">
              {checking
                ? 'Checking...'
                : updateStatus === 'offline'
                  ? 'Offline Mode'
                  : updateStatus === 'error'
                    ? 'Could not reach server'
                    : 'Up to date'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-neutral-500 dark:text-neutral-400">Last Updated</span>
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
              {lastUpdatedLabel}
            </span>
          </div>
          {checkedAt && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500 dark:text-neutral-400">Last Checked</span>
              <span className="font-mono-code text-[11px] text-neutral-700 dark:text-neutral-300">
                {checkedAt}
              </span>
            </div>
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-300">
          For the most accurate updates, release notes, and latest ZynxOS tools, visit the{' '}
          <strong className="text-neutral-950 dark:text-white">ZynxOS web app</strong>.
        </p>

        <div className="flex flex-col gap-2">
          <a
            href={ZYNXOS_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="spring-tap w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90"
          >
            <span>Open ZynxOS Web App</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void runCheck()}
              disabled={checking}
              className="spring-tap min-h-[36px] px-3 rounded-xl bg-black/[0.06] dark:bg-white/[0.09] text-xs font-medium text-neutral-900 dark:text-white flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>Check Again</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="spring-tap min-h-[36px] px-3 rounded-xl bg-black/[0.06] dark:bg-white/[0.09] text-xs font-medium text-neutral-800 dark:text-neutral-200"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
