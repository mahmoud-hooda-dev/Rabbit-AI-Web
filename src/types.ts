export type ThemePreference = 'system' | 'light' | 'dark';

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'document' | 'text';
  data: string; // base64
  previewUrl?: string;
  textContent?: string;
}

export interface GroundingSource {
  url: string;
  title?: string;
}

export type ThinkingSourceId =
  | 'rabbit'
  | 'google'
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'x'
  | 'tiktok'
  | 'linkedin'
  | 'wikipedia'
  | 'duckduckgo'
  | 'reddit'
  | 'stackoverflow'
  | 'github'
  | 'hackernews'
  | 'calc';

export interface ThinkingSource {
  id: ThinkingSourceId;
  name: string;
}

export interface GeneratedImageItem {
  url: string;
  fallbackUrl?: string;
  mimeType: string;
  prompt?: string;
  model?: string;
}

export interface TripReceiptTierBreakdown {
  id: RabbitTierId;
  name: string;
  unlockFee?: number;
  ratePerMin: number;
  durationMinutes: number;
  costEgp: number;
  costPerKm: number;
  batteryUsedPct: number;
  energyWh: number;
  remainingBatteryPct: number;
  roundTripSafe: boolean;
}

export interface TripReceiptData {
  id: string;
  createdAt: number;
  fromLabel: string;
  toLabel: string;
  distanceKm: number;
  durationMinutes: number;
  tier: RabbitTierId;
  tierName: string;
  unlockFee?: number;
  ratePerMin: number;
  costEgp: number;
  costPerKm: number;
  batteryUsedPct: number;
  energyWh: number;
  remainingBatteryPct: number;
  roundTripSafe: boolean;
  co2SavedKg: number;
  isGpsOrigin: boolean;
  isApproxRoute: boolean;
  tiers: TripReceiptTierBreakdown[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  attachments?: ChatAttachment[];
  generatedImages?: GeneratedImageItem[];
  sources?: GroundingSource[];
  receipt?: TripReceiptData;
  thinkingMs?: number;
  connectedSources?: ThinkingSource[];
  isError?: boolean;
  errorCode?: 'MODEL_NOT_FOUND' | 'GENERAL';
  failedModel?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  titleLocked?: boolean;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface AuthUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

export type RabbitTierId = 'standard' | 'pro' | 'ultra';

export type MapModeId = 'satellite' | 'terrain' | 'hybrid';

export interface TripLocation {
  label: string;
  lat: number;
  lng: number;
  placeId?: string;
}

export interface TripEstimate {
  origin: TripLocation;
  destination: TripLocation;
  distanceMeters: number;
  durationMillis: number;
  staticDurationMillis?: number;
  tier: RabbitTierId;
  ratePerMin: number;
  estimatedCostEgp: number;
}
