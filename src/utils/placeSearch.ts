export type PlaceCategory =
  | 'education'
  | 'food'
  | 'medical'
  | 'shopping'
  | 'hotel'
  | 'beach'
  | 'park'
  | 'transit'
  | 'airport'
  | 'general';

export interface PlaceSuggestion {
  id: string;
  name: string;
  subtitle: string;
  typeLabel?: string;
  category: PlaceCategory;
  lat: number;
  lng: number;
  source: 'arcgis' | 'photon' | 'nominatim';
}

export interface ParsedCoordinateInput {
  lat: number;
  lng: number;
  label: string;
}

const ABBREVIATION_RULES: Array<{ pattern: RegExp; replacement: string }> = [
  { pattern: /\bals\b/gi, replacement: 'Alexandria Language School' },
  { pattern: /\begc\b/gi, replacement: 'El Nasr Girls College' },
  { pattern: /\bseof\b|\bseouf\b|\bsiyouf\b/gi, replacement: 'Seyouf' },
  { pattern: /\bloran\b/gi, replacement: 'Louran' },
  { pattern: /\bsmoha\b|\bsamoha\b/gi, replacement: 'Smouha' },
  { pattern: /\broshdy\b|\broushdi\b/gi, replacement: 'Roushdy' },
  { pattern: /\bglim\b/gi, replacement: 'Gleem' },
  { pattern: /\bstanly\b/gi, replacement: 'Stanley' },
  { pattern: /\bsidi\s?gaber\b/gi, replacement: 'Sidi Gaber' },
  { pattern: /\bsidi\s?bishr\b/gi, replacement: 'Sidi Bishr' },
  { pattern: /\bsan\s?stefano\b/gi, replacement: 'San Stefano' },
  { pattern: /\bmahatet\s+el\s?raml\b|\braml\s+station\b/gi, replacement: 'Mahatet El Raml' },
  { pattern: /\bmanshia\b/gi, replacement: 'El Mansheya' },
  { pattern: /\bagamy\b/gi, replacement: 'El Agami' },
  { pattern: /\bmontaza\b|\bmontazah\b/gi, replacement: 'El Montaza' },
  { pattern: /\baast\b/gi, replacement: 'Arab Academy for Science and Technology' },
  { pattern: /\bauc\b/gi, replacement: 'American University in Cairo' },
  { pattern: /\bguc\b/gi, replacement: 'German University in Cairo' },
  { pattern: /\bbue\b/gi, replacement: 'British University in Egypt' },
  { pattern: /\bcfc\b/gi, replacement: 'Cairo Festival City' },
  { pattern: /\bmoe\b/gi, replacement: 'Mall of Egypt' },
  { pattern: /\bmoa\b/gi, replacement: 'Mall of Arabia' },
  { pattern: /\bhbe\b/gi, replacement: 'Borg El Arab Airport' },
  { pattern: /\bcai\b/gi, replacement: 'Cairo International Airport' },
];

export function expandEgyptianAbbreviations(rawQuery: string): string {
  let expanded = rawQuery.trim();
  for (const rule of ABBREVIATION_RULES) {
    expanded = expanded.replace(rule.pattern, rule.replacement);
  }
  return expanded.replace(/\s{2,}/g, ' ').trim();
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Supports pasting raw "lat, lng" / "lat lng" or Google Maps URLs
 * (@lat,lng, !3dlat!4dlng, ?q=lat,lng, &query=lat,lng, ll=lat,lng, center=lat,lng).
 */
export function parseCoordinatesOrMapsUrl(input: string): ParsedCoordinateInput | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Raw coordinates: "31.2156, 29.9553" or "31.2156 29.9553"
  const rawMatch = trimmed.match(/^\s*(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (rawMatch) {
    const lat = Number(rawMatch[1]);
    const lng = Number(rawMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { lat, lng, label: `${lat.toFixed(5)}, ${lng.toFixed(5)}` };
    }
  }

  // Google Maps !3dLAT!4dLNG exact pin coordinates
  const bangMatch = trimmed.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (bangMatch) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { lat, lng, label: `${lat.toFixed(5)}, ${lng.toFixed(5)}` };
    }
  }

  // Google Maps URL query params or @lat,lng path
  if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|maps\.google\./i.test(trimmed)) {
    const atMatch = trimmed.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
    if (atMatch) {
      const lat = Number(atMatch[1]);
      const lng = Number(atMatch[2]);
      if (isValidLatLng(lat, lng)) {
        return { lat, lng, label: `${lat.toFixed(5)}, ${lng.toFixed(5)}` };
      }
    }

    const paramMatch = trimmed.match(/[?&](?:q|query|ll|center)=(-?\d{1,3}\.\d+)(?:%2C|,)(-?\d{1,3}\.\d+)/i);
    if (paramMatch) {
      const lat = Number(paramMatch[1]);
      const lng = Number(paramMatch[2]);
      if (isValidLatLng(lat, lng)) {
        return { lat, lng, label: `${lat.toFixed(5)}, ${lng.toFixed(5)}` };
      }
    }
  }

  return null;
}

export function detectPlaceCategory(
  name: string,
  subtitle = '',
  typeLabel = ''
): PlaceCategory {
  const text = `${typeLabel} ${name} ${subtitle}`.toLowerCase();

  if (
    /\b(airport|aerodrome|helipad|international airport|borg el arab airport|terminal)\b/.test(
      text
    )
  ) {
    return 'airport';
  }
  if (
    /\b(school|college|university|academy|faculty|institute|kindergarten|nursery|campus|lycee|مدرسة|كلية|جامعة|أكاديمية)\b/.test(
      text
    )
  ) {
    return 'education';
  }
  if (
    /\b(hospital|clinic|pharmacy|medical|health|doctor|dentist|lab|laboratory|radiology|مركز طبي|مستشفى|صيدلية|عيادة)\b/.test(
      text
    )
  ) {
    return 'medical';
  }
  if (
    /\b(restaurant|cafe|coffee|café|bakery|pastry|pizza|burger|shawarma|fast food|fast_food|food|diner|bistro|pub|bar|grill|sushi|dessert|gelato|kfc|mcdonald|starbucks|costa|cilantro|مطعم|كافيه|مقهى|مخبز)\b/.test(
      text
    )
  ) {
    return 'food';
  }
  if (
    /\b(hotel|resort|motel|hostel|inn|chalet|lodge|four seasons|hilton|marriott|radisson|فندق|منتجع)\b/.test(
      text
    )
  ) {
    return 'hotel';
  }
  if (
    /\b(beach|corniche|shore|marina|sea|bay|bayview|cove|port|harbor|harbour|شاطئ|كورنيش|بحر)\b/.test(
      text
    )
  ) {
    return 'beach';
  }
  if (
    /\b(park|garden|club|sporting|stadium|gym|playground|zoo|plaza park|نادي|حديقة|منتزه)\b/.test(
      text
    )
  ) {
    return 'park';
  }
  if (
    /\b(station|tram|metro|train|bus|subway|rail|railway|stop|محطة|ترام|مترو|قطار)\b/.test(
      text
    )
  ) {
    return 'transit';
  }
  if (
    /\b(mall|supermarket|hypermarket|market|shop|store|boutique|carrefour|city centre|city center|green plaza|san stefano mall|kiosk|outlet|مول|سوبر ماركت|متجر|سوق)\b/.test(
      text
    )
  ) {
    return 'shopping';
  }

  return 'general';
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// In-memory LRU-like search cache for instant 0ms repeat lookups
const searchCache = new Map<string, PlaceSuggestion[]>();
const MAX_CACHE_ENTRIES = 80;

function setCachedResults(key: string, results: PlaceSuggestion[]) {
  if (searchCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey !== undefined) searchCache.delete(oldestKey);
  }
  searchCache.set(key, results);
}

interface ArcGisCandidate {
  address?: string;
  location?: { x?: number; y?: number };
  score?: number;
  attributes?: {
    Match_addr?: string;
    Addr_type?: string;
    Type?: string;
    City?: string;
    Subregion?: string;
    PlaceName?: string;
  };
}

function parseArcGisResponse(data: { candidates?: ArcGisCandidate[] }): PlaceSuggestion[] {
  const list: PlaceSuggestion[] = [];
  for (const c of data.candidates ?? []) {
    const lat = c.location?.y;
    const lng = c.location?.x;
    if (typeof lat !== 'number' || typeof lng !== 'number' || !isValidLatLng(lat, lng)) {
      continue;
    }
    const attrs = c.attributes ?? {};
    const name =
      (attrs.PlaceName || '').trim() ||
      (c.address || '').split(',')[0]?.trim() ||
      `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const rawAddr = (attrs.Match_addr || c.address || '').trim();
    const parts = rawAddr
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && s.toLowerCase() !== name.toLowerCase());
    const subtitle =
      parts.slice(0, 3).join(', ') ||
      [attrs.City, attrs.Subregion].filter(Boolean).join(', ') ||
      rawAddr;
    const typeLabel = (attrs.Type || attrs.Addr_type || '').replace(/_/g, ' ').trim() || undefined;
    list.push({
      id: `arcgis_${lat.toFixed(5)}_${lng.toFixed(5)}`,
      name,
      subtitle,
      typeLabel,
      category: detectPlaceCategory(name, subtitle, typeLabel),
      lat,
      lng,
      source: 'arcgis',
    });
  }
  return list;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, string | number | undefined>;
}

function parsePhotonResponse(data: { features?: PhotonFeature[] }): PlaceSuggestion[] {
  const list: PlaceSuggestion[] = [];
  for (const f of data.features ?? []) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lng, lat] = coords;
    if (!isValidLatLng(lat, lng)) continue;
    const p = f.properties ?? {};
    const name =
      String(p.name || p.street || p.city || p.state || p.country || '').trim() ||
      `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const parts = [
      p.street && p.street !== name ? String(p.street) : '',
      p.district ? String(p.district) : '',
      p.city && p.city !== name ? String(p.city) : '',
      p.state && p.state !== p.city ? String(p.state) : '',
      p.country ? String(p.country) : '',
    ].filter(Boolean);
    const subtitle = parts.slice(0, 3).join(', ') || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const rawType = typeof p.osm_value === 'string' ? p.osm_value : '';
    const typeLabel = rawType ? rawType.replace(/_/g, ' ') : undefined;
    list.push({
      id: `photon_${p.osm_id ?? `${lat.toFixed(5)}_${lng.toFixed(5)}`}`,
      name,
      subtitle,
      typeLabel,
      category: detectPlaceCategory(name, subtitle, typeLabel),
      lat,
      lng,
      source: 'photon',
    });
  }
  return list;
}

interface NominatimItem {
  place_id?: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  type?: string;
  class?: string;
}

function parseNominatimResponse(items: NominatimItem[]): PlaceSuggestion[] {
  const list: PlaceSuggestion[] = [];
  for (const item of items) {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!isValidLatLng(lat, lng)) continue;
    const split = item.display_name.split(',').map((s) => s.trim());
    const name = item.name?.trim() || split[0] || item.display_name;
    const subtitle = split.slice(1, 4).join(', ') || item.display_name;
    const typeLabel = (item.type || item.class || '').replace(/_/g, ' ').trim() || undefined;
    list.push({
      id: `nom_${item.place_id ?? `${lat.toFixed(5)}_${lng.toFixed(5)}`}`,
      name,
      subtitle,
      typeLabel,
      category: detectPlaceCategory(name, subtitle, `${item.class ?? ''} ${typeLabel ?? ''}`),
      lat,
      lng,
      source: 'nominatim',
    });
  }
  return list;
}

function computeSuggestionScore(
  item: PlaceSuggestion,
  expandedQueryLower: string,
  rawQueryLower: string,
  centerLat: number,
  centerLng: number
): number {
  const nameLower = item.name.toLowerCase();
  const fullLower = `${item.name} ${item.subtitle}`.toLowerCase();

  let score = 0;
  // Exact & prefix name match priority
  if (nameLower === expandedQueryLower || nameLower === rawQueryLower) {
    score += 120;
  } else if (
    nameLower.startsWith(expandedQueryLower) ||
    nameLower.startsWith(rawQueryLower)
  ) {
    score += 85;
  } else if (
    nameLower.includes(expandedQueryLower) ||
    nameLower.includes(rawQueryLower)
  ) {
    score += 55;
  } else if (
    fullLower.includes(expandedQueryLower) ||
    fullLower.includes(rawQueryLower)
  ) {
    score += 28;
  }

  // Token overlap bonus for multi-word queries (e.g., "Alexandria Language School")
  const tokens = expandedQueryLower.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length > 1) {
    const matched = tokens.filter((t) => fullLower.includes(t)).length;
    score += (matched / tokens.length) * 40;
  }

  // Specific POI category slight tie-breaker over generic address
  if (item.category !== 'general') score += 6;

  // Proximity bonus based on distance to current map view center
  const distKm = haversineDistanceMeters(centerLat, centerLng, item.lat, item.lng) / 1000;
  if (distKm <= 3) score += 45;
  else if (distKm <= 10) score += 34;
  else if (distKm <= 25) score += 22;
  else if (distKm <= 60) score += 10;
  else score -= Math.min(25, distKm / 25);

  // Subtle source reliability boost
  if (item.source === 'arcgis') score += 4;
  else if (item.source === 'photon') score += 2;

  return score;
}

/**
 * Instant 3-provider parallel geocoding (ArcGIS + Photon + Nominatim),
 * Egyptian/Alexandria abbreviation expansion, 120m deduplication,
 * smart view-center re-ranking, and in-memory caching.
 */
export async function searchPlacesInstant(
  rawQuery: string,
  centerLat: number,
  centerLng: number,
  signal: AbortSignal
): Promise<PlaceSuggestion[]> {
  const trimmed = rawQuery.trim();
  if (trimmed.length < 2) return [];

  const expandedQuery = expandEgyptianAbbreviations(trimmed);
  const cacheKey = `${expandedQuery.toLowerCase()}|${centerLat.toFixed(2)}|${centerLng.toFixed(2)}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  const arcgisUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&singleLine=${encodeURIComponent(expandedQuery)}&countryCode=EGY&location=${encodeURIComponent(`${centerLng},${centerLat}`)}&maxLocations=8&outFields=Match_addr,Addr_type,Type,City,Subregion,PlaceName`;
  const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(expandedQuery)}&lat=${encodeURIComponent(centerLat)}&lon=${encodeURIComponent(centerLng)}&limit=6`;
  const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(expandedQuery)}&countrycodes=eg&limit=6&addressdetails=1`;

  const [arcgisRes, photonRes, nomRes] = await Promise.allSettled([
    fetch(arcgisUrl, { signal }).then((r) => (r.ok ? r.json() : { candidates: [] })),
    fetch(photonUrl, { signal }).then((r) => (r.ok ? r.json() : { features: [] })),
    fetch(nomUrl, { signal }).then((r) => (r.ok ? r.json() : [])),
  ]);

  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const combined: PlaceSuggestion[] = [
    ...(arcgisRes.status === 'fulfilled'
      ? parseArcGisResponse(arcgisRes.value as { candidates?: ArcGisCandidate[] })
      : []),
    ...(photonRes.status === 'fulfilled'
      ? parsePhotonResponse(photonRes.value as { features?: PhotonFeature[] })
      : []),
    ...(nomRes.status === 'fulfilled' && Array.isArray(nomRes.value)
      ? parseNominatimResponse(nomRes.value as NominatimItem[])
      : []),
  ];

  // Deduplicate within 120 meters, preferring entries with richer category/subtitle
  const deduped: PlaceSuggestion[] = [];
  for (const item of combined) {
    const existingIdx = deduped.findIndex(
      (d) => haversineDistanceMeters(d.lat, d.lng, item.lat, item.lng) <= 120
    );
    if (existingIdx === -1) {
      deduped.push(item);
    } else {
      const existing = deduped[existingIdx];
      const existingRichness =
        (existing.category !== 'general' ? 3 : 0) +
        (existing.subtitle.length > item.subtitle.length ? 1 : 0) +
        (existing.source === 'arcgis' ? 1 : 0);
      const itemRichness =
        (item.category !== 'general' ? 3 : 0) +
        (item.subtitle.length > existing.subtitle.length ? 1 : 0) +
        (item.source === 'arcgis' ? 1 : 0);
      if (itemRichness > existingRichness) {
        deduped[existingIdx] = item;
      }
    }
  }

  const expandedLower = expandedQuery.toLowerCase();
  const rawLower = trimmed.toLowerCase();

  deduped.sort((a, b) => {
    const sa = computeSuggestionScore(a, expandedLower, rawLower, centerLat, centerLng);
    const sb = computeSuggestionScore(b, expandedLower, rawLower, centerLat, centerLng);
    return sb - sa;
  });

  const finalResults = deduped.slice(0, 10);
  if (finalResults.length > 0) {
    setCachedResults(cacheKey, finalResults);
  }
  return finalResults;
}

export function getCachedPlaceSearch(
  rawQuery: string,
  centerLat: number,
  centerLng: number
): PlaceSuggestion[] | null {
  const expanded = expandEgyptianAbbreviations(rawQuery.trim());
  const cacheKey = `${expanded.toLowerCase()}|${centerLat.toFixed(2)}|${centerLng.toFixed(2)}`;
  return searchCache.get(cacheKey) ?? null;
}
