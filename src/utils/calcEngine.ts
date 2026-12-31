/**
 * Safe deterministic math, percentage, unit conversion, and Rabbit Mobility
 * calculation engine (zero eval / Function). Used to supply 100% exact
 * pre-computed answers to the AI and UI.
 */

const RABBIT_SPEED_KMH = 22;
const RABBIT_WH_PER_KM = 15;
const RABBIT_BATTERY_WH = 360;
const RABBIT_RATES = {
  standard: 3.0,
  pro: 3.35,
  ultra: 3.95,
} as const;

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (Number.isInteger(n)) return n.toLocaleString('en-US');
  const abs = Math.abs(n);
  if (abs >= 1e9 || (abs > 0 && abs < 1e-6)) return n.toPrecision(8);
  const rounded = Number(n.toFixed(6));
  return rounded.toString();
}

function safeEvalExpression(raw: string): number | null {
  const cleaned = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/,/g, '')
    .replace(/\bpi\b|π/gi, `(${Math.PI})`)
    .replace(/\^/g, '^')
    .replace(/\s+/g, '');

  if (!cleaned || cleaned.length > 160) return null;
  if (!/^[0-9+\-*/().^%!a-zA-Z]+$/.test(cleaned)) return null;

  let pos = 0;

  const peek = () => cleaned[pos] || '';
  const consume = () => cleaned[pos++] || '';

  const parseFactorial = (val: number): number => {
    if (!Number.isInteger(val) || val < 0 || val > 170) return NaN;
    let res = 1;
    for (let i = 2; i <= val; i++) res *= i;
    return res;
  };

  const parseExpression = (): number => {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) return NaN;
        left /= right;
      } else left %= right;
    }
    return left;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePostfix();
  };

  const parsePostfix = (): number => {
    let val = parsePrimary();
    while (peek() === '!' || peek() === '%') {
      const ch = consume();
      if (ch === '!') val = parseFactorial(val);
      else val /= 100;
    }
    return val;
  };

  const parsePrimary = (): number => {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (consume() !== ')') return NaN;
      return val;
    }

    if (/[a-zA-Z]/.test(peek())) {
      let ident = '';
      while (/[a-zA-Z]/.test(peek())) ident += consume().toLowerCase();
      if (ident === 'e') return Math.E;
      if (peek() !== '(') return NaN;
      consume();
      const arg = parseExpression();
      if (consume() !== ')') return NaN;
      switch (ident) {
        case 'sqrt':
          return arg < 0 ? NaN : Math.sqrt(arg);
        case 'cbrt':
          return Math.cbrt(arg);
        case 'abs':
          return Math.abs(arg);
        case 'round':
          return Math.round(arg);
        case 'floor':
          return Math.floor(arg);
        case 'ceil':
          return Math.ceil(arg);
        case 'ln':
          return arg <= 0 ? NaN : Math.log(arg);
        case 'log':
          return arg <= 0 ? NaN : Math.log10(arg);
        case 'sin':
          return Math.sin(arg);
        case 'cos':
          return Math.cos(arg);
        case 'tan':
          return Math.tan(arg);
        default:
          return NaN;
      }
    }

    let numStr = '';
    while (/[0-9.]/.test(peek())) numStr += consume();
    if (!numStr) return NaN;
    const val = Number(numStr);
    return Number.isFinite(val) ? val : NaN;
  };

  const result = parseExpression();
  if (pos !== cleaned.length || !Number.isFinite(result)) return null;
  return Number(result.toPrecision(12));
}

function tryRabbitCalculation(text: string): string | null {
  const lower = text.toLowerCase();
  const isRabbitRelated =
    /\b(rabbit|scooter|e-?scooter|battery|wh|fare|ride|trip|cost|price|charge|standard|pro|ultra)\b/i.test(
      lower
    );
  if (!isRabbitRelated) return null;

  const kmMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:km|kilometer|kilometers|kilometre|kilometres)\b/);
  if (kmMatch) {
    const km = Number(kmMatch[1]);
    if (Number.isFinite(km) && km > 0 && km <= 500) {
      const mins = Math.max(1, Math.ceil(Number(((km / RABBIT_SPEED_KMH) * 60).toFixed(6))));
      const whUsed = Math.round(km * RABBIT_WH_PER_KM);
      const dropPct = Number(((whUsed / RABBIT_BATTERY_WH) * 100).toFixed(1));
      const remPct = Math.max(0, Number((100 - dropPct).toFixed(1)));
      const std = Number((mins * RABBIT_RATES.standard).toFixed(1));
      const pro = Number((mins * RABBIT_RATES.pro).toFixed(1));
      const ult = Number((mins * RABBIT_RATES.ultra).toFixed(1));
      const co2 = Number((km * 0.171).toFixed(2));
      return [
        `Rabbit Mobility Trip Calculation for ${km} km:`,
        `- Scooter Ride Time (22 km/h avg): ${mins} min`,
        `- Battery Used (15 Wh/km on 360 Wh pack): ${whUsed} Wh (${dropPct}% drop, ${remPct}% left from 100%)`,
        `- Round-Trip Safe: ${dropPct * 2 <= 88 ? 'Yes' : 'No (recharge recommended)'}`,
        `- Standard (3.00 EGP/min, 0 unlock): ${std.toFixed(1)} EGP (${(std / Math.max(0.1, km)).toFixed(2)} EGP/km)`,
        `- Pro (3.35 EGP/min, 0 unlock): ${pro.toFixed(1)} EGP (${(pro / Math.max(0.1, km)).toFixed(2)} EGP/km)`,
        `- Ultra (3.95 EGP/min, 0 unlock): ${ult.toFixed(1)} EGP (${(ult / Math.max(0.1, km)).toFixed(2)} EGP/km)`,
        `- CO2 Saved vs Petrol Car: ~${co2.toFixed(2)} kg`,
      ].join('\n');
    }
  }

  const minMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes)\b/);
  if (minMatch && /\b(fare|cost|price|ride|trip|rabbit|scooter|standard|pro|ultra|egp)\b/i.test(lower)) {
    const mins = Math.max(1, Math.ceil(Number(minMatch[1])));
    if (mins <= 1440) {
      const distKm = Number(((mins / 60) * RABBIT_SPEED_KMH).toFixed(2));
      const whUsed = Math.round(distKm * RABBIT_WH_PER_KM);
      const dropPct = Number(((whUsed / RABBIT_BATTERY_WH) * 100).toFixed(1));
      const remPct = Math.max(0, Number((100 - dropPct).toFixed(1)));
      return [
        `Rabbit Mobility Ride Calculation for ${mins} min (~${distKm} km at 22 km/h):`,
        `- Battery Used: ~${whUsed} Wh (${dropPct}% drop, ${remPct}% left from 100%)`,
        `- Standard (3.00 EGP/min, 0 unlock): ${(mins * RABBIT_RATES.standard).toFixed(1)} EGP`,
        `- Pro (3.35 EGP/min, 0 unlock): ${(mins * RABBIT_RATES.pro).toFixed(1)} EGP`,
        `- Ultra (3.95 EGP/min, 0 unlock): ${(mins * RABBIT_RATES.ultra).toFixed(1)} EGP`,
      ].join('\n');
    }
  }

  return null;
}

function tryUnitConversion(text: string): string | null {
  const m = text
    .trim()
    .match(
      /(?:convert\s+)?(-?\d+(?:,\d{3})*(?:\.\d+)?)\s*(°?c|celsius|°?f|fahrenheit|km|kilometers?|mi|miles?|m|meters?|ft|feet|foot|cm|in|inch(?:es)?|kg|kilograms?|lb|lbs|pounds?|g|grams?|oz|ounces?|l|liters?|gal|gallons?|km\/h|kph|mph|wh|kwh)\s+(?:to|in|into)\s+(°?c|celsius|°?f|fahrenheit|km|kilometers?|mi|miles?|m|meters?|ft|feet|foot|cm|in|inch(?:es)?|kg|kilograms?|lb|lbs|pounds?|g|grams?|oz|ounces?|l|liters?|gal|gallons?|km\/h|kph|mph|wh|kwh)/i
    );
  if (!m) return null;
  const val = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(val)) return null;
  const norm = (u: string) => {
    const l = u.toLowerCase();
    if (l === '°c' || l === 'c' || l === 'celsius') return 'c';
    if (l === '°f' || l === 'f' || l === 'fahrenheit') return 'f';
    if (l.startsWith('kilometer') || l === 'km') return 'km';
    if (l.startsWith('mile') || l === 'mi') return 'mi';
    if (l.startsWith('meter') || l === 'm') return 'm';
    if (l === 'ft' || l === 'feet' || l === 'foot') return 'ft';
    if (l === 'cm') return 'cm';
    if (l.startsWith('inch') || l === 'in') return 'in';
    if (l.startsWith('kilogram') || l === 'kg') return 'kg';
    if (l.startsWith('pound') || l === 'lb' || l === 'lbs') return 'lb';
    if (l.startsWith('gram') || l === 'g') return 'g';
    if (l.startsWith('ounce') || l === 'oz') return 'oz';
    if (l.startsWith('liter') || l === 'l') return 'l';
    if (l.startsWith('gallon') || l === 'gal') return 'gal';
    if (l === 'km/h' || l === 'kph') return 'km/h';
    if (l === 'mph') return 'mph';
    if (l === 'wh') return 'wh';
    if (l === 'kwh') return 'kwh';
    return l;
  };
  const from = norm(m[2]);
  const to = norm(m[3]);
  const key = `${from}->${to}`;
  const factors: Record<string, (x: number) => number> = {
    'c->f': (x) => (x * 9) / 5 + 32,
    'f->c': (x) => ((x - 32) * 5) / 9,
    'km->mi': (x) => x * 0.621371192,
    'mi->km': (x) => x * 1.609344,
    'm->ft': (x) => x * 3.280839895,
    'ft->m': (x) => x * 0.3048,
    'cm->in': (x) => x / 2.54,
    'in->cm': (x) => x * 2.54,
    'kg->lb': (x) => x * 2.2046226218,
    'lb->kg': (x) => x * 0.45359237,
    'g->oz': (x) => x / 28.349523125,
    'oz->g': (x) => x * 28.349523125,
    'l->gal': (x) => x * 0.2641720524,
    'gal->l': (x) => x * 3.785411784,
    'km/h->mph': (x) => x * 0.621371192,
    'mph->km/h': (x) => x * 1.609344,
    'wh->kwh': (x) => x / 1000,
    'kwh->wh': (x) => x * 1000,
  };
  const fn = factors[key];
  if (!fn) return null;
  const out = fn(val);
  return `${formatNum(val)} ${m[2]} = ${formatNum(out)} ${m[3]}`;
}

export function computeVerifiedCalculations(prompt: string): string | null {
  const clean = prompt.trim();
  if (!clean) return null;

  const rabbit = tryRabbitCalculation(clean);
  if (rabbit) return rabbit;

  const conv = tryUnitConversion(clean);
  if (conv) return conv;

  // Percentage phrasing: "X% of Y", "Y + X%", "Y - X%"
  const pctOf = clean.match(/(-?\d+(?:,\d{3})*(?:\.\d+)?)\s*%\s*of\s*(-?\d+(?:,\d{3})*(?:\.\d+)?)/i);
  if (pctOf) {
    const p = Number(pctOf[1].replace(/,/g, ''));
    const y = Number(pctOf[2].replace(/,/g, ''));
    if (Number.isFinite(p) && Number.isFinite(y)) {
      return `${pctOf[1]}% of ${pctOf[2]} = ${formatNum((p / 100) * y)}`;
    }
  }

  const pctPlusMinus = clean.match(
    /(-?\d+(?:,\d{3})*(?:\.\d+)?)\s*([+\-−])\s*(\d+(?:\.\d+)?)\s*%/
  );
  if (pctPlusMinus) {
    const base = Number(pctPlusMinus[1].replace(/,/g, ''));
    const op = pctPlusMinus[2];
    const pct = Number(pctPlusMinus[3]);
    if (Number.isFinite(base) && Number.isFinite(pct)) {
      const delta = base * (pct / 100);
      const res = op === '+' ? base + delta : base - delta;
      return `${pctPlusMinus[1]} ${op} ${pct}% = ${formatNum(res)} (change: ${op === '+' ? '+' : '-'}${formatNum(delta)})`;
    }
  }

  const pctWhat = clean.match(
    /(-?\d+(?:,\d{3})*(?:\.\d+)?)\s+(?:is\s+)?what\s+(?:%|percent)\s+of\s+(-?\d+(?:,\d{3})*(?:\.\d+)?)/i
  );
  if (pctWhat) {
    const part = Number(pctWhat[1].replace(/,/g, ''));
    const whole = Number(pctWhat[2].replace(/,/g, ''));
    if (Number.isFinite(part) && Number.isFinite(whole) && whole !== 0) {
      return `${pctWhat[1]} is ${formatNum((part / whole) * 100)}% of ${pctWhat[2]}`;
    }
  }

  // Natural math expression extraction
  const stripped = clean
    .replace(/^(?:what(?:'s|\s+is)|calculate|compute|solve|eval|evaluate)\s+/i, '')
    .replace(/\bplus\b/gi, '+')
    .replace(/\bminus\b/gi, '-')
    .replace(/\b(?:times|multiplied\s+by)\b/gi, '*')
    .replace(/\bdivided\s+by\b/gi, '/')
    .replace(/\bsquared\b/gi, '^2')
    .replace(/\bcubed\b/gi, '^3')
    .replace(/[=?]+$/g, '')
    .trim();

  if (/[+\-*/^×÷−!()]|\bsqrt|\bcbrt|\blog|\bln|\bsin|\bcos|\btan/i.test(stripped) && /\d/.test(stripped)) {
    const val = safeEvalExpression(stripped);
    if (val !== null) {
      return `${stripped} = ${formatNum(val)}`;
    }
  }

  return null;
}
