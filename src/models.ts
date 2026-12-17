export const RABBIT_APP_VERSION = 'V1.0.0';
export const ZYNXOS_PORTAL_URL = 'https://zynx-os-web.vercel.app/';

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

export const FREE_TIER_CHAT_FALLBACK_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-4-hydrogen',
] as const;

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
    id: 'gemini-2.5-flash',
    name: 'Rabbit 2.5 Flash',
    description: 'Primary fast model with automatic free-tier fallback (Default)',
    isDefault: true,
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Rabbit 2.5 Flash-Lite',
    description: 'Lightweight high-quota quick answers',
  },
  {
    id: 'gemini-3.5-flash-lite',
    name: 'Rabbit 3.5 Lite',
    description: 'Ultra-fast everyday responses',
  },
  {
    id: 'gemini-3-flash-preview',
    name: 'Rabbit 3 Flash',
    description: 'Balanced speed & reasoning',
  },
  {
    id: 'gemini-3-pro-preview',
    name: 'Rabbit 3 Pro',
    description: 'Deep reasoning & complex coding',
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Rabbit 2.5 Pro',
    description: 'Advanced analytical tasks',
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
