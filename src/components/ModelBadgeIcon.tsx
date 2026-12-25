import React from 'react';
import { ImagePlus, Sparkles, Terminal, Wind, Zap } from 'lucide-react';
import { DEPRECATED_MODEL_REMAP, type RabbitModelId } from '../models';

export interface ModelVisualSpec {
  iconWrap: string;
  iconColor: string;
  pillClass: string;
  activeRowClass: string;
  checkClass: string;
  glowShadow: string;
}

const MODEL_VISUALS: Record<RabbitModelId, ModelVisualSpec> = {
  'rabbit-4-hydrogen': {
    iconWrap:
      'bg-gradient-to-br from-teal-400/25 via-cyan-400/15 to-purple-500/28 border border-teal-400/50 shadow-[0_0_14px_rgba(45,212,191,0.36)]',
    iconColor: 'text-teal-600 dark:text-teal-200',
    pillClass:
      'bg-gradient-to-r from-teal-500/15 to-purple-500/15 text-teal-700 dark:text-teal-200 border border-teal-400/35',
    activeRowClass:
      'bg-gradient-to-r from-teal-500/[0.13] to-purple-500/[0.13] border border-teal-400/55 shadow-[0_0_18px_rgba(45,212,191,0.24)]',
    checkClass: 'text-teal-500 dark:text-teal-300',
    glowShadow: '0 0 14px rgba(45, 212, 191, 0.42)',
  },
  'rabbit-3-5-flash': {
    iconWrap:
      'bg-cyan-500/20 border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.40)]',
    iconColor: 'text-cyan-600 dark:text-cyan-200',
    pillClass:
      'bg-cyan-500/15 text-cyan-700 dark:text-cyan-200 border border-cyan-400/35',
    activeRowClass:
      'bg-cyan-500/[0.12] dark:bg-cyan-400/[0.13] border border-cyan-400/55 shadow-[0_0_18px_rgba(34,211,238,0.24)]',
    checkClass: 'text-cyan-500 dark:text-cyan-300',
    glowShadow: '0 0 14px rgba(34, 211, 238, 0.42)',
  },
  'rabbit-4-carbon': {
    iconWrap:
      'bg-gradient-to-br from-emerald-500/24 to-zinc-300/20 border border-emerald-400/50 shadow-[0_0_12px_rgba(52,211,153,0.38)]',
    iconColor: 'text-emerald-600 dark:text-emerald-200',
    pillClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 border border-emerald-400/35',
    activeRowClass:
      'bg-emerald-500/[0.12] dark:bg-emerald-400/[0.13] border border-emerald-400/55 shadow-[0_0_18px_rgba(52,211,153,0.24)]',
    checkClass: 'text-emerald-500 dark:text-emerald-300',
    glowShadow: '0 0 14px rgba(52, 211, 153, 0.40)',
  },
  'rabbit-4-helium': {
    iconWrap:
      'bg-gradient-to-br from-sky-400/24 to-violet-500/24 border border-sky-400/50 shadow-[0_0_14px_rgba(56,189,248,0.40)]',
    iconColor: 'text-sky-600 dark:text-sky-200',
    pillClass:
      'bg-sky-500/15 text-sky-700 dark:text-sky-200 border border-sky-400/35',
    activeRowClass:
      'bg-gradient-to-r from-sky-500/[0.12] to-violet-500/[0.12] border border-sky-400/55 shadow-[0_0_18px_rgba(56,189,248,0.24)]',
    checkClass: 'text-sky-500 dark:text-sky-300',
    glowShadow: '0 0 14px rgba(56, 189, 248, 0.42)',
  },
  'rabbit-nano-banana-3': {
    iconWrap:
      'bg-gradient-to-br from-yellow-400/30 via-amber-400/20 to-orange-400/25 border border-yellow-400/60 shadow-[0_0_14px_rgba(250,204,21,0.42)]',
    iconColor: 'text-amber-600 dark:text-yellow-200',
    pillClass:
      'bg-gradient-to-r from-yellow-400/20 to-amber-500/20 text-amber-700 dark:text-yellow-200 border border-yellow-400/45',
    activeRowClass:
      'bg-gradient-to-r from-yellow-400/[0.14] to-amber-500/[0.13] border border-yellow-400/60 shadow-[0_0_18px_rgba(250,204,21,0.26)]',
    checkClass: 'text-amber-500 dark:text-yellow-300',
    glowShadow: '0 0 14px rgba(250, 204, 21, 0.44)',
  },
};

export function resolveVisualModelId(modelId: string): RabbitModelId {
  const mapped = DEPRECATED_MODEL_REMAP[modelId] || modelId;
  if (mapped in MODEL_VISUALS) return mapped as RabbitModelId;
  return 'rabbit-4-hydrogen';
}

export function getModelVisualSpec(modelId: string): ModelVisualSpec {
  return MODEL_VISUALS[resolveVisualModelId(modelId)];
}

export const ModelGlyph: React.FC<{ modelId: string; className?: string }> = ({
  modelId,
  className = 'w-4 h-4',
}) => {
  const id = resolveVisualModelId(modelId);
  switch (id) {
    case 'rabbit-4-hydrogen':
      return <Sparkles className={className} />;
    case 'rabbit-3-5-flash':
      return <Zap className={className} />;
    case 'rabbit-4-carbon':
      return <Terminal className={className} />;
    case 'rabbit-4-helium':
      return <Wind className={className} />;
    case 'rabbit-nano-banana-3':
      return <ImagePlus className={className} />;
  }
};

export const ModelBadgeIcon: React.FC<{
  modelId: string;
  size?: 'xs' | 'sm' | 'md';
  animateOnChange?: boolean;
}> = ({ modelId, size = 'md', animateOnChange = false }) => {
  const resolved = resolveVisualModelId(modelId);
  const spec = getModelVisualSpec(resolved);
  const box =
    size === 'xs'
      ? 'w-5 h-5 rounded-full'
      : size === 'sm'
        ? 'w-7 h-7 rounded-xl'
        : 'w-8 h-8 rounded-xl';
  const glyph =
    size === 'xs' ? 'w-3 h-3' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <span
      key={animateOnChange ? resolved : undefined}
      className={`${box} ${spec.iconWrap} ${spec.iconColor} inline-flex items-center justify-center shrink-0 transition-all duration-300 ${
        animateOnChange ? 'model-logo-swap' : ''
      }`}
    >
      <ModelGlyph modelId={resolved} className={glyph} />
    </span>
  );
};
