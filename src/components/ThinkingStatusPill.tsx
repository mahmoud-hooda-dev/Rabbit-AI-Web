import React, { useEffect, useId, useMemo, useState } from 'react';
import { Calculator, Clock, Globe } from 'lucide-react';
import type { ThinkingSource, ThinkingSourceId } from '../types';

export function formatElapsedTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
}

export function detectSourceFromUrl(url: string): ThinkingSourceId {
  const lower = url.toLowerCase();
  if (lower.includes('rabbitmobility.com') || lower.includes('rabbit-mobility')) return 'rabbit';
  if (lower.includes('instagram.com')) return 'instagram';
  if (lower.includes('facebook.com') || lower.includes('fb.com') || lower.includes('fb.watch'))
    return 'facebook';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('x.com') || lower.includes('twitter.com')) return 'x';
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (lower.includes('wikipedia.org')) return 'wikipedia';
  if (lower.includes('reddit.com')) return 'reddit';
  if (lower.includes('stackoverflow.com') || lower.includes('stackexchange.com'))
    return 'stackoverflow';
  if (lower.includes('github.com')) return 'github';
  if (lower.includes('news.ycombinator.com')) return 'hackernews';
  if (lower.includes('duckduckgo.com')) return 'duckduckgo';
  return 'google';
}

const DEFAULT_FALLBACK_SOURCES: ThinkingSource[] = [
  { id: 'rabbit', name: 'Rabbit Mobility' },
  { id: 'google', name: 'Google' },
  { id: 'instagram', name: 'Instagram' },
  { id: 'facebook', name: 'Facebook' },
];

const CALC_FALLBACK_SOURCES: ThinkingSource[] = [
  { id: 'calc', name: 'Calculator' },
  { id: 'rabbit', name: 'Rabbit Mobility' },
  { id: 'google', name: 'Google' },
];

function ensureMinimumThreeSources(
  sources: ThinkingSource[],
  isCalc: boolean
): ThinkingSource[] {
  const unique: ThinkingSource[] = [];
  const push = (src: ThinkingSource) => {
    if (!unique.some((x) => x.id === src.id)) unique.push(src);
  };
  for (const s of sources) push(s);
  const padPool = isCalc ? CALC_FALLBACK_SOURCES : DEFAULT_FALLBACK_SOURCES;
  for (const p of padPool) {
    if (unique.length >= 3) break;
    push(p);
  }
  return unique;
}

const InstagramGlyph: React.FC<{ size: number; className?: string }> = ({ size, className = '' }) => {
  const rawId = useId();
  const gradId = `ig-grad-${rawId.replace(/:/g, '')}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="10%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="5.5" fill={`url(#${gradId})`} />
      <rect x="6" y="6" width="12" height="12" rx="3.8" fill="none" stroke="#fff" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="2.8" fill="none" stroke="#fff" strokeWidth="1.9" />
      <circle cx="15.8" cy="8.2" r="1" fill="#fff" />
    </svg>
  );
};

export const SourceBrandLogo: React.FC<{
  id: ThinkingSourceId;
  size?: number;
  className?: string;
}> = ({ id, size = 14, className = '' }) => {
  switch (id) {
    case 'rabbit':
      return (
        <img
          src="/rabbit-logo.png"
          alt=""
          width={size}
          height={size}
          draggable={false}
          className={`shrink-0 object-contain dark:brightness-110 ${className}`}
          aria-hidden="true"
        />
      );
    case 'instagram':
      return <InstagramGlyph size={size} className={className} />;
    case 'facebook':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="11" fill="#1877F2" />
          <path
            fill="#fff"
            d="M15.12 12.6h-2.1v7.4h-3.05v-7.4H8.4v-2.6h1.57V8.33c0-2.1 1.01-3.33 3.45-3.33h2.12v2.52h-1.33c-.99 0-1.19.41-1.19 1.18V10h2.48l-.38 2.6z"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#FF0000" />
          <path fill="#fff" d="M10 8.8l5.8 3.2L10 15.2V8.8z" />
        </svg>
      );
    case 'x':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 fill-current ${className}`}
          aria-hidden="true"
        >
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="11" fill="#010101" />
          <path
            fill="#25F4EE"
            d="M14.1 6h1.8c.2 1.3 1 2.2 2.3 2.5v1.8c-1 0-1.9-.3-2.5-.8v4.6a4 4 0 1 1-3.6-4v1.9a2.1 2.1 0 1 0 1.6 2V6z"
            transform="translate(-0.5 -0.3)"
          />
          <path
            fill="#FE2C55"
            d="M14.1 6h1.8c.2 1.3 1 2.2 2.3 2.5v1.8c-1 0-1.9-.3-2.5-.8v4.6a4 4 0 1 1-3.6-4v1.9a2.1 2.1 0 1 0 1.6 2V6z"
            transform="translate(0.5 0.3)"
          />
          <path
            fill="#fff"
            d="M14.1 6h1.8c.2 1.3 1 2.2 2.3 2.5v1.8c-1 0-1.9-.3-2.5-.8v4.6a4 4 0 1 1-3.6-4v1.9a2.1 2.1 0 1 0 1.6 2V6z"
          />
        </svg>
      );
    case 'linkedin':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
          <circle cx="7.4" cy="8.2" r="1.4" fill="#fff" />
          <rect x="6.2" y="10.4" width="2.4" height="7.4" fill="#fff" />
          <path
            fill="#fff"
            d="M10.4 10.4h2.3v1.1c.4-.7 1.3-1.3 2.5-1.3 2.1 0 3.2 1.3 3.2 3.5v4.1h-2.4v-3.7c0-1.1-.4-1.8-1.4-1.8s-1.8.7-1.8 1.9v3.6h-2.4v-7.4z"
          />
        </svg>
      );
    case 'google':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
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
      );
    case 'reddit':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="11" fill="#FF4500" />
          <path
            fill="#fff"
            d="M19.2 12.1a1.5 1.5 0 0 0-2.56-1.06c-1.15-.74-2.67-1.2-4.34-1.27l.74-3.48 2.41.51a1.1 1.1 0 1 0 .18-.85l-2.75-.58a.44.44 0 0 0-.52.34l-.84 3.96c-1.7.06-3.25.52-4.41 1.27a1.5 1.5 0 1 0-1.66 2.47c-.03.21-.05.42-.05.64 0 2.52 2.94 4.56 6.56 4.56s6.56-2.04 6.56-4.56c0-.21-.02-.42-.05-.62a1.5 1.5 0 0 0 .72-1.32zM8.9 13.4a1.05 1.05 0 1 1 2.1 0 1.05 1.05 0 0 1-2.1 0zm5.82 2.86c-.76.76-2.2.82-2.72.82s-1.96-.06-2.72-.82a.35.35 0 0 1 .5-.5c.48.48 1.49.65 2.22.65s1.74-.17 2.22-.65a.35.35 0 0 1 .5.5zm-.67-1.81a1.05 1.05 0 1 1 0-2.1 1.05 1.05 0 0 1 0 2.1z"
          />
        </svg>
      );
    case 'github':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 fill-current ${className}`}
          aria-hidden="true"
        >
          <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
        </svg>
      );
    case 'stackoverflow':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
          <path fill="#BCBBBB" d="M18.9 21H3.6v-6.9H2v8.5h18.5v-8.5h-1.6z" />
          <path
            fill="#F48024"
            d="M5.9 19.3h10.8v-2.1H5.9zm.4-4.2 10.5 2.2.4-2.1-10.5-2.2zm1.4-4.9 9.7 4.5.9-1.9-9.7-4.5zm2.7-4.7 8.2 6.9 1.4-1.6-8.2-6.9zM15.7 1l-1.7 1.3 6.4 8.6 1.7-1.3z"
          />
        </svg>
      );
    case 'hackernews':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect width="24" height="24" rx="4" fill="#FF6600" />
          <path fill="#fff" d="M11.2 13.4 6.6 5h2.2l3.2 6.4L15.2 5h2.2l-4.6 8.4V19h-1.6z" />
        </svg>
      );
    case 'wikipedia':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10.5" fill="currentColor" opacity="0.14" />
          <text
            x="12"
            y="16.2"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fontFamily="Georgia, serif"
            fill="currentColor"
          >
            W
          </text>
        </svg>
      );
    case 'duckduckgo':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={`shrink-0 ${className}`}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10.5" fill="#DE5833" />
          <circle cx="12" cy="10.5" r="4.5" fill="#fff" />
          <ellipse cx="14.2" cy="11.2" rx="3" ry="1.4" fill="#F6C324" />
        </svg>
      );
    case 'calc':
      return <Calculator style={{ width: size, height: size }} className={`shrink-0 text-teal-500 ${className}`} />;
    default:
      return <Globe style={{ width: size, height: size }} className={`shrink-0 text-teal-500 ${className}`} />;
  }
};

/** Looping miniature clone of the exact app opening calligraphic stroke-draw + shimmer animation */
const RabbitOpeningSearchLogo: React.FC<{ size?: number }> = ({ size = 20 }) => {
  const rawId = useId();
  const maskId = `rabbit-search-mask-${rawId.replace(/:/g, '')}`;
  return (
    <div
      aria-hidden="true"
      className="relative shrink-0 overflow-hidden search-rabbit-loop"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full block dark:brightness-110">
        <defs>
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="100"
            height="100"
          >
            <rect x="0" y="0" width="100" height="100" fill="black" />
            <path
              pathLength={100}
              d="M 22.5 67.0 C 26.5 61.5, 36.5 59.8, 43.8 64.8 C 50.2 69.5, 50.5 81.8, 43.5 88.8 C 35.0 95.2, 20.5 91.5, 13.0 81.5 C 7.2 73.0, 8.2 60.8, 14.5 53.0 C 19.5 47.0, 27.2 45.2, 36.5 45.4 L 66.5 45.6"
              fill="none"
              stroke="white"
              strokeWidth="8.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="search-rabbit-stroke-1"
            />
            <path
              pathLength={100}
              d="M 49.5 43.2 C 39.5 34.5, 30.8 24.5, 28.8 14.2 C 28.0 8.8, 30.5 6.8, 36.2 10.2 C 48.0 17.5, 71.5 33.8, 86.5 45.8 C 91.5 50.5, 91.8 59.8, 85.2 64.2 C 79.2 66.8, 67.5 65.2, 60.5 69.5 C 54.8 73.8, 55.2 83.8, 61.6 89.2"
              fill="none"
              stroke="white"
              strokeWidth="8.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="search-rabbit-stroke-2"
            />
          </mask>
        </defs>
        <image
          href="/rabbit-logo.png"
          x="0"
          y="0"
          width="100"
          height="100"
          preserveAspectRatio="xMidYMid meet"
          mask={`url(#${maskId})`}
        />
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none overflow-hidden"
        style={{
          maskImage: "url('/rabbit-logo.png')",
          WebkitMaskImage: "url('/rabbit-logo.png')",
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
        }}
      >
        <div
          className="w-[72%] h-[160%] -top-[30%] relative search-rabbit-shimmer"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(45, 212, 191, 0.45) 38%, rgba(255, 255, 255, 0.65) 50%, rgba(168, 85, 247, 0.45) 64%, transparent 100%)',
          }}
        />
      </div>
    </div>
  );
};

export interface LiveThinkingState {
  phase:
    | 'connecting'
    | 'gathering'
    | 'calculating'
    | 'deep_searching'
    | 'ultra_thinking'
    | 'working';
  activeSource?: ThinkingSource;
  connectedSources: ThinkingSource[];
  startedAt: number;
  isCarbon?: boolean;
}

export const ThinkingStatusPill: React.FC<{
  state: LiveThinkingState;
  isCreatingImage?: boolean;
  creatingImageLabel?: string;
}> = ({ state, isCreatingImage = false, creatingImageLabel = 'Creating image...' }) => {
  const [elapsedMs, setElapsedMs] = useState(() => Math.max(0, Date.now() - state.startedAt));
  const [wheelStep, setWheelStep] = useState(0);

  useEffect(() => {
    setElapsedMs(Math.max(0, Date.now() - state.startedAt));
    const timer = window.setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() - state.startedAt));
    }, 250);
    return () => window.clearInterval(timer);
  }, [state.startedAt]);

  const isPureCalc =
    state.phase === 'calculating' ||
    (state.connectedSources.length > 0 &&
      state.connectedSources.every((s) => s.id === 'calc' || s.id === 'rabbit'));

  const wheelPool = useMemo(
    () => ensureMinimumThreeSources(state.connectedSources, isPureCalc),
    [state.connectedSources, isPureCalc]
  );

  // Spin the 3-logo wheel continuously whenever there are more than 3 sources
  useEffect(() => {
    if (isCreatingImage || wheelPool.length <= 3) return;
    const id = window.setInterval(() => {
      setWheelStep((prev) => prev + 1);
    }, state.phase === 'deep_searching' || state.phase === 'ultra_thinking' ? 580 : 750);
    return () => window.clearInterval(id);
  }, [isCreatingImage, wheelPool.length, state.phase]);

  const visibleThree = useMemo(() => {
    const start = wheelPool.length > 3 ? wheelStep % wheelPool.length : 0;
    return [0, 1, 2].map((slotIdx) => wheelPool[(start + slotIdx) % wheelPool.length]);
  }, [wheelPool, wheelStep]);

  const focusSource =
    wheelPool.length > 3
      ? visibleThree[0]
      : state.activeSource ?? visibleThree[0];

  let label = 'Working on it...';
  if (isCreatingImage) {
    label = creatingImageLabel;
  } else if (state.phase === 'calculating') {
    label = 'Calculating exact values...';
  } else if (state.phase === 'deep_searching') {
    label = focusSource
      ? `Deep searching ${focusSource.name}...`
      : 'Deep searching connected apps...';
  } else if (state.phase === 'ultra_thinking') {
    label = 'Thinking ultra deep...';
  } else if (state.phase === 'connecting' && focusSource) {
    label = `Connecting to ${focusSource.name}`;
  } else if (state.phase === 'gathering') {
    label = 'Gathering information...';
  } else {
    label = 'Working on it...';
  }

  const isUltraPhase =
    state.isCarbon || state.phase === 'deep_searching' || state.phase === 'ultra_thinking';

  return (
    <div className="inline-flex flex-wrap items-center gap-2 py-1 px-0 bg-transparent text-xs text-neutral-700 dark:text-neutral-200 max-w-full">
      {/* Rabbit AI Logo performing the exact app opening stroke-draw + shimmer animation */}
      <RabbitOpeningSearchLogo size={20} />

      {/* 3-slot App Logo Wheel (minimum 3 logos; replaces like a circular wheel when > 3) */}
      {!isCreatingImage && (
        <span
          className="inline-flex items-center -space-x-1 shrink-0"
          style={{ perspective: '120px' }}
          aria-hidden="true"
        >
          {visibleThree.map((src, slotIdx) => (
            <span
              key={`${slotIdx}-${src.id}-${wheelStep}`}
              style={{ animationDelay: `${slotIdx * 45}ms` }}
              className={`logo-wheel-slot w-[18px] h-[18px] rounded-full bg-white/95 dark:bg-[#17171a]/95 shadow-xs ${
                isUltraPhase
                  ? 'ring-1 ring-teal-400/50 dark:ring-purple-400/50'
                  : 'ring-1 ring-black/10 dark:ring-white/15'
              }`}
              title={src.name}
            >
              <SourceBrandLogo id={src.id} size={11} />
            </span>
          ))}
        </span>
      )}

      {/* Animated Status Label */}
      <span
        key={label}
        className={`font-medium truncate max-w-[220px] sm:max-w-none glass-text-reveal ${
          state.phase === 'ultra_thinking'
            ? 'bg-gradient-to-r from-teal-500 via-cyan-400 to-purple-500 bg-clip-text text-transparent font-semibold'
            : ''
        }`}
      >
        {label}
      </span>

      {/* Subtle Ultra Deep marker for Rabbit 4 Carbon */}
      {!isCreatingImage && isUltraPhase && (
        <span className="text-[9.5px] font-mono-code font-semibold tracking-wider uppercase text-teal-600 dark:text-teal-300 opacity-90 shrink-0">
          Ultra Deep
        </span>
      )}

      {/* Live Stopwatch (seconds & minutes) */}
      <span className="inline-flex items-center gap-1 pl-1.5 border-l border-black/15 dark:border-white/20 text-[10.5px] font-mono-code text-neutral-500 dark:text-neutral-400 shrink-0">
        <Clock className="w-3 h-3 opacity-75" />
        <span>{formatElapsedTime(elapsedMs)}</span>
      </span>
    </div>
  );
};

export const ThoughtDurationBadge: React.FC<{
  thinkingMs: number;
  connectedSources?: ThinkingSource[];
}> = ({ thinkingMs, connectedSources = [] }) => {
  const isCalcOnly =
    connectedSources.length > 0 &&
    connectedSources.every((s) => s.id === 'calc' || s.id === 'rabbit');
  const displaySources = useMemo(
    () =>
      connectedSources.length > 0
        ? ensureMinimumThreeSources(connectedSources, isCalcOnly).slice(0, 3)
        : [],
    [connectedSources, isCalcOnly]
  );

  return (
    <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 bg-transparent text-[10.5px] font-mono-code text-neutral-500 dark:text-neutral-400">
      {displaySources.length > 0 && (
        <span className="inline-flex items-center -space-x-1">
          {displaySources.map((src) => (
            <span
              key={src.id}
              className="w-3.5 h-3.5 rounded-full bg-white dark:bg-[#1b1b1e] ring-1 ring-black/10 dark:ring-white/15 flex items-center justify-center"
              title={src.name}
            >
              <SourceBrandLogo id={src.id} size={9} />
            </span>
          ))}
        </span>
      )}
      <span>Thought for {formatElapsedTime(thinkingMs)}</span>
    </span>
  );
};
