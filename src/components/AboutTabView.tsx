import React from 'react';
import {
  ArrowLeft,
  Cpu,
  Layers,
  Mic,
  MonitorSmartphone,
  Palette,
  Smartphone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { RABBIT_APP_VERSION, ZYNXOS_PORTAL_URL } from '../models';

interface AboutTabViewProps {
  onBackToChat: () => void;
  onOpenPortal: () => void;
  backToChatLabel?: string;
}

export const AboutTabView: React.FC<AboutTabViewProps> = ({
  onBackToChat,
  onOpenPortal,
  backToChatLabel = 'Back to Chat',
}) => {
  const appProps = [
    {
      label: 'Version',
      value: '4.5.9',
      detail: 'ZynxOS 4 Release',
      icon: Sparkles,
    },
    {
      label: 'System Core',
      value: 'ZynxOS 4',
      detail: 'Liquid Glass UI',
      icon: Layers,
    },
    {
      label: 'AI Engine',
      value: 'Gemini Suite',
      detail: 'Search & Image Ready',
      icon: Cpu,
    },
    {
      label: 'Cross-Device',
      value: 'PWA Ready',
      detail: 'Android · iOS · PC',
      icon: MonitorSmartphone,
    },
    {
      label: 'Android App',
      value: 'APK 6.0 – 17',
      detail: 'Native Maps & Sync',
      icon: Smartphone,
    },
    {
      label: 'Voice Engine',
      value: 'Gemini Neural',
      detail: 'Aoede · Zephyr · Puck',
      icon: Mic,
    },
    {
      label: 'Display Mode',
      value: 'OLED #000000',
      detail: 'Zero Blue Tint UI',
      icon: Palette,
    },
    {
      label: 'Creator',
      value: 'Mahmoud',
      detail: 'Rabbit AI Official',
      icon: UserCheck,
    },
  ];

  return (
    <div className="relative flex-1 min-h-0 h-full overflow-y-auto overflow-x-hidden flex flex-col">
      {/* Centered Ambient App Logo: Maximizes first, then settles into subtle backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 sm:absolute flex items-center justify-center overflow-hidden z-0"
      >
        <img
          src="/rabbit-logo.png"
          alt=""
          draggable={false}
          className="w-[210px] h-[210px] sm:w-[290px] sm:h-[290px] object-contain select-none about-logo-maximize"
        />
      </div>

      {/* Foreground Content (fades & sharpens in after logo maximize finishes) */}
      <div className="relative z-10 max-w-3xl mx-auto w-full px-4 sm:px-6 pt-16 sm:pt-18 pb-8 flex-1 flex flex-col justify-between gap-6">
        <div
          className="flex items-center justify-between gap-2 about-info-reveal"
          style={{ animationDelay: '640ms' }}
        >
          <button
            type="button"
            onClick={onBackToChat}
            className="spring-tap min-h-[36px] px-3 py-1.5 rounded-full liquid-glass text-xs font-medium text-neutral-900 dark:text-neutral-100 inline-flex items-center gap-1.5 hover:opacity-90"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backToChatLabel}</span>
          </button>

          <a
            href={ZYNXOS_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onOpenPortal()}
            className="spring-tap min-h-[36px] px-3 py-1.5 rounded-full liquid-glass text-[11px] font-medium text-neutral-700 dark:text-neutral-200 hover:opacity-90 inline-flex items-center"
          >
            News &amp; APK Portal
          </a>
        </div>

        {/* Center Hero Branding */}
        <div className="py-4 sm:py-6 flex flex-col items-center justify-center text-center space-y-3">
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-glass text-[11px] font-medium text-neutral-700 dark:text-neutral-300 about-info-reveal"
            style={{ animationDelay: '700ms' }}
          >
            <span>Rabbit AI Web App</span>
            <span className="opacity-40">·</span>
            <span className="font-mono-code font-semibold text-neutral-950 dark:text-white">
              Version 4.5.9 ({RABBIT_APP_VERSION})
            </span>
          </div>

          <h1
            className="font-display font-semibold tracking-tight text-2xl sm:text-4xl leading-[1.15] text-neutral-950 dark:text-white max-w-2xl about-info-reveal"
            style={{ animationDelay: '760ms' }}
          >
            powered by ZynxOS 4 <span className="opacity-45 font-normal">|</span> By Mahmoud
          </h1>

          <p
            className="text-xs text-neutral-600 dark:text-neutral-400 max-w-md about-info-reveal"
            style={{ animationDelay: '820ms' }}
          >
            Adaptive pure OLED Liquid Glass AI assistant built for phones, tablets, foldables, and desktops.
          </p>
        </div>

        {/* Compact Square-Shaped App Props Grid */}
        <div className="space-y-2 pb-2">
          <div
            className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 px-1 about-info-reveal"
            style={{ animationDelay: '860ms' }}
          >
            App Properties
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {appProps.map((prop, idx) => {
              const Icon = prop.icon;
              return (
                <div
                  key={prop.label}
                  style={{ animationDelay: `${900 + idx * 55}ms` }}
                  className="card-interactive aspect-square rounded-2xl liquid-glass p-3 flex flex-col justify-between text-left about-info-reveal"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="w-7 h-7 rounded-xl bg-black/[0.06] dark:bg-white/[0.08] flex items-center justify-center text-neutral-900 dark:text-white shrink-0">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[9px] font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400 text-right">
                      {prop.label}
                    </span>
                  </div>

                  <div className="space-y-0.5 min-w-0">
                    <div className="font-display text-sm sm:text-base font-semibold text-neutral-950 dark:text-white leading-tight break-words">
                      {prop.value}
                    </div>
                    <div className="text-[10px] text-neutral-600 dark:text-neutral-400 leading-snug line-clamp-2">
                      {prop.detail}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
