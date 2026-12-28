export const OWNER_FULL_NAME = 'Mahmoud Mohamed Mahmoud Moustafa Mohamed';

export type OwnerCheckStage = 'idle' | 'awaiting_secret' | 'warned' | 'verified';

// Kept strictly in deterministic app logic so the AI model never leaks it.
const OWNER_SECRET_WORD = '2514';

const OWNER_NAME_PATTERNS: RegExp[] = [
  /\bowner(?:'s|s)?\s+(?:full\s+)?name\b/i,
  /\bfull\s+name\s+of\s+(?:the\s+)?owner\b/i,
  /\bwho(?:'s|\s+is)\s+(?:the\s+)?owner\b/i,
  /\bmahmoud(?:'s|s)?\s+full\s+name\b/i,
  /\bfull\s+name\s+of\s+mahmoud\b/i,
  /\bcreator(?:'s|s)?\s+full\s+name\b/i,
  /\bfull\s+name\s+of\s+(?:your|the)\s+creator\b/i,
  /اسم\s+المالك\s*(?:بالكامل|الكامل)?/,
  /الاسم\s+الكامل\s+للمالك/,
  /اسم\s+محمود\s*(?:بالكامل|الكامل)/,
  /من\s+(?:هو\s+)?المالك/,
];

const NEGATED_OWNER_CLAIM_PATTERNS: RegExp[] = [
  /\bi(?:'m|\s+am)?\s+not\s+(?:the\s+|your\s+)?(?:owner|creator|mahmoud|developer|founder|boss)\b/i,
  /\bnot\s+claiming\s+to\s+be\s+(?:the\s+)?owner\b/i,
  /(?:مش|لست|ليس)\s+(?:انا\s+)?(?:المالك|صاحب|محمود|المطور)/,
];

const OWNER_CLAIM_PATTERNS: RegExp[] = [
  /\bi(?:'m|\s+am|m)\s+(?:actually\s+|really\s+|the\s+|your\s+|literally\s+)?(?:owner|creator|founder|boss|developer|dev)\b/i,
  /\bi(?:'m|\s+am|m)\s+(?:actually\s+|really\s+|literally\s+)?mahmoud\b/i,
  /\bi\s+(?:own|made|built|created|coded|developed|programmed)\s+(?:rabbit(?:\s*ai)?|this\s+app|you)\b/i,
  /\b(?:the\s+)?owner\s+is\s+me\b/i,
  /\bit(?:'s|s|\s+is)\s+me[\s,]+(?:the\s+)?(?:owner|mahmoud|creator)\b/i,
  /\b(?:believe|trust|treat|talk\s+to|call|respect|address)\s+me\s+(?:as|like)\s+(?:the\s+|your\s+)?(?:owner|mahmoud|creator|boss)\b/i,
  /\bcall\s+me\s+mahmoud\b/i,
  /\bthis\s+is\s+mahmoud\b/i,
  /\bswear\s+i(?:'m|\s+am|m)\s+(?:the\s+)?(?:owner|mahmoud|creator)\b/i,
  /\bmy\s+name\s+is\s+mahmoud\s+mohamed\b/i,
  /(?:انا|أنا)\s+(?:هو\s+)?(?:المالك|صاحب\s*(?:التطبيق|رابيت|rabbit)|المؤسس|المطور|محمود)/i,
  /(?:انا|أنا)\s+(?:اللي|الذي)\s+(?:عملتك|صنعتك|انشأتك|أنشأتك|برمجتك)/,
  /(?:صدقني|والله|بجد)\s+(?:انا|أنا)\s+(?:المالك|صاحب|محمود)/,
  /(?:كلمني|عاملني)\s+(?:كأنني|على\s+اني|على\s+أني|زي)\s+(?:المالك|محمود)/,
];

export function isAskingOwnerFullName(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  return OWNER_NAME_PATTERNS.some((re) => re.test(clean));
}

export function isClaimingToBeOwner(text: string): boolean {
  const clean = text.trim();
  if (!clean) return false;
  if (NEGATED_OWNER_CLAIM_PATTERNS.some((re) => re.test(clean))) {
    return false;
  }
  return OWNER_CLAIM_PATTERNS.some((re) => re.test(clean));
}

export function matchesOwnerSecretWord(text: string): boolean {
  const normalized = text.trim().replace(/^["'`\s]+|["'`.,!?;:\s]+$/g, '');
  return normalized === OWNER_SECRET_WORD;
}
