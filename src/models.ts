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

export const DEFAULT_GEMINI_MODEL = 'gemini-3-flash-preview';

export const FREE_TIER_CHAT_FALLBACK_MODELS = [
  'gemini-3-flash-preview',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
] as const;

export const DEPRECATED_MODEL_REMAP: Record<string, string> = {
  'gemini-2.5-flash': 'gemini-3-flash-preview',
  'gemini-2.5-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-2.0-flash': 'gemini-3-flash-preview',
  'gemini-2.0-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-2.5-pro': 'gemini-3.8-flash',
  'gemini-3-pro-preview': 'gemini-3-flash-preview',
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
  id: string;
  name: string;
  description: string;
  isDefault?: boolean;
}

export const GEMINI_MODEL_PRESETS: GeminiModelPreset[] = [
  {
    id: 'gemini-3-flash-preview',
    name: 'Rabbit 3 Flash',
    description: 'Instant sub-second everyday responses (Default)',
    isDefault: true,
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Rabbit 3.5 Lite',
    description: 'Ultra-fast lightweight replies',
  },
  {
    id: 'gemini-3.8-flash',
    name: 'Rabbit 3.8 Flash',
    description: 'Balanced depth & analytical reasoning',
  },
  {
    id: 'gemini-4-hydrogen',
    name: 'Rabbit 4 Hydrogen',
    description: 'Next-gen Gemini 4 flash model',
  },
  {
    id: 'gemini-3.1-pro-preview',
    name: 'Rabbit 3.1 Pro',
    description: 'Deep reasoning & complex coding (Paid key)',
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

export function getModelDisplayName(modelId: string): string {
  const preset = GEMINI_MODEL_PRESETS.find((m) => m.id === modelId);
  if (preset) return preset.name;
  return modelId || 'Rabbit Lite';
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
