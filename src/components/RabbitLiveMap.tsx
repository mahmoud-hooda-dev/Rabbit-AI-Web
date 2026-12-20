import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  type GeoJSONSource,
  type LngLatLike,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RotateCw,
  Route as RouteIcon,
  Search,
  Send,
  WifiOff,
  X,
} from 'lucide-react';
import { RABBIT_MOBILITY_TIERS } from '../models';
import type { MapModeId, RabbitTierId } from '../types';

interface RabbitLiveMapProps {
  isOnline: boolean;
  isDark: boolean;
  languageCode: string;
  onSendTripToAI: (prompt: string) => void;
  onBackToChat: () => void;
}

interface Coordinates {
  lat: number;
  lng: number;
  accuracy?: number;
}

interface PlaceSuggestion {
  id: string;
  name: string;
  subtitle: string;
  typeLabel?: string;
  lat: number;
  lng: number;
  source: 'photon' | 'nominatim';
}

interface RouteData {
  distanceMeters: number;
  durationSeconds: number;
  coordinates: Array<[number, number]>;
  isFallbackStraightLine?: boolean;
}

const DEFAULT_FALLBACK_CENTER: [number, number] = [31.2357, 30.0444]; // Cairo [lng, lat]

const MAP_MODES: Array<{ id: MapModeId; label: string }> = [
  { id: 'roadmap', label: 'Normal' },
  { id: 'satellite', label: 'Satellite' },
  { id: 'terrain', label: 'Terrain' },
  { id: 'hybrid', label: 'Hybrid' },
];

const BASE_LAYER_IDS = {
  normalLight: 'layer-normal-light',
  normalDark: 'layer-normal-dark',
  satellite: 'layer-satellite',
  terrain: 'layer-terrain',
  terrainHillshade: 'layer-terrain-hillshade',
  hybridLabels: 'layer-hybrid-labels',
} as const;

function buildPersistentMapStyle(isDark: boolean, initialMode: MapModeId): StyleSpecification {
  const showNormalLight = initialMode === 'roadmap' && !isDark;
  const showNormalDark = initialMode === 'roadmap' && isDark;
  const showSatellite = initialMode === 'satellite' || initialMode === 'hybrid';
  const showTerrain = initialMode === 'terrain';
  const showHybridLabels = initialMode === 'hybrid';

  return {
    version: 8,
    name: 'Rabbit Mobility Multi-Mode Map',
    sources: {
      'carto-voyager': {
        type: 'raster',
        tiles: [
          'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
          'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
          'https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© OpenStreetMap © CARTO',
      },
      'carto-dark': {
        type: 'raster',
        tiles: [
          'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
          'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
          'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© OpenStreetMap © CARTO',
      },
      'esri-satellite': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© Esri, Maxar, Earthstar Geographics',
      },
      'opentopomap': {
        type: 'raster',
        tiles: [
          'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
          'https://b.tile.opentopomap.org/{z}/{x}/{y}.png',
          'https://c.tile.opentopomap.org/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 17,
        attribution: '© OpenStreetMap © OpenTopoMap (CC-BY-SA)',
      },
      'carto-labels': {
        type: 'raster',
        tiles: [
          'https://a.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}.png',
          'https://b.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}.png',
          'https://c.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© CARTO',
      },
      'terrain-dem': {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        tileSize: 256,
        encoding: 'terrarium',
        maxzoom: 15,
      },
      'gps-accuracy-source': {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [],
        },
      },
      'route-source': {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [],
        },
      },
    },
    layers: [
      {
        id: 'background-base',
        type: 'background',
        paint: {
          'background-color': isDark ? '#0a0a0c' : '#e8ecf0',
        },
      },
      {
        id: BASE_LAYER_IDS.normalLight,
        type: 'raster',
        source: 'carto-voyager',
        layout: { visibility: showNormalLight ? 'visible' : 'none' },
      },
      {
        id: BASE_LAYER_IDS.normalDark,
        type: 'raster',
        source: 'carto-dark',
        layout: { visibility: showNormalDark ? 'visible' : 'none' },
      },
      {
        id: BASE_LAYER_IDS.satellite,
        type: 'raster',
        source: 'esri-satellite',
        layout: { visibility: showSatellite ? 'visible' : 'none' },
      },
      {
        id: BASE_LAYER_IDS.terrain,
        type: 'raster',
        source: 'opentopomap',
        layout: { visibility: showTerrain ? 'visible' : 'none' },
      },
      {
        id: BASE_LAYER_IDS.terrainHillshade,
        type: 'hillshade',
        source: 'terrain-dem',
        layout: { visibility: showTerrain ? 'visible' : 'none' },
        paint: {
          'hillshade-exaggeration': 0.45,
          'hillshade-shadow-color': 'rgba(15, 23, 42, 0.55)',
          'hillshade-highlight-color': 'rgba(255, 255, 255, 0.45)',
        },
      },
      {
        id: BASE_LAYER_IDS.hybridLabels,
        type: 'raster',
        source: 'carto-labels',
        layout: { visibility: showHybridLabels ? 'visible' : 'none' },
      },
      {
        id: 'gps-accuracy-fill',
        type: 'fill',
        source: 'gps-accuracy-source',
        paint: {
          'fill-color': '#0ea5e9',
          'fill-opacity': 0.14,
        },
      },
      {
        id: 'gps-accuracy-outline',
        type: 'line',
        source: 'gps-accuracy-source',
        paint: {
          'line-color': '#38bdf8',
          'line-width': 1.5,
          'line-opacity': 0.55,
        },
      },
      {
        id: 'route-line-casing',
        type: 'line',
        source: 'route-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#0f172a',
          'line-width': 8,
          'line-opacity': 0.35,
        },
      },
      {
        id: 'route-line-glow',
        type: 'line',
        source: 'route-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': '#14b8a6',
          'line-width': 5,
          'line-opacity': 0.95,
        },
      },
    ],
  };
}

function createCirclePolygon(
  lng: number,
  lat: number,
  radiusMeters: number,
  points = 48
): {
  type: 'Feature';
  properties: Record<string, never>;
  geometry: {
    type: 'Polygon';
    coordinates: Array<Array<[number, number]>>;
  };
} {
  const clampedRadius = Math.max(15, Math.min(radiusMeters, 5000));
  const coords: Array<[number, number]> = [];
  const distanceX = clampedRadius / (111320 * Math.cos((lat * Math.PI) / 180));
  const distanceY = clampedRadius / 110540;

  for (let i = 0; i <= points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    const x = distanceX * Math.cos(theta);
    const y = distanceY * Math.sin(theta);
    coords.push([lng + x, lat + y]);
  }

  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [coords],
    },
  };
}

function haversineDistanceMeters(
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

function formatDurationMinutes(seconds: number): string {
  const totalMins = Math.max(1, Math.round(seconds / 60));
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

function formatDistanceKm(meters: number): string {
  if (meters < 1000) return `${(meters / 1000).toFixed(2)} km`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function calculateCostEgp(durationSeconds: number, ratePerMin: number): number {
  const exactMinutes = Math.max(1, durationSeconds / 60);
  return Number((exactMinutes * ratePerMin).toFixed(2));
}

function formatPhotonSuggestion(feature: {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, string | number | undefined>;
}): PlaceSuggestion | null {
  const coords = feature.geometry?.coordinates;
  if (!coords || coords.length < 2) return null;
  const [lng, lat] = coords;
  const p = feature.properties ?? {};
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

  return {
    id: `photon_${p.osm_id ?? `${lat}_${lng}`}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    subtitle: parts.slice(0, 3).join(', ') || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    typeLabel: typeof p.osm_value === 'string' ? p.osm_value.replace(/_/g, ' ') : undefined,
    lat,
    lng,
    source: 'photon',
  };
}

interface NominatimItem {
  place_id?: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  type?: string;
  address?: {
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    state?: string;
    country?: string;
  };
}

function formatNominatimSuggestion(item: NominatimItem): PlaceSuggestion {
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  const split = item.display_name.split(',').map((s) => s.trim());
  const name = item.name?.trim() || split[0] || item.display_name;
  const subtitle = split.slice(1, 4).join(', ') || item.display_name;
  return {
    id: `nom_${item.place_id ?? `${lat}_${lng}`}`,
    name,
    subtitle,
    typeLabel: item.type?.replace(/_/g, ' '),
    lat,
    lng,
    source: 'nominatim',
  };
}

async function searchPlacesWithFallback(
  query: string,
  biasLat: number,
  biasLng: number,
  signal: AbortSignal
): Promise<PlaceSuggestion[]> {
  // Primary: Photon geocoding API biased near the user's real GPS location
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6&lat=${encodeURIComponent(biasLat)}&lon=${encodeURIComponent(biasLng)}`;
    const res = await fetch(photonUrl, { signal });
    if (res.ok) {
      const data = (await res.json()) as {
        features?: Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: Record<string, string | number | undefined>;
        }>;
      };
      const items = (data.features ?? [])
        .map(formatPhotonSuggestion)
        .filter((x): x is PlaceSuggestion => x !== null);
      if (items.length > 0) {
        return items;
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
  }

  // Fallback: OpenStreetMap Nominatim (Egypt-focused)
  const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&countrycodes=eg&limit=6&addressdetails=1`;
  const nomRes = await fetch(nomUrl, { signal });
  if (!nomRes.ok) return [];
  const nomData = (await nomRes.json()) as NominatimItem[];
  return nomData.map(formatNominatimSuggestion);
}

async function reverseGeocodeFree(
  lat: number,
  lng: number,
  languageCode: string
): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&accept-language=${encodeURIComponent(languageCode)}`
    );
    if (!res.ok) return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const data = (await res.json()) as { name?: string; display_name?: string };
    if (data.name) return data.name;
    if (data.display_name) {
      return data.display_name.split(',').slice(0, 3).join(',').trim();
    }
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

async function fetchOsrmRoute(
  origin: Coordinates,
  destination: Coordinates,
  signal: AbortSignal
): Promise<RouteData> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal });
    if (res.ok) {
      const data = (await res.json()) as {
        code?: string;
        routes?: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates?: Array<[number, number]> };
        }>;
      };
      const primary = data.routes?.[0];
      if (primary && primary.geometry?.coordinates?.length) {
        return {
          distanceMeters: primary.distance,
          durationSeconds: primary.duration,
          coordinates: primary.geometry.coordinates,
        };
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
  }

  // Clean fallback estimate if OSRM is unreachable
  const straightMeters = haversineDistanceMeters(
    origin.lat,
    origin.lng,
    destination.lat,
    destination.lng
  );
  const roadMeters = straightMeters * 1.28;
  const estSeconds = (roadMeters / 1000 / 32) * 3600; // ~32 km/h urban avg
  return {
    distanceMeters: roadMeters,
    durationSeconds: estSeconds,
    coordinates: [
      [origin.lng, origin.lat],
      [destination.lng, destination.lat],
    ],
    isFallbackStraightLine: true,
  };
}

function createUserLocationMarkerElement(): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'rabbit-gps-marker';
  wrapper.setAttribute('aria-label', 'Your live GPS location');
  wrapper.innerHTML = `
    <span class="rabbit-gps-pulse"></span>
    <span class="rabbit-gps-core"></span>
  `;
  return wrapper;
}

function createDestinationPinElement(): HTMLElement {
  const el = document.createElement('div');
  el.className = 'rabbit-dest-pin';
  el.setAttribute('aria-label', 'Selected destination');
  el.innerHTML = `
    <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.268 21.732 0 14 0z" fill="#a855f7"/>
      <path d="M14 1.5C7.096 1.5 1.5 7.096 1.5 14c0 9.15 11.17 19.35 12.5 20.52C15.33 33.35 26.5 23.15 26.5 14 26.5 7.096 20.904 1.5 14 1.5z" stroke="rgba(255,255,255,0.65)" stroke-width="1.5"/>
      <circle cx="14" cy="14" r="5" fill="#ffffff"/>
    </svg>
  `;
  return el;
}

/* -------------------------------------------------------------------------- */
/* Offline Mode Trip Calculator                                                */
/* -------------------------------------------------------------------------- */

const OfflineTripCalculator: React.FC<{ onBackToChat: () => void }> = ({
  onBackToChat,
}) => {
  const [selectedTier, setSelectedTier] = useState<RabbitTierId>('standard');
  const [minutes, setMinutes] = useState(15);

  const tierObj =
    RABBIT_MOBILITY_TIERS.find((t) => t.id === selectedTier) ??
    RABBIT_MOBILITY_TIERS[0];
  const estimatedCost = Number((Math.max(1, minutes) * tierObj.ratePerMin).toFixed(2));

  return (
    <div className="w-full h-full flex items-center justify-center px-4 pt-16 pb-8 overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl liquid-glass-strong p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-black/[0.06] dark:bg-white/[0.09] flex items-center justify-center text-neutral-900 dark:text-white shrink-0">
              <WifiOff className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-neutral-950 dark:text-white">
                Offline Mode — Trip Estimator
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Live maps reconnect automatically when you&apos;re back online.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBackToChat}
            aria-label="Back to chat"
            className="spring-tap min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center bg-black/[0.05] dark:bg-white/[0.08]"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
            Select Rabbit Mobility Tier
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {RABBIT_MOBILITY_TIERS.map((tier) => {
              const active = tier.id === selectedTier;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSelectedTier(tier.id)}
                  className={`spring-tap p-2 rounded-xl text-left transition-colors ${
                    active
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                      : 'bg-black/[0.05] dark:bg-white/[0.06] text-neutral-800 dark:text-neutral-200 hover:bg-black/[0.09] dark:hover:bg-white/[0.11]'
                  }`}
                >
                  <div className="text-xs font-semibold">{tier.name}</div>
                  <div
                    className={`text-[10px] font-mono-code ${
                      active ? 'opacity-80' : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {tier.ratePerMin} EGP/m
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-600 dark:text-neutral-300 font-medium">
              Estimated ride time
            </span>
            <span className="font-mono-code font-semibold text-neutral-950 dark:text-white">
              {minutes} min
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={120}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            aria-label="Estimated ride minutes"
            className="w-full accent-teal-500"
          />
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={600}
              value={minutes}
              onChange={(e) =>
                setMinutes(Math.max(1, Math.min(600, Number(e.target.value) || 1)))
              }
              aria-label="Ride minutes input"
              className="w-24 min-h-[34px] px-2.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-xs font-mono-code focus:outline-none"
            />
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              minutes × {tierObj.ratePerMin} EGP/min
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-black/[0.05] dark:bg-white/[0.07] flex items-center justify-between">
          <div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              Rabbit {tierObj.name} Estimate
            </div>
            <div className="text-2xl font-display font-semibold text-neutral-950 dark:text-white">
              {estimatedCost.toFixed(2)}{' '}
              <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                EGP
              </span>
            </div>
          </div>
          <div className="text-right text-[11px] text-neutral-500 dark:text-neutral-400">
            <div>Offline calc</div>
            <div>No live routing</div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Main MapLibre GL JS Live Map                                                */
/* -------------------------------------------------------------------------- */

export const RabbitLiveMap: React.FC<RabbitLiveMapProps> = ({
  isOnline,
  isDark,
  languageCode,
  onSendTripToAI,
  onBackToChat,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const userMarkerRef = useRef<Marker | null>(null);
  const destMarkerRef = useRef<Marker | null>(null);
  const hasCenteredOnGpsRef = useRef(false);
  const watchIdRef = useRef<number | null>(null);
  const is3DRef = useRef(false);
  const isDarkRef = useRef(isDark);
  const mapModeRef = useRef<MapModeId>('roadmap');

  const [mapReady, setMapReady] = useState(false);
  const [mapMode, setMapMode] = useState<MapModeId>('roadmap');
  const [is3D, setIs3D] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [selectedTier, setSelectedTier] = useState<RabbitTierId>('standard');

  // GPS State
  const [userGps, setUserGps] = useState<Coordinates | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'locating' | 'active' | 'denied' | 'error'>(
    'locating'
  );
  const [gpsBannerDismissed, setGpsBannerDismissed] = useState(false);

  // Search & Autocomplete State
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const skipNextSearchRef = useRef(false);

  // Destination & OSRM Route State
  const [destination, setDestination] = useState<{
    lat: number;
    lng: number;
    label: string;
    subtitle?: string;
  } | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeData, setRouteData] = useState<RouteData | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  useEffect(() => {
    is3DRef.current = is3D;
  }, [is3D]);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    mapModeRef.current = mapMode;
  }, [mapMode]);

  // Apply layer visibility for mode + Light/Dark without touching camera or 3D terrain!
  const applyLayerVisibility = useCallback(
    (map: MapLibreMap, mode: MapModeId, dark: boolean) => {
      const setVis = (id: string, visible: boolean) => {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
        }
      };

      setVis(BASE_LAYER_IDS.normalLight, mode === 'roadmap' && !dark);
      setVis(BASE_LAYER_IDS.normalDark, mode === 'roadmap' && dark);
      setVis(BASE_LAYER_IDS.satellite, mode === 'satellite' || mode === 'hybrid');
      setVis(BASE_LAYER_IDS.terrain, mode === 'terrain');
      setVis(BASE_LAYER_IDS.terrainHillshade, mode === 'terrain');
      setVis(BASE_LAYER_IDS.hybridLabels, mode === 'hybrid');

      if (map.getLayer('background-base')) {
        map.setPaintProperty('background-base', 'background-color', dark ? '#0a0a0c' : '#e8ecf0');
      }
      if (map.getLayer('route-line-casing')) {
        map.setPaintProperty(
          'route-line-casing',
          'line-color',
          dark || mode === 'satellite' || mode === 'hybrid' ? '#000000' : '#ffffff'
        );
        map.setPaintProperty(
          'route-line-casing',
          'line-opacity',
          dark || mode === 'satellite' || mode === 'hybrid' ? 0.55 : 0.78
        );
      }
    },
    []
  );

  // Initialize MapLibre GL JS Map
  useEffect(() => {
    if (!isOnline || !containerRef.current || mapRef.current) return;

    const map = new MapLibreMap({
      container: containerRef.current,
      style: buildPersistentMapStyle(isDarkRef.current, mapModeRef.current),
      center: DEFAULT_FALLBACK_CENTER,
      zoom: 12,
      pitch: 0,
      bearing: 0,
      maxPitch: 85,
      attributionControl: { compact: true },
      dragRotate: true,
      touchZoomRotate: true,
      touchPitch: true,
      pitchWithRotate: true,
    });

    mapRef.current = map;

    map.on('load', () => {
      setMapReady(true);
      applyLayerVisibility(map, mapModeRef.current, isDarkRef.current);
      if (is3DRef.current && map.getSource('terrain-dem')) {
        map.setTerrain({ source: 'terrain-dem', exaggeration: 1.4 });
      }
    });

    map.on('click', async (e: MapLayerMouseEvent) => {
      const lat = e.lngLat.lat;
      const lng = e.lngLat.lng;
      const tempLabel = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      setDestination({ lat, lng, label: tempLabel });
      skipNextSearchRef.current = true;
      setSearchQuery(tempLabel);
      setDropdownOpen(false);

      const resolved = await reverseGeocodeFree(lat, lng, languageCode);
      setDestination((prev) =>
        prev && Math.abs(prev.lat - lat) < 1e-6 && Math.abs(prev.lng - lng) < 1e-6
          ? { ...prev, label: resolved }
          : prev
      );
      setSearchQuery((prev) => (prev === tempLabel ? resolved : prev));
    });

    return () => {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      destMarkerRef.current?.remove();
      destMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [isOnline, applyLayerVisibility, languageCode]);

  // Synchronize layer visibility on Mode or Light/Dark switch (camera/zoom/pitch/3D untouched)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    applyLayerVisibility(map, mapMode, isDark);
  }, [mapMode, isDark, mapReady, applyLayerVisibility]);

  // Independent 3D Mode Toggle (works in Normal, Satellite, Terrain, AND Hybrid!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (is3D) {
      map.dragRotate.enable();
      map.touchPitch.enable();
      map.touchZoomRotate.enable();
      if (map.getSource('terrain-dem')) {
        map.setTerrain({ source: 'terrain-dem', exaggeration: 1.4 });
      }
      map.easeTo({
        pitch: 60,
        bearing: -15,
        duration: 850,
        easing: (t: number) => 1 - Math.pow(1 - t, 3),
      });
    } else {
      map.setTerrain(null);
      map.easeTo({
        pitch: 0,
        bearing: 0,
        duration: 700,
        easing: (t: number) => 1 - Math.pow(1 - t, 3),
      });
    }
  }, [is3D, mapReady]);

  // Real User GPS Tracking via watchPosition
  const startGpsWatch = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('error');
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setGpsStatus('locating');
    setGpsBannerDismissed(false);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const next: Coordinates = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        setUserGps(next);
        setGpsStatus('active');

        const map = mapRef.current;
        if (map && !hasCenteredOnGpsRef.current) {
          hasCenteredOnGpsRef.current = true;
          map.flyTo({
            center: [next.lng, next.lat],
            zoom: 14,
            pitch: is3DRef.current ? 60 : 0,
            bearing: is3DRef.current ? -15 : 0,
            duration: 1100,
          });
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatus('denied');
        } else {
          setGpsStatus('error');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );
  }, []);

  useEffect(() => {
    if (!isOnline) return;
    startGpsWatch();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isOnline, startGpsWatch]);

  // Update pulsing live GPS marker & accuracy radius circle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !userGps) return;

    if (!userMarkerRef.current) {
      userMarkerRef.current = new Marker({
        element: createUserLocationMarkerElement(),
        anchor: 'center',
      })
        .setLngLat([userGps.lng, userGps.lat])
        .addTo(map);
    } else {
      userMarkerRef.current.setLngLat([userGps.lng, userGps.lat]);
    }

    const src = map.getSource('gps-accuracy-source') as GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: 'FeatureCollection',
        features: [
          createCirclePolygon(userGps.lng, userGps.lat, userGps.accuracy ?? 45),
        ],
      });
    }
  }, [userGps, mapReady]);

  // Update destination pin marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (!destination) {
      destMarkerRef.current?.remove();
      destMarkerRef.current = null;
      return;
    }

    if (!destMarkerRef.current) {
      destMarkerRef.current = new Marker({
        element: createDestinationPinElement(),
        anchor: 'bottom',
      })
        .setLngLat([destination.lng, destination.lat])
        .addTo(map);
    } else {
      destMarkerRef.current.setLngLat([destination.lng, destination.lat]);
    }
  }, [destination, mapReady]);

  // Effective route origin: always prefer real GPS `[lon, lat]`, fallback cleanly to Cairo
  const effectiveOrigin: Coordinates = useMemo(
    () =>
      userGps ?? {
        lat: DEFAULT_FALLBACK_CENTER[1],
        lng: DEFAULT_FALLBACK_CENTER[0],
      },
    [userGps]
  );

  // Calculate live route via free OSRM API whenever origin or destination updates
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    const src = map.getSource('route-source') as GeoJSONSource | undefined;

    if (!destination) {
      src?.setData({ type: 'FeatureCollection', features: [] });
      setRouteData(null);
      setRouteError(null);
      setRouteLoading(false);
      return;
    }

    const controller = new AbortController();
    setRouteLoading(true);
    setRouteError(null);

    fetchOsrmRoute(effectiveOrigin, destination, controller.signal)
      .then((route) => {
        if (controller.signal.aborted) return;
        setRouteData(route);
        setRouteLoading(false);

        const activeSrc = mapRef.current?.getSource('route-source') as
          | GeoJSONSource
          | undefined;
        activeSrc?.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: route.coordinates,
              },
            },
          ],
        });

        // Fit map neatly to show both user GPS origin and destination route
        if (route.coordinates.length >= 2) {
          const bounds = new LngLatBounds(
            route.coordinates[0] as LngLatLike,
            route.coordinates[0] as LngLatLike
          );
          for (const pt of route.coordinates) {
            bounds.extend(pt as LngLatLike);
          }
          mapRef.current?.fitBounds(bounds, {
            padding: { top: 130, right: 64, bottom: 230, left: 64 },
            pitch: is3DRef.current ? 60 : 0,
            bearing: is3DRef.current ? -15 : 0,
            maxZoom: 16,
            duration: 1000,
          });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setRouteLoading(false);
        setRouteError('Could not calculate driving route right now.');
      });

    return () => controller.abort();
  }, [
    effectiveOrigin.lat,
    effectiveOrigin.lng,
    destination?.lat,
    destination?.lng,
    mapReady,
  ]);

  // Debounced (300ms) real location search via Photon (fallback: Nominatim Egypt)
  useEffect(() => {
    if (!isOnline) return;
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearchLoading(true);
      searchPlacesWithFallback(q, effectiveOrigin.lat, effectiveOrigin.lng, controller.signal)
        .then((results) => {
          if (controller.signal.aborted) return;
          setSuggestions(results);
          setSearchLoading(false);
          setDropdownOpen(true);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setSuggestions([]);
          setSearchLoading(false);
        });
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, effectiveOrigin.lat, effectiveOrigin.lng, isOnline]);

  // Close search dropdown when clicking outside
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const handleSelectSuggestion = (item: PlaceSuggestion) => {
    skipNextSearchRef.current = true;
    setSearchQuery(item.name);
    setSuggestions([]);
    setDropdownOpen(false);
    setDestination({
      lat: item.lat,
      lng: item.lng,
      label: item.name,
      subtitle: item.subtitle,
    });
    setPanelCollapsed(false);

    const map = mapRef.current;
    if (map) {
      map.flyTo({
        center: [item.lng, item.lat],
        zoom: Math.max(map.getZoom(), 14),
        pitch: is3DRef.current ? 60 : 0,
        bearing: is3DRef.current ? -15 : 0,
        duration: 1050,
      });
    }
  };

  const handleRecenterGps = () => {
    if (!userGps) {
      startGpsWatch();
      return;
    }
    mapRef.current?.flyTo({
      center: [userGps.lng, userGps.lat],
      zoom: 15,
      pitch: is3D ? 60 : 0,
      bearing: is3D ? -15 : 0,
      duration: 900,
    });
  };

  const handleRotateCamera = () => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      bearing: (map.getBearing() + 45) % 360,
      duration: 500,
    });
  };

  const handleClearDestination = () => {
    setDestination(null);
    setSearchQuery('');
    setSuggestions([]);
    setDropdownOpen(false);
    setRouteData(null);
    setRouteError(null);
  };

  const activeTier =
    RABBIT_MOBILITY_TIERS.find((t) => t.id === selectedTier) ??
    RABBIT_MOBILITY_TIERS[0];

  const estimatedCostEgp = routeData
    ? calculateCostEgp(routeData.durationSeconds, activeTier.ratePerMin)
    : null;

  const handleAskRabbitAI = () => {
    if (!destination || !routeData || estimatedCostEgp === null) return;
    const originText = userGps
      ? `My live GPS (${userGps.lat.toFixed(5)}, ${userGps.lng.toFixed(5)})`
      : `Cairo center fallback (${DEFAULT_FALLBACK_CENTER[1]}, ${DEFAULT_FALLBACK_CENTER[0]})`;

    const prompt = [
      'Rabbit Mobility Trip Estimate:',
      `- Pickup: ${originText}`,
      `- Destination: ${destination.label}${destination.subtitle ? ` (${destination.subtitle})` : ''}`,
      `- Distance: ${formatDistanceKm(routeData.distanceMeters)}`,
      `- Estimated travel time: ${formatDurationMinutes(routeData.durationSeconds)}${
        routeData.isFallbackStraightLine ? ' (approximate road estimate)' : ' (OSRM route)'
      }`,
      `- Selected tier: ${activeTier.name} (${activeTier.ratePerMin} EGP/min)`,
      `- Estimated cost: ${estimatedCostEgp.toFixed(2)} EGP`,
      '',
      'Please summarize this trip, compare Standard (3 EGP/min), Pro (3.35 EGP/min), and Ultra (3.95 EGP/min), and suggest quick travel tips.',
    ].join('\n');
    onSendTripToAI(prompt);
  };

  if (!isOnline) {
    return <OfflineTripCalculator onBackToChat={onBackToChat} />;
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Full-Bleed MapLibre GL JS Canvas */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Top Floating Search Bar + Mode Switcher Pill + Standalone 3D Toggle */}
      <div className="pointer-events-none absolute top-14 left-3 right-3 z-20 flex flex-col gap-2 items-stretch sm:items-start">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full">
          {/* Real Location Search with Live Autocomplete Dropdown */}
          <div ref={searchBoxRef} className="pointer-events-auto relative w-full sm:w-[320px] md:w-[356px]">
            <div className="flex items-center gap-2 rounded-2xl liquid-glass-strong px-3 min-h-[40px] shadow-lg">
              <Search className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => {
                  if (suggestions.length > 0) setDropdownOpen(true);
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder="Search places, streets, neighborhoods..."
                aria-label="Search real location"
                className="flex-1 min-w-0 bg-transparent text-xs text-neutral-950 dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none"
              />
              {searchLoading && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400 shrink-0" />
              )}
              {(searchQuery || destination) && !searchLoading && (
                <button
                  type="button"
                  onClick={handleClearDestination}
                  aria-label="Clear search"
                  className="text-neutral-400 hover:text-neutral-800 dark:hover:text-white shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {dropdownOpen && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-2xl liquid-glass-strong overflow-hidden max-h-64 overflow-y-auto shadow-2xl">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full px-3 py-2.5 text-left flex items-start gap-2.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.10] border-b border-black/[0.05] dark:border-white/[0.06] last:border-none"
                  >
                    <MapPin className="w-3.5 h-3.5 text-purple-500 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                          {item.name}
                        </span>
                        {item.typeLabel && (
                          <span className="text-[9px] uppercase tracking-wide text-neutral-500 dark:text-neutral-400 shrink-0">
                            {item.typeLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 4-Mode Switcher Pill + Independent Standalone 3D Toggle */}
          <div className="pointer-events-auto flex items-center gap-1.5 self-start max-w-full">
            <div className="inline-flex items-center gap-0.5 p-1 rounded-2xl liquid-glass-strong shadow-lg max-w-full overflow-x-auto">
              {MAP_MODES.map((mode) => {
                const active = mapMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setMapMode(mode.id)}
                    className={`spring-tap min-h-[28px] px-2.5 rounded-xl text-[11px] font-medium whitespace-nowrap ${
                      active
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setIs3D((prev) => !prev)}
              aria-pressed={is3D}
              title="Toggle 3D terrain & tilted camera (works in every mode)"
              className={`spring-tap min-h-[36px] px-3 rounded-2xl text-[11px] font-bold flex items-center gap-1.5 shadow-lg whitespace-nowrap ${
                is3D
                  ? 'bg-teal-500 text-white'
                  : 'liquid-glass-strong text-neutral-900 dark:text-white hover:opacity-90'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D</span>
            </button>
          </div>
        </div>

        {/* GPS Permission Denied / Unavailable Notice Banner */}
        {(gpsStatus === 'denied' || gpsStatus === 'error') && !gpsBannerDismissed && (
          <div className="pointer-events-auto self-start max-w-md px-3 py-1.5 rounded-xl liquid-glass-strong text-[11px] text-amber-800 dark:text-amber-200 flex items-center gap-2 shadow-md">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              {gpsStatus === 'denied'
                ? 'Enable GPS for exact distance & ETA from your live location. Using Cairo fallback.'
                : 'GPS unavailable right now. Using Cairo fallback.'}
            </span>
            <button
              type="button"
              onClick={startGpsWatch}
              className="font-semibold underline whitespace-nowrap shrink-0"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => setGpsBannerDismissed(true)}
              aria-label="Dismiss GPS notice"
              className="opacity-70 hover:opacity-100 shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Right Side Floating Controls: My Location, 3D Rotate, Zoom */}
      <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleRecenterGps}
          title="My Location"
          aria-label="My Location"
          className={`spring-tap w-9 h-9 rounded-xl liquid-glass-strong flex items-center justify-center shadow-lg ${
            gpsStatus === 'active'
              ? 'text-sky-500'
              : 'text-neutral-900 dark:text-white'
          }`}
        >
          {gpsStatus === 'locating' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LocateFixed className="w-4 h-4" />
          )}
        </button>

        {is3D && (
          <button
            type="button"
            onClick={handleRotateCamera}
            title="Rotate 3D view"
            aria-label="Rotate 3D view"
            className="spring-tap w-9 h-9 rounded-xl liquid-glass-strong flex items-center justify-center text-neutral-900 dark:text-white shadow-lg hover:opacity-90"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        )}

        <div className="flex flex-col rounded-xl liquid-glass-strong overflow-hidden shadow-lg">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
            aria-label="Zoom in"
            className="spring-tap w-9 h-8 flex items-center justify-center text-neutral-900 dark:text-white border-b border-black/[0.06] dark:border-white/[0.08]"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
            aria-label="Zoom out"
            className="spring-tap w-9 h-8 flex items-center justify-center text-neutral-900 dark:text-white"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Floating Compact Trip & Cost Summary Card */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 sm:right-auto sm:w-[356px] z-20 pb-safe">
        <div className="pointer-events-auto rounded-2xl liquid-glass-strong p-3 space-y-2.5 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-300 flex items-center justify-center shrink-0">
                <Navigation className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                  {destination ? destination.label : 'Rabbit Mobility Live Map'}
                </div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate flex items-center gap-1.5">
                  <span
                    className={`inline-block w-1.5 h-1.5 rounded-full ${
                      gpsStatus === 'active'
                        ? 'bg-sky-500'
                        : gpsStatus === 'locating'
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-neutral-400'
                    }`}
                  />
                  <span>
                    {gpsStatus === 'active' && userGps
                      ? `Live GPS (±${Math.round(userGps.accuracy ?? 25)}m)`
                      : gpsStatus === 'locating'
                        ? 'Acquiring live GPS...'
                        : 'Fallback origin: Cairo'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPanelCollapsed((c) => !c)}
              aria-label={panelCollapsed ? 'Expand trip card' : 'Collapse trip card'}
              className="spring-tap min-h-[28px] min-w-[28px] rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
            >
              {panelCollapsed ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          {!panelCollapsed && (
            <>
              {/* Rabbit Mobility Tiers */}
              <div className="grid grid-cols-3 gap-1.5">
                {RABBIT_MOBILITY_TIERS.map((tier) => {
                  const active = selectedTier === tier.id;
                  const tierCost = routeData
                    ? calculateCostEgp(routeData.durationSeconds, tier.ratePerMin)
                    : null;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedTier(tier.id)}
                      className={`spring-tap px-2 py-1.5 rounded-xl text-left transition-colors ${
                        active
                          ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                          : 'bg-black/[0.05] dark:bg-white/[0.06] text-neutral-800 dark:text-neutral-200 hover:bg-black/[0.09] dark:hover:bg-white/[0.10]'
                      }`}
                    >
                      <div className="text-[11px] font-semibold leading-tight">
                        {tier.name}
                      </div>
                      <div
                        className={`text-[10px] font-mono-code ${
                          active
                            ? 'opacity-80'
                            : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {tier.ratePerMin} EGP/m
                      </div>
                      {tierCost !== null && (
                        <div className="text-[10px] font-semibold mt-0.5">
                          {tierCost.toFixed(1)} EGP
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {routeLoading && (
                <div className="px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] flex items-center gap-2 text-[11px] text-neutral-600 dark:text-neutral-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-500" />
                  <span>Calculating route from your GPS location...</span>
                </div>
              )}

              {routeError && (
                <div className="px-3 py-2 rounded-xl bg-amber-500/15 text-[11px] text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{routeError}</span>
                </div>
              )}

              {routeData && estimatedCostEgp !== null && !routeLoading && (
                <div className="p-2.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-[11px] text-neutral-800 dark:text-neutral-200">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <RouteIcon className="w-3.5 h-3.5 text-purple-500" />
                        {formatDistanceKm(routeData.distanceMeters)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Clock className="w-3.5 h-3.5 text-teal-500" />
                        {formatDurationMinutes(routeData.durationSeconds)}
                      </span>
                    </div>
                    <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      {routeData.isFallbackStraightLine ? 'Est. route' : 'OSRM route'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        Rabbit {activeTier.name} Estimate
                      </div>
                      <div className="font-display text-lg font-semibold leading-tight text-neutral-950 dark:text-white">
                        {estimatedCostEgp.toFixed(2)}{' '}
                        <span className="text-[11px] font-normal text-neutral-500 dark:text-neutral-400">
                          EGP
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAskRabbitAI}
                      className="spring-tap min-h-[34px] px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-[11px] font-semibold flex items-center gap-1.5 hover:opacity-90"
                    >
                      <Send className="w-3 h-3" />
                      <span>Ask Rabbit AI</span>
                    </button>
                  </div>
                </div>
              )}

              {!destination && !routeLoading && (
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400 px-0.5 leading-relaxed">
                  Search any real place above or tap the map to drop a destination pin and get live OSRM distance, ETA, and Rabbit fare.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
