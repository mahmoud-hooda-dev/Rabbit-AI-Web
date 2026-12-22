export const RABBIT_APP_VERSION = 'V1.0.0';
export const RABBIT_APP_LAST_UPDATED = 'December 20, 2026';
export const RABBIT_APP_LAST_UPDATED_ISO = '2026-12-20T14:00:00Z';
export const ZYNXOS_PORTAL_URL = 'https://zynx-os-web.vercel.app/';

export interface RabbitMobilityTier {
  id: 'standard' | 'pro' | 'ultra';
  name: string;
  ratePerMin: number;
  tagline: string;
}

export const RABBIT_MOBILITY_TIERS: RabbitMobilityTier[] = [
  {
    id: 'standard',
    name: 'Standard',
    ratePerMin: 3,
    tagline: 'Everyday city rides',
  },
  {
    id: 'pro',
    name: 'Pro',
    ratePerMin: 3.35,
    tagline: 'Extra comfort & range',
  },
  {
    id: 'ultra',
    name: 'Ultra',
    ratePerMin: 3.95,
    tagline: 'Flagship performance',
  },
];

export type RabbitModelId =
  | 'rabbit-helium'
  | 'rabbit-hop-3'
  | 'rabbit-neon'
  | 'rabbit-carbon'
  | 'rabbit-quantum'
  | 'rabbit-ultra';

export const DEFAULT_GEMINI_MODEL: RabbitModelId = 'rabbit-hop-3';

export const FREE_TIER_CHAT_FALLBACK_MODELS = [
  'rabbit-hop-3',
  'rabbit-helium',
  'rabbit-neon',
  'rabbit-carbon',
  'rabbit-quantum',
  'rabbit-ultra',
] as const;

/**
 * Seamlessly migrates any previously saved raw backend model IDs
 * in localStorage to the custom branded Rabbit AI model lineup.
 */
export const DEPRECATED_MODEL_REMAP: Record<string, string> = {
  'gemini-2.5-flash-lite': 'rabbit-helium',
  'gemini-3.5-flash-lite': 'rabbit-helium',
  'gemini-2.0-flash-lite': 'rabbit-helium',
  'gemini-2.5-flash': 'rabbit-hop-3',
  'gemini-3-flash-preview': 'rabbit-hop-3',
  'gemini-2.0-flash': 'rabbit-hop-3',
  'gemini-3.8-flash': 'rabbit-quantum',
  'gemini-4-hydrogen': 'rabbit-hop-3',
  'gemini-2.5-pro': 'rabbit-carbon',
  'gemini-3-pro-preview': 'rabbit-carbon',
  'gemini-3.1-pro-preview': 'rabbit-ultra',
  'gemini-4-carbon': 'rabbit-carbon',
  'gemini-4-neon': 'rabbit-neon',
  'gemini-4-argon': 'rabbit-ultra',
};

export const OWNER_EMAILS = [
  'mahmouddodda2011mm@gmail.com',
  'mahmouddodda3011mm@gmail.com',
] as const;

export function isOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return OWNER_EMAILS.some((owner) => owner === normalized);
}

export interface GeminiModelPreset {
  id: RabbitModelId;
  name: string;
  shortName: string;
  badge: string;
  description: string;
  tier: 'fast' | 'balanced' | 'creative' | 'pro';
  isDefault?: boolean;
}

export const GEMINI_MODEL_PRESETS: GeminiModelPreset[] = [
  {
    id: 'rabbit-helium',
    name: 'Rabbit Helium',
    shortName: 'Helium',
    badge: 'INSTANT',
    description: 'Ultra-fast everyday replies with near-zero latency.',
    tier: 'fast',
  },
  {
    id: 'rabbit-hop-3',
    name: 'Rabbit Hop 3',
    shortName: 'Hop 3',
    badge: 'BALANCED',
    description: 'Smart daily reasoning, local context & natural chat.',
    tier: 'balanced',
    isDefault: true,
  },
  {
    id: 'rabbit-neon',
    name: 'Rabbit Neon',
    shortName: 'Neon',
    badge: 'CREATIVE',
    description: 'Expressive writing, fresh ideas & vivid brainstorming.',
    tier: 'creative',
  },
  {
    id: 'rabbit-carbon',
    name: 'Rabbit Carbon',
    shortName: 'Carbon',
    badge: 'PRO CODE',
    description: 'Precision coding, math, debugging & architecture.',
    tier: 'pro',
  },
  {
    id: 'rabbit-quantum',
    name: 'Rabbit Quantum',
    shortName: 'Quantum',
    badge: 'DEEP LOGIC',
    description: 'Multi-step analysis, synthesis & tough problem solving.',
    tier: 'pro',
  },
  {
    id: 'rabbit-ultra',
    name: 'Rabbit Ultra Mode',
    shortName: 'Ultra',
    badge: 'MAX SMARTIVITY',
    description: 'Deepest step-by-step reasoning across every nuance.',
    tier: 'pro',
  },
];

export type GeminiVoiceId = 'Aoede' | 'Zephyr' | 'Puck' | 'Charon';

export interface GeminiVoicePreset {
  id: GeminiVoiceId;
  name: string;
  description: string;
}

export const DEFAULT_GEMINI_VOICE: GeminiVoiceId = 'Aoede';

export const GEMINI_VOICE_PRESETS: GeminiVoicePreset[] = [
  {
    id: 'Aoede',
    name: 'Aoede',
    description: 'Warm, natural conversational female voice (Default)',
  },
  {
    id: 'Zephyr',
    name: 'Zephyr',
    description: 'Bright, clear expressive voice',
  },
  {
    id: 'Puck',
    name: 'Puck',
    description: 'Upbeat, energetic everyday voice',
  },
  {
    id: 'Charon',
    name: 'Charon',
    description: 'Deep, calm narrative voice',
  },
];

export function getModelPreset(modelId: string): GeminiModelPreset | undefined {
  const mapped = DEPRECATED_MODEL_REMAP[modelId] || modelId;
  return GEMINI_MODEL_PRESETS.find((m) => m.id === mapped);
}

export function getModelDisplayName(modelId: string): string {
  const preset = getModelPreset(modelId);
  if (preset) return preset.name;
  return 'Rabbit Hop 3';
}

export function getModelShortName(modelId: string): string {
  const preset = getModelPreset(modelId);
  if (preset) return preset.shortName;
  return 'Hop 3';
}

export function isImageGenerationPrompt(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return (
    /^(draw|sketch|paint|illustrate|render|create\s+(?:an?\s+)?(?:image|picture|photo|artwork|illustration|logo|wallpaper|portrait)|generate\s+(?:an?\s+)?(?:image|picture|photo|artwork|illustration|logo|wallpaper|portrait)|make\s+(?:an?\s+)?(?:image|picture|photo|artwork|illustration))\b/i.test(
      trimmed
    ) ||
    /\b(generate an image|create an image|draw me|paint me|make a picture of)\b/i.test(
      trimmed
    )
  );
}
