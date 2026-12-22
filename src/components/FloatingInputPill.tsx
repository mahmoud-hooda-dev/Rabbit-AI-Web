import React, { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Globe,
  ImagePlus,
  Map as MapIcon,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  SendHorizontal,
  Square,
  X,
} from 'lucide-react';
import type { ChatAttachment } from '../types';
import {
  GEMINI_MODEL_PRESETS,
  getModelDisplayName,
  getModelShortName,
} from '../models';
import type { UITranslations } from '../i18n';
import { RabbitLogo } from './RabbitLogo';
import { ModelBadgeIcon, getModelVisualSpec } from './ModelBadgeIcon';

interface FloatingInputPillProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  isStreaming: boolean;
  attachments: ChatAttachment[];
  onAddFiles: (files: FileList | null) => void;
  onRemoveAttachment: (id: string) => void;
  useSearch: boolean;
  onToggleSearch: () => void;
  createImageMode: boolean;
  onToggleCreateImageMode: () => void;
  isDictating: boolean;
  onToggleDictation: () => void;
  wakeWordEnabled: boolean;
  wakeStatus: 'idle' | 'listening' | 'triggered';
  onToggleWakeWord: () => void;
  onOpenMapNotice: () => void;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  onOpenModelSettings: () => void;
  languageLabel: string;
  onOpenLanguageSettings: () => void;
  t: UITranslations;
  compact?: boolean;
}

export const FloatingInputPill: React.FC<FloatingInputPillProps> = ({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  attachments,
  onAddFiles,
  onRemoveAttachment,
  useSearch,
  onToggleSearch,
  createImageMode,
  onToggleCreateImageMode,
  isDictating,
  onToggleDictation,
  wakeWordEnabled,
  wakeStatus,
  onToggleWakeWord,
  onOpenMapNotice,
  selectedModel,
  onSelectModel,
  onOpenModelSettings,
  languageLabel,
  onOpenLanguageSettings,
  t,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isExpanded, setIsExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [modelSheetOpen, setModelSheetOpen] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [isMultiLine, setIsMultiLine] = useState(false);

  const hasContent =
    value.trim().length > 0 ||
    attachments.length > 0 ||
    isDictating ||
    isStreaming ||
    createImageMode;

  useEffect(() => {
    if (hasContent && !isExpanded) {
      setIsExpanded(true);
    }
  }, [hasContent, isExpanded]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;

    if (!value) {
      el.style.height = '34px';
      setIsMultiLine(false);
      return;
    }

    el.style.height = '34px';
    const nextScroll = el.scrollHeight;
    const maxHeight = compact ? 88 : 108;
    const clamped = Math.min(Math.max(nextScroll, 34), maxHeight);
    el.style.height = `${clamped}px`;
    setIsMultiLine(clamped > 40);
  }, [value, compact, isExpanded]);

  useEffect(() => {
    if (!isExpanded && !menuOpen && !modelSheetOpen) return;

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setModelSheetOpen(false);
        setModelPickerOpen(false);
        if (
          !value.trim() &&
          attachments.length === 0 &&
          !isDictating &&
          !isStreaming &&
          !createImageMode
        ) {
          setIsExpanded(false);
        }
      }
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (menuOpen || modelSheetOpen) {
          setMenuOpen(false);
          setModelSheetOpen(false);
          setModelPickerOpen(false);
        } else if (
          !value.trim() &&
          attachments.length === 0 &&
          !isDictating &&
          !isStreaming &&
          !createImageMode
        ) {
          setIsExpanded(false);
          textareaRef.current?.blur();
        }
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [
    isExpanded,
    menuOpen,
    modelSheetOpen,
    value,
    attachments.length,
    isDictating,
    isStreaming,
    createImageMode,
  ]);

  const handleExpandAndFocus = () => {
    setIsExpanded(true);
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 60);
  };

  const handleSubmit = () => {
    if (isStreaming) return;
    if (!value.trim() && attachments.length === 0) return;
    setMenuOpen(false);
    setModelSheetOpen(false);
    setModelPickerOpen(false);
    setIsMultiLine(false);
    onSend();
    window.setTimeout(() => {
      setIsExpanded(false);
    }, 120);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const canSend = value.trim().length > 0 || attachments.length > 0;
  const activeToolsCount =
    (useSearch ? 1 : 0) + (wakeWordEnabled ? 1 : 0) + (createImageMode ? 1 : 0);
  const useRoundedBox = isExpanded && (isMultiLine || attachments.length > 0);
  const activeModelLabel = getModelDisplayName(selectedModel);
  const activeModelShort = getModelShortName(selectedModel);
  const activeVisual = getModelVisualSpec(selectedModel);

  const renderModelList = (closeAll: () => void) => (
    <div className="space-y-1 max-h-[296px] overflow-y-auto pr-0.5">
      {GEMINI_MODEL_PRESETS.map((preset) => {
        const active = selectedModel === preset.id;
        const spec = getModelVisualSpec(preset.id);
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => {
              onSelectModel(preset.id);
              closeAll();
            }}
            className={`spring-tap w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-left transition-all ${
              active
                ? `${spec.activeRowClass} text-neutral-950 dark:text-white`
                : 'border border-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.06] text-neutral-800 dark:text-neutral-200'
            }`}
          >
            <ModelBadgeIcon modelId={preset.id} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-1.5">
                <span className="text-[11.5px] font-semibold truncate">
                  {preset.name}
                </span>
                <span
                  className={`text-[8.5px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded-full shrink-0 ${spec.pillClass}`}
                >
                  {preset.badge}
                </span>
              </span>
              <span className="block text-[10px] leading-snug text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-1">
                {preset.description}
              </span>
            </span>
            {active && (
              <Check className={`w-3.5 h-3.5 shrink-0 ${spec.checkClass}`} />
            )}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => {
          closeAll();
          onOpenModelSettings();
        }}
        className="spring-tap w-full px-2.5 py-1.5 rounded-xl text-left text-[10.5px] text-teal-600 dark:text-teal-300 font-medium hover:bg-black/5 dark:hover:bg-white/[0.06]"
      >
        Open Model Settings…
      </button>
    </div>
  );

  return (
    <div
      ref={containerRef}
      style={{
        width: 'calc(100% - 32px)',
        maxWidth: '768px',
        margin: '0 auto',
        background: 'transparent',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
        transform: 'none',
      }}
      className="relative flex justify-center pointer-events-none touch-manipulation"
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.pdf,.txt,.md,.json,.csv,.ts,.tsx,.js,.py"
        className="hidden"
        onChange={(e) => {
          onAddFiles(e.target.files);
          e.target.value = '';
          setIsExpanded(true);
        }}
      />

      {/* One-Tap Glassmorphic AI Model Switcher Popover */}
      {isExpanded && modelSheetOpen && (
        <div
          role="menu"
          aria-label="Rabbit AI Models"
          className="pointer-events-auto absolute bottom-full left-0 mb-2 w-[310px] rounded-2xl p-2 z-40 spring-popover-in border border-black/10 dark:border-white/15 shadow-2xl"
          style={{
            maxWidth: 'calc(100vw - 32px)',
            backgroundColor: 'var(--bg-glass-strong)',
            backdropFilter: 'blur(28px) saturate(150%)',
            WebkitBackdropFilter: 'blur(28px) saturate(150%)',
          }}
        >
          <div className="px-2 pt-0.5 pb-1.5 flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Rabbit AI Models
            </span>
            <span className="text-[10px] font-medium text-neutral-400 dark:text-neutral-500 truncate max-w-[140px]">
              {activeModelLabel}
            </span>
          </div>
          {renderModelList(() => {
            setModelSheetOpen(false);
            setMenuOpen(false);
            setModelPickerOpen(false);
          })}
        </div>
      )}

      {/* Spring-Animated Liquid Glass + Tools Popover Sheet */}
      {isExpanded && menuOpen && (
        <div
          role="menu"
          aria-label="Rabbit AI Input Tools"
          className="pointer-events-auto absolute bottom-full left-0 mb-2 w-[300px] rounded-2xl liquid-glass-strong p-1.5 space-y-0.5 z-40 spring-popover-in border border-black/10 dark:border-white/15"
          style={{ maxWidth: 'calc(100vw - 32px)' }}
        >
          {/* Futuristic Rabbit AI Model Switcher inside + Menu */}
          <div className="p-0.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setModelPickerOpen((prev) => !prev)}
              className="spring-tap w-full min-h-[38px] px-2 py-1 rounded-lg flex items-center justify-between gap-2 text-[11.5px] font-medium text-neutral-900 dark:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/[0.06]"
            >
              <span className="flex items-center gap-2 min-w-0">
                <ModelBadgeIcon modelId={selectedModel} size="xs" />
                <span className="truncate font-semibold">{activeModelLabel}</span>
              </span>
              <ChevronRight
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  modelPickerOpen ? 'rotate-90' : ''
                }`}
              />
            </button>

            {modelPickerOpen && (
              <div className="mt-1 pt-1 border-t border-black/[0.06] dark:border-white/[0.08]">
                {renderModelList(() => {
                  setModelPickerOpen(false);
                  setMenuOpen(false);
                  setModelSheetOpen(false);
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onToggleCreateImageMode();
              setMenuOpen(false);
              handleExpandAndFocus();
            }}
            className="spring-tap w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2.5 text-xs text-neutral-900 dark:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/[0.08] text-left"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <ImagePlus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.createImage}</span>
            </span>
            <span
              className={`text-[11px] font-medium shrink-0 ${
                createImageMode
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-neutral-400 dark:text-neutral-500'
              }`}
            >
              {createImageMode ? t.on : t.off}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              fileInputRef.current?.click();
            }}
            className="spring-tap w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center gap-2.5 text-xs text-neutral-900 dark:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/[0.08] text-left"
          >
            <Paperclip className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.attachFile}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleSearch();
              setMenuOpen(false);
            }}
            className="spring-tap w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2.5 text-xs text-neutral-900 dark:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/[0.08] text-left"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.googleSearchGrounding}</span>
            </span>
            <span
              className={`text-[11px] font-medium shrink-0 ${
                useSearch
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-neutral-400 dark:text-neutral-500'
              }`}
            >
              {useSearch ? t.on : t.off}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenLanguageSettings();
            }}
            className="spring-tap w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2.5 text-xs text-neutral-900 dark:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/[0.08] text-left"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Globe className="w-3.5 h-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
              <span className="truncate">{t.languageLabel}</span>
            </span>
            <span className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 truncate max-w-[90px]">
              {languageLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenMapNotice();
            }}
            className="spring-tap w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2.5 text-xs text-neutral-900 dark:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/[0.08] text-left"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.map}</span>
            </span>
            <span className="text-[10px] text-neutral-400 dark:text-neutral-500 shrink-0">
              Live Map
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleWakeWord();
              setMenuOpen(false);
            }}
            className="spring-tap w-full min-h-[36px] px-3 py-1.5 rounded-xl flex items-center justify-between gap-2.5 text-xs text-neutral-900 dark:text-neutral-100 hover:bg-black/5 dark:hover:bg-white/[0.08] text-left"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <AudioWaveform className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.heyRabbitVoice}</span>
            </span>
            <span
              className={`text-[11px] font-medium shrink-0 ${
                wakeWordEnabled
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-neutral-400 dark:text-neutral-500'
              }`}
            >
              {wakeWordEnabled
                ? wakeStatus === 'triggered'
                  ? t.active
                  : t.on
                : t.off}
            </span>
          </button>
        </div>
      )}

      {/* Morphing Frosted Glass Pill: Minimized at rest -> Expands smoothly on tap */}
      <div
        onClick={!isExpanded ? handleExpandAndFocus : undefined}
        role={!isExpanded ? 'button' : undefined}
        tabIndex={!isExpanded ? 0 : undefined}
        onKeyDown={
          !isExpanded
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleExpandAndFocus();
                }
              }
            : undefined
        }
        aria-label={!isExpanded ? t.askRabbitPlaceholder : undefined}
        className={`pointer-events-auto relative max-w-full touch-manipulation liquid-glass-pill morph-pill-transition ${
          isExpanded
            ? `w-full max-w-[768px] ${useRoundedBox ? 'rounded-[22px]' : 'rounded-full'}`
            : 'w-[172px] max-w-[180px] h-[42px] rounded-full cursor-pointer hover:scale-[1.03] active:scale-[0.97]'
        }`}
      >
        {!isExpanded ? (
          <div className="relative z-10 h-[42px] px-3.5 flex items-center justify-center gap-2 select-none">
            <RabbitLogo size={18} isThinking={isStreaming} />
            <span className="text-xs font-medium text-neutral-800 dark:text-neutral-100 whitespace-nowrap truncate">
              {wakeWordEnabled ? t.heyRabbitPlaceholder : t.askRabbitShort}
            </span>
          </div>
        ) : (
          <div className="relative z-10 w-full">
            {/* Attachment Preview Strip */}
            {attachments.length > 0 && (
              <div className="flex items-center gap-1.5 px-3 pt-2 pb-1 overflow-x-auto">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="relative flex items-center gap-1.5 rounded-xl bg-neutral-200/75 dark:bg-white/[0.08] p-1 pr-6 shrink-0"
                  >
                    {att.kind === 'image' && att.previewUrl ? (
                      <img
                        src={att.previewUrl}
                        alt={att.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-neutral-300/70 dark:bg-white/10 flex items-center justify-center text-neutral-700 dark:text-neutral-200">
                        <FileText className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <div className="max-w-[100px]">
                      <div className="text-[11px] font-medium text-neutral-900 dark:text-neutral-100 truncate">
                        {att.name}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {Math.max(1, Math.round(att.size / 1024))} KB
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveAttachment(att.id)}
                      aria-label={`Remove ${att.name}`}
                      className="spring-tap absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-neutral-900/80 text-white dark:bg-white/20 flex items-center justify-center"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="min-h-[46px] flex items-end gap-1 py-[5px] px-2">
              <div className="h-8 flex items-center pl-1 pr-0.5 shrink-0 select-none">
                <RabbitLogo size={18} isThinking={isStreaming} />
              </div>

              <button
                type="button"
                onClick={() => {
                  setModelSheetOpen(false);
                  setMenuOpen((prev) => !prev);
                  setModelPickerOpen(false);
                }}
                style={{ background: menuOpen ? undefined : 'transparent' }}
                title="Tools, Create Image, AI Model & attachments"
                aria-label="Open tools, create image, AI model, and attachments menu"
                aria-expanded={menuOpen}
                className={`spring-tap relative h-8 w-8 flex items-center justify-center rounded-full shrink-0 touch-manipulation ${
                  menuOpen
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-black rotate-45'
                    : 'text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Plus className="w-4 h-4" />
                {!menuOpen && activeToolsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-teal-400" />
                )}
              </button>

              {/* One-tap clickable active model glass pill right next to + */}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setModelPickerOpen(false);
                  setModelSheetOpen((prev) => !prev);
                }}
                aria-label={`Switch Rabbit AI model (current: ${activeModelLabel})`}
                aria-expanded={modelSheetOpen}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  boxShadow: modelSheetOpen ? activeVisual.glowShadow : undefined,
                }}
                className={`spring-tap mb-[3px] h-[26px] pl-1 pr-1.5 rounded-full border inline-flex items-center gap-1 shrink-0 touch-manipulation transition-all ${
                  modelSheetOpen
                    ? 'border-white/30 dark:border-white/30'
                    : 'border-black/10 dark:border-white/15 hover:border-white/25'
                }`}
              >
                <ModelBadgeIcon modelId={selectedModel} size="xs" />
                <span className="text-[11px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap leading-none">
                  {activeModelShort}
                </span>
                <ChevronDown
                  className={`w-3 h-3 text-neutral-500 dark:text-neutral-300 transition-transform ${
                    modelSheetOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {createImageMode && (
                <button
                  type="button"
                  onClick={onToggleCreateImageMode}
                  title="Image creation mode active (click to turn off)"
                  className="spring-tap mb-1 px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300 text-[10px] font-semibold shrink-0 flex items-center gap-1"
                >
                  <ImagePlus className="w-3 h-3" />
                  <span>Image</span>
                  <X className="w-2.5 h-2.5" />
                </button>
              )}

              <textarea
                ref={textareaRef}
                rows={1}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  createImageMode
                    ? t.describeImagePlaceholder
                    : wakeWordEnabled
                      ? t.heyRabbitPlaceholder
                      : t.askRabbitPlaceholder
                }
                aria-label={t.askRabbitPlaceholder}
                style={{
                  height: '34px',
                  maxHeight: '108px',
                  fontSize: '16px',
                  background: 'transparent',
                  touchAction: 'manipulation',
                }}
                className="flex-1 min-w-0 resize-none py-[5px] px-1 text-base placeholder:text-base leading-[24px] text-neutral-950 dark:text-neutral-50 placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none overflow-y-auto transition-[height] duration-150 ease-out touch-manipulation"
              />

              <div className="flex items-center gap-1 shrink-0" style={{ background: 'transparent' }}>
                <button
                  type="button"
                  onClick={onToggleDictation}
                  style={{ background: isDictating ? undefined : 'transparent' }}
                  title={isDictating ? 'Stop voice input' : 'Voice-to-text microphone'}
                  aria-label={isDictating ? 'Stop voice input' : 'Voice-to-text microphone'}
                  className={`spring-tap h-8 w-8 flex items-center justify-center rounded-full touch-manipulation ${
                    isDictating
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-black animate-pulse'
                      : 'text-neutral-700 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  {isDictating ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={onStop}
                    title="Stop generating"
                    aria-label="Stop generating"
                    className="spring-tap h-8 w-8 flex items-center justify-center rounded-full touch-manipulation bg-neutral-900 text-white dark:bg-white dark:text-black hover:opacity-90"
                  >
                    <Square className="w-3 h-3 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!canSend}
                    style={{ background: canSend ? undefined : 'transparent' }}
                    title="Send message"
                    aria-label="Send message"
                    className={`spring-tap h-8 w-8 flex items-center justify-center rounded-full touch-manipulation ${
                      canSend
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-black hover:scale-[1.03]'
                        : 'text-neutral-500 dark:text-neutral-400 cursor-not-allowed'
                    }`}
                  >
                    <SendHorizontal className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
