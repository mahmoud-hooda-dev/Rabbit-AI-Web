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
      value: RABBIT_APP_VERSION,
      detail: 'Official Web Release',
      icon: Sparkles,
    },
    {
      label: 'System Core',
      value: 'ZynxOS 3',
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
      {/* Centered Ambient App Logo in the Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 sm:absolute flex items-center justify-center overflow-hidden z-0"
      >
        <img
          src="/rabbit-logo.png"
          alt=""
          draggable={false}
          className="w-[240px] h-[240px] sm:w-[340px] sm:h-[340px] object-contain opacity-[0.14] dark:opacity-[0.18] select-none blur-[0.5px]"
        />
      </div>

      {/* Foreground Content (padded top so it clears transparent floating top header) */}
      <div className="relative z-10 max-w-3xl mx-auto w-full px-4 sm:px-6 pt-16 sm:pt-18 pb-8 flex-1 flex flex-col justify-between gap-6">
        <div className="flex items-center justify-between gap-2">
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
        <div className="py-4 sm:py-6 flex flex-col items-center justify-center text-center space-y-3 glass-text-reveal">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-glass text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
            <span>Rabbit AI Web App</span>
            <span className="opacity-40">·</span>
            <span className="font-mono-code font-semibold text-neutral-950 dark:text-white">
              {RABBIT_APP_VERSION}
            </span>
          </div>

          <h1 className="font-display font-semibold tracking-tight text-2xl sm:text-4xl leading-[1.15] text-neutral-950 dark:text-white max-w-2xl">
            powered by ZynxOS 3 <span className="opacity-45 font-normal">|</span> By Mahmoud
          </h1>

          <p className="text-xs text-neutral-600 dark:text-neutral-400 max-w-md">
            Adaptive pure OLED Liquid Glass AI assistant built for phones, tablets, foldables, and desktops.
          </p>
        </div>

        {/* Compact Square-Shaped App Props Grid */}
        <div className="space-y-2 pb-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 px-1">
            App Properties
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {appProps.map((prop) => {
              const Icon = prop.icon;
              return (
                <div
                  key={prop.label}
                  className="aspect-square rounded-2xl liquid-glass p-3 flex flex-col justify-between text-left glass-text-reveal"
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
