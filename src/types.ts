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

export interface GeneratedImageItem {
  url: string;
  fallbackUrl?: string;
  mimeType: string;
  prompt?: string;
  model?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  attachments?: ChatAttachment[];
  generatedImages?: GeneratedImageItem[];
  sources?: GroundingSource[];
  isError?: boolean;
  errorCode?: 'MODEL_NOT_FOUND' | 'GENERAL';
  failedModel?: string;
}

export interface ChatSession {
  id: string;
  title: string;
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

export type MapModeId = 'roadmap' | 'satellite' | 'terrain' | 'hybrid';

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
