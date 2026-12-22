import React from 'react';
import { Atom, Crown, Flame, Sparkles, Terminal, Zap } from 'lucide-react';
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
  'rabbit-helium': {
    iconWrap:
      'bg-cyan-500/18 border border-cyan-400/40 shadow-[0_0_12px_rgba(34,211,238,0.35)]',
    iconColor: 'text-cyan-500 dark:text-cyan-300',
    pillClass:
      'bg-cyan-500/15 text-cyan-700 dark:text-cyan-200 border border-cyan-400/35',
    activeRowClass:
      'bg-cyan-500/[0.11] dark:bg-cyan-400/[0.12] border border-cyan-400/55 shadow-[0_0_18px_rgba(34,211,238,0.22)]',
    checkClass: 'text-cyan-500 dark:text-cyan-300',
    glowShadow: '0 0 12px rgba(34, 211, 238, 0.35)',
  },
  'rabbit-hop-3': {
    iconWrap:
      'bg-gradient-to-br from-teal-400/25 via-cyan-400/15 to-purple-500/28 border border-teal-400/45 shadow-[0_0_14px_rgba(45,212,191,0.32)]',
    iconColor: 'text-teal-600 dark:text-teal-200',
    pillClass:
      'bg-gradient-to-r from-teal-500/15 to-purple-500/15 text-teal-700 dark:text-teal-200 border border-teal-400/35',
    activeRowClass:
      'bg-gradient-to-r from-teal-500/[0.12] to-purple-500/[0.12] border border-teal-400/55 shadow-[0_0_18px_rgba(45,212,191,0.24)]',
    checkClass: 'text-teal-500 dark:text-teal-300',
    glowShadow: '0 0 14px rgba(45, 212, 191, 0.32)',
  },
  'rabbit-neon': {
    iconWrap:
      'bg-fuchsia-500/18 border border-fuchsia-400/45 shadow-[0_0_12px_rgba(232,121,249,0.38)]',
    iconColor: 'text-fuchsia-600 dark:text-fuchsia-300',
    pillClass:
      'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-200 border border-fuchsia-400/35',
    activeRowClass:
      'bg-fuchsia-500/[0.11] dark:bg-fuchsia-400/[0.12] border border-fuchsia-400/55 shadow-[0_0_18px_rgba(232,121,249,0.22)]',
    checkClass: 'text-fuchsia-500 dark:text-fuchsia-300',
    glowShadow: '0 0 12px rgba(232, 121, 249, 0.38)',
  },
  'rabbit-carbon': {
    iconWrap:
      'bg-gradient-to-br from-emerald-500/22 to-zinc-300/20 border border-emerald-400/45 shadow-[0_0_12px_rgba(52,211,153,0.34)]',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
    pillClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 border border-emerald-400/35',
    activeRowClass:
      'bg-emerald-500/[0.11] dark:bg-emerald-400/[0.12] border border-emerald-400/55 shadow-[0_0_18px_rgba(52,211,153,0.22)]',
    checkClass: 'text-emerald-500 dark:text-emerald-300',
    glowShadow: '0 0 12px rgba(52, 211, 153, 0.34)',
  },
  'rabbit-quantum': {
    iconWrap:
      'bg-violet-500/20 border border-violet-400/45 shadow-[0_0_12px_rgba(167,139,250,0.40)]',
    iconColor: 'text-violet-600 dark:text-violet-300',
    pillClass:
      'bg-violet-500/15 text-violet-700 dark:text-violet-200 border border-violet-400/35',
    activeRowClass:
      'bg-violet-500/[0.12] dark:bg-violet-400/[0.13] border border-violet-400/55 shadow-[0_0_18px_rgba(167,139,250,0.24)]',
    checkClass: 'text-violet-500 dark:text-violet-300',
    glowShadow: '0 0 12px rgba(167, 139, 250, 0.40)',
  },
  'rabbit-ultra': {
    iconWrap:
      'bg-gradient-to-br from-cyan-400/28 via-teal-300/18 to-amber-400/28 border border-amber-300/55 shadow-[0_0_16px_rgba(251,191,36,0.34)]',
    iconColor: 'text-amber-600 dark:text-amber-200',
    pillClass:
      'bg-gradient-to-r from-cyan-500/15 to-amber-500/20 text-amber-700 dark:text-amber-200 border border-amber-400/45',
    activeRowClass:
      'bg-gradient-to-r from-cyan-500/[0.12] to-amber-500/[0.12] border border-amber-300/60 shadow-[0_0_20px_rgba(251,191,36,0.24)]',
    checkClass: 'text-amber-500 dark:text-amber-300',
    glowShadow: '0 0 16px rgba(251, 191, 36, 0.34)',
  },
};

export function resolveVisualModelId(modelId: string): RabbitModelId {
  const mapped = DEPRECATED_MODEL_REMAP[modelId] || modelId;
  if (mapped in MODEL_VISUALS) return mapped as RabbitModelId;
  return 'rabbit-hop-3';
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
    case 'rabbit-helium':
      return <Zap className={className} />;
    case 'rabbit-hop-3':
      return <Sparkles className={className} />;
    case 'rabbit-neon':
      return <Flame className={className} />;
    case 'rabbit-carbon':
      return <Terminal className={className} />;
    case 'rabbit-quantum':
      return <Atom className={className} />;
    case 'rabbit-ultra':
      return <Crown className={className} />;
  }
};

export const ModelBadgeIcon: React.FC<{
  modelId: string;
  size?: 'xs' | 'sm' | 'md';
}> = ({ modelId, size = 'md' }) => {
  const spec = getModelVisualSpec(modelId);
  const box =
    size === 'xs'
      ? 'w-4 h-4 rounded-md'
      : size === 'sm'
        ? 'w-7 h-7 rounded-lg'
        : 'w-8 h-8 rounded-xl';
  const glyph =
    size === 'xs' ? 'w-2.5 h-2.5' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <span
      className={`${box} ${spec.iconWrap} ${spec.iconColor} inline-flex items-center justify-center shrink-0`}
    >
      <ModelGlyph modelId={modelId} className={glyph} />
    </span>
  );
};
