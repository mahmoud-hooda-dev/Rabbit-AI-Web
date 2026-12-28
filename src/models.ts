export const RABBIT_OS_NAME = 'ZynxOS 4';
export const RABBIT_APP_VERSION = 'V4.5.9';
export const RABBIT_APP_LAST_UPDATED = 'December 28, 2026';
export const RABBIT_APP_LAST_UPDATED_ISO = '2026-12-28T14:38:00Z';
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
  | 'rabbit-4-hydrogen'
  | 'rabbit-3-5-flash'
  | 'rabbit-4-carbon'
  | 'rabbit-4-helium'
  | 'rabbit-nano-banana-3';

export const DEFAULT_GEMINI_MODEL: RabbitModelId = 'rabbit-4-hydrogen';

export const FREE_TIER_CHAT_FALLBACK_MODELS = [
  'rabbit-4-hydrogen',
  'rabbit-3-5-flash',
  'rabbit-4-carbon',
  'rabbit-4-helium',
  'rabbit-nano-banana-3',
] as const;

/**
 * Seamlessly migrates any previously saved Rabbit or raw Gemini IDs
 * in localStorage to the 5 active Rabbit AI models.
 */
export const DEPRECATED_MODEL_REMAP: Record<string, string> = {
  // Previous Rabbit custom IDs
  'rabbit-hop-3': 'rabbit-4-hydrogen',
  'rabbit-neon': 'rabbit-4-hydrogen',
  'rabbit-quantum': 'rabbit-4-carbon',
  'rabbit-ultra': 'rabbit-4-carbon',
  'rabbit-carbon': 'rabbit-4-carbon',
  'rabbit-helium': 'rabbit-4-helium',
  // Legacy raw Gemini IDs
  'gemini-2.5-flash-lite': 'rabbit-3-5-flash',
  'gemini-3.5-flash-lite': 'rabbit-3-5-flash',
  'gemini-2.0-flash-lite': 'rabbit-3-5-flash',
  'gemini-2.5-flash': 'rabbit-4-hydrogen',
  'gemini-3-flash-preview': 'rabbit-4-hydrogen',
  'gemini-2.0-flash': 'rabbit-4-hydrogen',
  'gemini-3.8-flash': 'rabbit-3-5-flash',
  'gemini-4-hydrogen': 'rabbit-4-hydrogen',
  'gemini-2.5-pro': 'rabbit-4-carbon',
  'gemini-3-pro-preview': 'rabbit-4-carbon',
  'gemini-3.1-pro-preview': 'rabbit-4-carbon',
  'gemini-4-carbon': 'rabbit-4-carbon',
  'gemini-4-neon': 'rabbit-4-carbon',
  'gemini-4-argon': 'rabbit-4-carbon',
  'gemini-helium': 'rabbit-4-helium',
  'gemini-nano-banana-3': 'rabbit-nano-banana-3',
  'gemini-3.1-flash-lite-image': 'rabbit-nano-banana-3',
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
  tier: 'fast' | 'balanced' | 'pro' | 'image';
  isDefault?: boolean;
}

export const GEMINI_MODEL_PRESETS: GeminiModelPreset[] = [
  {
    id: 'rabbit-4-hydrogen',
    name: 'Rabbit 4 Hydrogen',
    shortName: 'Hydrogen',
    badge: 'BALANCED',
    description: 'Smart daily reasoning, coding & natural Gemini chat.',
    tier: 'balanced',
    isDefault: true,
  },
  {
    id: 'rabbit-3-5-flash',
    name: 'Rabbit 3.5 Flash',
    shortName: '3.5 Flash',
    badge: 'FAST',
    description: 'High-speed answers and lightweight everyday tasks.',
    tier: 'fast',
  },
  {
    id: 'rabbit-4-carbon',
    name: 'Rabbit 4 Carbon',
    shortName: 'Carbon',
    badge: 'PRO LOGIC',
    description: 'Deep step-by-step reasoning, math & architecture.',
    tier: 'pro',
  },
  {
    id: 'rabbit-4-helium',
    name: 'Rabbit 4 Helium',
    shortName: 'Helium',
    badge: 'INSTANT',
    description: 'Ultra-crisp replies for quick questions & ideas.',
    tier: 'fast',
  },
  {
    id: 'rabbit-nano-banana-3',
    name: 'Rabbit Nano Banana 3',
    shortName: 'Nano Banana',
    badge: 'IMAGE AI',
    description: 'Creative visual generation & multimodal Gemini chat.',
    tier: 'image',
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
  return 'Rabbit 4 Hydrogen';
}

export function getModelShortName(modelId: string): string {
  const preset = getModelPreset(modelId);
  if (preset) return preset.shortName;
  return 'Hydrogen';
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
