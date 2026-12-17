import type { GeminiVoiceId } from '../models';

export function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>-]{1,3}/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getVoicesAsync(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const immediate = synth.getVoices();
  if (immediate.length > 0) return Promise.resolve(immediate);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener('voiceschanged', finish);
      resolve(synth.getVoices());
    };
    synth.addEventListener('voiceschanged', finish);
    window.setTimeout(finish, 260);
  });
}

function pickBestNaturalVoice(
  voices: SpeechSynthesisVoice[],
  preferredVoice: GeminiVoiceId,
  speechLocale?: string
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const targetLang = (speechLocale || navigator.language || 'en-US').toLowerCase();
  const baseLang = targetLang.split('-')[0];
  const sameLangVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(baseLang)
  );
  const pool =
    sameLangVoices.length > 0
      ? sameLangVoices
      : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const candidates = pool.length > 0 ? pool : voices;

  const prefersMale = preferredVoice === 'Charon' || preferredVoice === 'Puck';

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    let score = 0;

    // Highest priority: Microsoft Online Neural & Google Neural voices
    if (name.includes('natural')) score += 60;
    if (name.includes('online')) score += 25;
    if (name.includes('google')) score += 45;
    if (name.includes('microsoft')) score += 35;
    if (name.includes('samantha') || name.includes('daniel') || name.includes('karen') || name.includes('serena')) {
      score += 30;
    }
    if (v.lang.toLowerCase() === targetLang) score += 20;
    if (!v.localService) score += 10;

    if (prefersMale) {
      if (
        name.includes('guy') ||
        name.includes('ryan') ||
        name.includes('andrew') ||
        name.includes('brian') ||
        name.includes('daniel') ||
        name.includes('male')
      ) {
        score += 18;
      }
    } else {
      if (
        name.includes('aria') ||
        name.includes('jenny') ||
        name.includes('ava') ||
        name.includes('emma') ||
        name.includes('sonia') ||
        name.includes('us english') ||
        name.includes('samantha') ||
        name.includes('female')
      ) {
        score += 18;
      }
    }

    return score;
  };

  return [...candidates].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
}

export async function speakWithEnhancedBrowserTTS(
  rawText: string,
  preferredVoice: GeminiVoiceId,
  callbacks: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  },
  speechLocale?: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  const text = cleanTextForSpeech(rawText);
  if (!text) return false;

  const synth = window.speechSynthesis;
  synth.cancel();

  const voices = await getVoicesAsync(synth);
  const chosenVoice = pickBestNaturalVoice(voices, preferredVoice, speechLocale);

  const utterance = new SpeechSynthesisUtterance(text);
  if (chosenVoice) {
    utterance.voice = chosenVoice;
    utterance.lang = chosenVoice.lang;
  } else if (speechLocale) {
    utterance.lang = speechLocale;
  }
  utterance.rate = preferredVoice === 'Puck' ? 1.04 : 0.99;
  utterance.pitch =
    preferredVoice === 'Charon' ? 0.92 : preferredVoice === 'Zephyr' ? 1.04 : 1.0;

  let finished = false;
  const handleDone = () => {
    if (finished) return;
    finished = true;
    callbacks.onEnd?.();
  };

  utterance.onstart = () => {
    callbacks.onStart?.();
  };
  utterance.onend = handleDone;
  utterance.onerror = () => {
    if (finished) return;
    finished = true;
    callbacks.onError?.();
  };

  synth.speak(utterance);
  return true;
}

export function stopEnhancedBrowserTTS(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function cleanImagePrompt(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'abstract digital art';
  const stripped = trimmed
    .replace(
      /^(?:please\s+)?(?:draw|sketch|paint|illustrate|render|create|generate|make)\s+(?:me\s+)?(?:an?\s+)?(?:image|picture|photo|artwork|illustration|wallpaper)\s+(?:of\s+)?/i,
      ''
    )
    .replace(/^(?:please\s+)?(?:draw|paint|sketch|illustrate)\s+(?:me\s+)?/i, '')
    .trim();
  return stripped.length >= 2 ? stripped : trimmed;
}

export function buildPollinationsImageUrl(
  prompt: string,
  seed: number = Date.now(),
  model: 'turbo' | 'flux' = 'turbo'
): string {
  const enhancedPrompt = cleanImagePrompt(prompt);
  const encoded = encodeURIComponent(enhancedPrompt);
  const safeSeed = Math.max(1, Math.abs(Math.floor(seed)) % 2147483647);
  if (model === 'flux') {
    return `https://image.pollinations.ai/prompt/${encoded}?model=flux&width=1024&height=1024&nologo=true&seed=${safeSeed}`;
  }
  return `https://image.pollinations.ai/prompt/${encoded}?model=turbo&width=1024&height=1024&nologo=true&private=true&seed=${safeSeed}`;
}

export function buildAirforceImageUrl(prompt: string): string {
  const enhancedPrompt = cleanImagePrompt(prompt);
  const encoded = encodeURIComponent(enhancedPrompt);
  return `https://api.airforce/imagine2?prompt=${encoded}&size=1024x1024`;
}

function isSolidErrorBannerCornerPixel(
  data: Uint8ClampedArray,
  w: number,
  h: number
): boolean {
  const samplePoints = [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
    [Math.min(12, Math.floor(w / 4)), Math.min(12, Math.floor(h / 4))],
    [Math.max(0, w - 13), Math.min(12, Math.floor(h / 4))],
  ];

  const sampled: Array<[number, number, number]> = [];
  for (const [x, y] of samplePoints) {
    const cx = Math.max(0, Math.min(w - 1, x));
    const cy = Math.max(0, Math.min(h - 1, y));
    const idx = (cy * w + cx) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];

    // Pollinations "Busy right now" / rate-limit error banner is #FAF9F6 or #FFFFFF
    const isOffWhiteOrWhite = r >= 244 && g >= 242 && b >= 238 && a >= 250;
    if (!isOffWhiteOrWhite) {
      return false;
    }
    sampled.push([r, g, b]);
  }

  // Ensure all corners share nearly identical uniform background tone (solid banner)
  const rVals = sampled.map((c) => c[0]);
  const gVals = sampled.map((c) => c[1]);
  const bVals = sampled.map((c) => c[2]);
  const spread =
    Math.max(
      Math.max(...rVals) - Math.min(...rVals),
      Math.max(...gVals) - Math.min(...gVals),
      Math.max(...bVals) - Math.min(...bVals)
    );

  return spread <= 8;
}

export function preloadImageElement(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (img.naturalWidth < 16 || img.naturalHeight < 16) {
        reject(new Error('Invalid image dimensions'));
        return;
      }

      try {
        const w = Math.min(img.naturalWidth, 160);
        const h = Math.min(img.naturalHeight, 160);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const pixels = ctx.getImageData(0, 0, w, h).data;
          if (isSolidErrorBannerCornerPixel(pixels, w, h)) {
            reject(new Error('Detected Pollinations busy error banner image'));
            return;
          }
        }
      } catch {
        // Ignore cross-origin pixel inspection errors on fallbacks without CORS headers
      }

      resolve(url);
    };
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = url;
  });
}
