import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
  type GeoJSONSource,
  type LngLatLike,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
  BatteryCharging,
  Box,
  ChevronDown,
  ChevronUp,
  Clock,
  Crosshair,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
  ReceiptText,
  RotateCw,
  Route as RouteIcon,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';
import { RABBIT_MOBILITY_TIERS } from '../models';
import type { MapModeId, RabbitTierId, TripReceiptData } from '../types';
import {
  buildReceiptPromptForAI,
  computeOfflineTripReceipt,
  computeTierBreakdown,
  computeTripReceipt,
} from '../utils/rabbitMobility';

setWorkerUrl(maplibreWorkerUrl);

interface RabbitLiveMapProps {
  isOnline: boolean;
  isDark: boolean;
  languageCode: string;
  onSendTripToAI: (prompt: string, receipt: TripReceiptData) => void;
  onBackToChat: () => void;
}

interface Coordinates {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp?: number;
}

interface PlacePoint {
  lat: number;
  lng: number;
  label: string;
  subtitle?: string;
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

const MAP_MODES: Array<{ id: MapModeId; label: string; badge: string }> = [
  { id: 'satellite', label: 'Satellite', badge: 'Satellite Imagery' },
  { id: 'terrain', label: 'Terrain', badge: 'Topo Terrain' },
  { id: 'hybrid', label: 'Hybrid', badge: 'Hybrid + Roads' },
];

const BASE_LAYER_IDS = {
  satellite: 'layer-satellite',
  terrain: 'layer-terrain',
  terrainHillshade: 'layer-terrain-hillshade',
  hybridTransport: 'layer-hybrid-transport',
  hybridBoundaries: 'layer-hybrid-boundaries',
  hybridCartoLabels: 'layer-hybrid-carto-labels',
} as const;

function buildPersistentMapStyle(isDark: boolean, initialMode: MapModeId): StyleSpecification {
  const showSatellite = initialMode === 'satellite' || initialMode === 'hybrid';
  const showTerrain = initialMode === 'terrain';
  const showHybrid = initialMode === 'hybrid';

  return {
    version: 8,
    name: 'Rabbit Mobility Satellite Terrain Hybrid Map',
    sources: {
      'esri-satellite': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© Esri, Maxar, Earthstar Geographics',
      },
      'esri-topo': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© Esri, HERE, Garmin, OpenStreetMap',
      },
      'esri-transportation': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© Esri',
      },
      'esri-boundaries': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© Esri',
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
          'background-color': isDark ? '#09090b' : '#dfe4ea',
        },
      },
      {
        id: BASE_LAYER_IDS.satellite,
        type: 'raster',
        source: 'esri-satellite',
        layout: { visibility: showSatellite ? 'visible' : 'none' },
        paint: { 'raster-fade-duration': 180 },
      },
      {
        id: BASE_LAYER_IDS.terrain,
        type: 'raster',
        source: 'esri-topo',
        layout: { visibility: showTerrain ? 'visible' : 'none' },
        paint: { 'raster-fade-duration': 180 },
      },
      {
        id: BASE_LAYER_IDS.terrainHillshade,
        type: 'hillshade',
        source: 'terrain-dem',
        layout: { visibility: showTerrain ? 'visible' : 'none' },
        paint: {
          'hillshade-exaggeration': 0.72,
          'hillshade-shadow-color': 'rgba(15, 23, 42, 0.62)',
          'hillshade-highlight-color': 'rgba(255, 255, 255, 0.52)',
          'hillshade-accent-color': 'rgba(14, 116, 144, 0.25)',
        },
      },
      {
        id: BASE_LAYER_IDS.hybridTransport,
        type: 'raster',
        source: 'esri-transportation',
        layout: { visibility: showHybrid ? 'visible' : 'none' },
        paint: { 'raster-fade-duration': 180, 'raster-opacity': 0.92 },
      },
      {
        id: BASE_LAYER_IDS.hybridBoundaries,
        type: 'raster',
        source: 'esri-boundaries',
        layout: { visibility: showHybrid ? 'visible' : 'none' },
        paint: { 'raster-fade-duration': 180, 'raster-opacity': 0.95 },
      },
      {
        id: BASE_LAYER_IDS.hybridCartoLabels,
        type: 'raster',
        source: 'carto-labels',
        layout: { visibility: showHybrid ? 'visible' : 'none' },
        paint: { 'raster-fade-duration': 180, 'raster-opacity': 0.68 },
      },
      {
        id: 'gps-accuracy-fill',
        type: 'fill',
        source: 'gps-accuracy-source',
        paint: {
          'fill-color': '#0ea5e9',
          'fill-opacity': 0.16,
        },
      },
      {
        id: 'gps-accuracy-outline',
        type: 'line',
        source: 'gps-accuracy-source',
        paint: {
          'line-color': '#38bdf8',
          'line-width': 1.5,
          'line-opacity': 0.65,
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
          'line-color': '#000000',
          'line-width': 8,
          'line-opacity': 0.55,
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
          'line-opacity': 0.96,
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
      if (items.length > 0) return items;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
  }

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

  const straightMeters = haversineDistanceMeters(
    origin.lat,
    origin.lng,
    destination.lat,
    destination.lng
  );
  const roadMeters = straightMeters * 1.28;
  const estSeconds = (roadMeters / 1000 / 28) * 3600;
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

function createOriginPinElement(): HTMLElement {
  const el = document.createElement('div');
  el.setAttribute('aria-label', 'Trip starting point');
  el.style.width = '18px';
  el.style.height = '18px';
  el.style.borderRadius = '9999px';
  el.style.background = '#14b8a6';
  el.style.border = '3px solid #ffffff';
  el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.4)';
  return el;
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
/* Offline Mode Trip Calculator (Uses Logical Physics & Battery Estimation)    */
/* -------------------------------------------------------------------------- */

const OfflineTripCalculator: React.FC<{ onBackToChat: () => void }> = ({
  onBackToChat,
}) => {
  const [selectedTier, setSelectedTier] = useState<RabbitTierId>('standard');
  const [minutes, setMinutes] = useState(15);

  const receipt = useMemo(
    () => computeOfflineTripReceipt(selectedTier, minutes),
    [selectedTier, minutes]
  );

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
              minutes × {receipt.ratePerMin} EGP/min
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-2.5 rounded-2xl bg-black/[0.05] dark:bg-white/[0.07]">
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">Cost</div>
            <div className="font-display text-base font-semibold text-neutral-950 dark:text-white">
              {receipt.costEgp.toFixed(1)}
            </div>
            <div className="text-[9px] text-neutral-500 dark:text-neutral-400">EGP</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-black/[0.05] dark:bg-white/[0.07]">
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">Est. Dist.</div>
            <div className="font-display text-base font-semibold text-neutral-950 dark:text-white">
              {receipt.distanceKm.toFixed(1)}
            </div>
            <div className="text-[9px] text-neutral-500 dark:text-neutral-400">km</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-black/[0.05] dark:bg-white/[0.07]">
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">Battery</div>
            <div className="font-display text-base font-semibold text-neutral-950 dark:text-white">
              -{receipt.batteryUsedPct.toFixed(0)}%
            </div>
            <div className="text-[9px] text-neutral-500 dark:text-neutral-400">
              {receipt.energyWh.toFixed(0)} Wh
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Main MapLibre GL JS Live Map (Satellite / Terrain / Hybrid + 3D + From/To) */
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
  const originMarkerRef = useRef<Marker | null>(null);
  const destMarkerRef = useRef<Marker | null>(null);
  const hasCenteredOnGpsRef = useRef(false);
  const watchIdRef = useRef<number | null>(null);
  const is3DRef = useRef(false);
  const isDarkRef = useRef(isDark);
  const mapModeRef = useRef<MapModeId>('hybrid');
  const activeFieldRef = useRef<'from' | 'to'>('to');

  const [mapReady, setMapReady] = useState(false);
  const [mapMode, setMapMode] = useState<MapModeId>('hybrid');
  const [is3D, setIs3D] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [selectedTier, setSelectedTier] = useState<RabbitTierId>('standard');

  // GPS State
  const [userGps, setUserGps] = useState<Coordinates | null>(null);
  const userGpsRef = useRef<Coordinates | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'prompt' | 'locating' | 'active' | 'denied' | 'error'>(
    'locating'
  );
  const [gpsBannerDismissed, setGpsBannerDismissed] = useState(false);

  // Dual From / To State
  const [activeField, setActiveField] = useState<'from' | 'to'>('to');
  const [useGpsForOrigin, setUseGpsForOrigin] = useState(true);
  const [fromPoint, setFromPoint] = useState<PlacePoint | null>(null);
  const [fromQuery, setFromQuery] = useState('');
  const [toPoint, setToPoint] = useState<PlacePoint | null>(null);
  const [toQuery, setToQuery] = useState('');

  // Autocomplete State
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [dropdownField, setDropdownField] = useState<'from' | 'to' | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const skipNextFromSearchRef = useRef(false);
  const skipNextToSearchRef = useRef(false);

  // Route State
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

  useEffect(() => {
    activeFieldRef.current = activeField;
  }, [activeField]);

  useEffect(() => {
    userGpsRef.current = userGps;
  }, [userGps]);

  const applyLayerVisibility = useCallback(
    (map: MapLibreMap, mode: MapModeId, dark: boolean) => {
      const setVis = (id: string, visible: boolean) => {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
        }
      };

      const isSat = mode === 'satellite';
      const isTer = mode === 'terrain';
      const isHyb = mode === 'hybrid';

      setVis(BASE_LAYER_IDS.satellite, isSat || isHyb);
      setVis(BASE_LAYER_IDS.terrain, isTer);
      setVis(BASE_LAYER_IDS.terrainHillshade, isTer);
      setVis(BASE_LAYER_IDS.hybridTransport, isHyb);
      setVis(BASE_LAYER_IDS.hybridBoundaries, isHyb);
      setVis(BASE_LAYER_IDS.hybridCartoLabels, isHyb);

      if (map.getLayer('background-base')) {
        map.setPaintProperty('background-base', 'background-color', dark ? '#09090b' : '#dfe4ea');
      }
      if (map.getLayer('route-line-casing')) {
        map.setPaintProperty(
          'route-line-casing',
          'line-color',
          isTer ? '#ffffff' : '#000000'
        );
        map.setPaintProperty(
          'route-line-casing',
          'line-opacity',
          isTer ? 0.85 : 0.62
        );
      }

      map.triggerRepaint();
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
      const target = activeFieldRef.current;

      setDropdownField(null);
      setPanelCollapsed(false);

      if (target === 'from') {
        skipNextFromSearchRef.current = true;
        setUseGpsForOrigin(false);
        setFromPoint({ lat, lng, label: tempLabel });
        setFromQuery(tempLabel);

        const resolved = await reverseGeocodeFree(lat, lng, languageCode);
        setFromPoint((prev) =>
          prev && Math.abs(prev.lat - lat) < 1e-6 && Math.abs(prev.lng - lng) < 1e-6
            ? { ...prev, label: resolved }
            : prev
        );
        setFromQuery((prev) => (prev === tempLabel ? resolved : prev));
      } else {
        skipNextToSearchRef.current = true;
        setToPoint({ lat, lng, label: tempLabel });
        setToQuery(tempLabel);

        const resolved = await reverseGeocodeFree(lat, lng, languageCode);
        setToPoint((prev) =>
          prev && Math.abs(prev.lat - lat) < 1e-6 && Math.abs(prev.lng - lng) < 1e-6
            ? { ...prev, label: resolved }
            : prev
        );
        setToQuery((prev) => (prev === tempLabel ? resolved : prev));
      }
    });

    return () => {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      originMarkerRef.current?.remove();
      originMarkerRef.current = null;
      destMarkerRef.current?.remove();
      destMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [isOnline, applyLayerVisibility, languageCode]);

  // Synchronize layer visibility on Mode or Light/Dark switch (preserves camera & 3D state)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    applyLayerVisibility(map, mapMode, isDark);
  }, [mapMode, isDark, mapReady, applyLayerVisibility]);

  // Independent 3D Mode Toggle (works in Satellite, Terrain, and Hybrid)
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

  // Accept higher-accuracy GPS fixes without letting coarse cell/Wi-Fi jumps degrade accuracy
  const applyGpsFix = useCallback((pos: GeolocationPosition, recenterIfFirst = true) => {
    const next: Coordinates = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: pos.coords.accuracy,
      timestamp: Date.now(),
    };

    const current = userGpsRef.current;
    const isStale = !current?.timestamp || Date.now() - current.timestamp > 30000;
    const currAcc = current?.accuracy ?? Infinity;
    const nextAcc = next.accuracy ?? Infinity;

    if (!current || isStale || nextAcc <= currAcc * 1.4 || nextAcc <= 60) {
      userGpsRef.current = next;
      setUserGps(next);
      setGpsStatus('active');
      setGpsBannerDismissed(true);

      const map = mapRef.current;
      if (map && recenterIfFirst && !hasCenteredOnGpsRef.current) {
        hasCenteredOnGpsRef.current = true;
        map.flyTo({
          center: [next.lng, next.lat],
          zoom: 15,
          pitch: is3DRef.current ? 60 : 0,
          bearing: is3DRef.current ? -15 : 0,
          duration: 1100,
        });
      }
    }
  }, []);

  // Request high-accuracy GPS (called both on mount & explicitly via user click)
  const requestGpsLocation = useCallback(
    (forceRecenter = false) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGpsStatus('error');
        return;
      }

      if (forceRecenter) {
        hasCenteredOnGpsRef.current = false;
      }

      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      setGpsStatus('locating');
      setGpsBannerDismissed(false);

      // Immediate high-accuracy one-shot request to trigger prompt cleanly
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyGpsFix(pos, true);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setGpsStatus('denied');
          } else if (!userGpsRef.current) {
            setGpsStatus('error');
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        }
      );

      // Continuous live GPS watch for movement & accuracy refinement
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => applyGpsFix(pos, true),
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setGpsStatus('denied');
          } else if (!userGpsRef.current) {
            setGpsStatus('error');
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 2000,
        }
      );
    },
    [applyGpsFix]
  );

  // Check geolocation permission state on mount; prompt cleanly if needed
  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;

    const init = async () => {
      if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({
            name: 'geolocation' as PermissionName,
          });
          if (cancelled) return;
          if (perm.state === 'denied') {
            setGpsStatus('denied');
            setGpsBannerDismissed(false);
            return;
          }
          if (perm.state === 'prompt') {
            setGpsStatus('prompt');
          }
        } catch {
          // Permissions API unavailable (e.g. older iOS Safari) — proceed directly
        }
      }
      if (!cancelled) {
        requestGpsLocation(false);
      }
    };

    void init();

    return () => {
      cancelled = true;
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isOnline, requestGpsLocation]);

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
          createCirclePolygon(userGps.lng, userGps.lat, userGps.accuracy ?? 40),
        ],
      });
    }
  }, [userGps, mapReady]);

  // Update manual origin marker when user sets a custom From location
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (useGpsForOrigin || !fromPoint) {
      originMarkerRef.current?.remove();
      originMarkerRef.current = null;
      return;
    }

    if (!originMarkerRef.current) {
      originMarkerRef.current = new Marker({
        element: createOriginPinElement(),
        anchor: 'center',
      })
        .setLngLat([fromPoint.lng, fromPoint.lat])
        .addTo(map);
    } else {
      originMarkerRef.current.setLngLat([fromPoint.lng, fromPoint.lat]);
    }
  }, [useGpsForOrigin, fromPoint, mapReady]);

  // Update destination pin marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (!toPoint) {
      destMarkerRef.current?.remove();
      destMarkerRef.current = null;
      return;
    }

    if (!destMarkerRef.current) {
      destMarkerRef.current = new Marker({
        element: createDestinationPinElement(),
        anchor: 'bottom',
      })
        .setLngLat([toPoint.lng, toPoint.lat])
        .addTo(map);
    } else {
      destMarkerRef.current.setLngLat([toPoint.lng, toPoint.lat]);
    }
  }, [toPoint, mapReady]);

  // Effective route origin: manual From point -> else live GPS -> else Cairo fallback
  const effectiveOrigin: Coordinates = useMemo(() => {
    if (!useGpsForOrigin && fromPoint) {
      return { lat: fromPoint.lat, lng: fromPoint.lng };
    }
    if (userGps) {
      return userGps;
    }
    return {
      lat: DEFAULT_FALLBACK_CENTER[1],
      lng: DEFAULT_FALLBACK_CENTER[0],
    };
  }, [useGpsForOrigin, fromPoint, userGps]);

  const effectiveOriginLabel = useMemo(() => {
    if (!useGpsForOrigin && fromPoint) return fromPoint.label;
    if (userGps) return `My Live GPS (±${Math.round(userGps.accuracy ?? 25)}m)`;
    return 'Cairo Center (Fallback)';
  }, [useGpsForOrigin, fromPoint, userGps]);

  const isGpsOrigin = useGpsForOrigin && Boolean(userGps);

  // Calculate live route via free OSRM API whenever origin or destination updates
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    const src = map.getSource('route-source') as GeoJSONSource | undefined;

    if (!toPoint) {
      src?.setData({ type: 'FeatureCollection', features: [] });
      setRouteData(null);
      setRouteError(null);
      setRouteLoading(false);
      return;
    }

    const controller = new AbortController();
    setRouteLoading(true);
    setRouteError(null);

    fetchOsrmRoute(effectiveOrigin, toPoint, controller.signal)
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

        if (route.coordinates.length >= 2) {
          const bounds = new LngLatBounds(
            route.coordinates[0] as LngLatLike,
            route.coordinates[0] as LngLatLike
          );
          for (const pt of route.coordinates) {
            bounds.extend(pt as LngLatLike);
          }
          mapRef.current?.fitBounds(bounds, {
            padding: { top: 185, right: 64, bottom: 260, left: 64 },
            pitch: is3DRef.current ? 60 : 0,
            bearing: is3DRef.current ? -15 : 0,
            maxZoom: 16,
            duration: 950,
          });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setRouteLoading(false);
        setRouteError('Could not calculate route right now.');
      });

    return () => controller.abort();
  }, [
    effectiveOrigin.lat,
    effectiveOrigin.lng,
    toPoint?.lat,
    toPoint?.lng,
    mapReady,
  ]);

  // Debounced (300ms) Photon + Nominatim search for active field (From or To)
  const activeQuery = dropdownField === 'from' ? fromQuery : dropdownField === 'to' ? toQuery : '';
  useEffect(() => {
    if (!isOnline || !dropdownField) return;
    if (dropdownField === 'from' && skipNextFromSearchRef.current) {
      skipNextFromSearchRef.current = false;
      return;
    }
    if (dropdownField === 'to' && skipNextToSearchRef.current) {
      skipNextToSearchRef.current = false;
      return;
    }

    const q = activeQuery.trim();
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
  }, [activeQuery, dropdownField, effectiveOrigin.lat, effectiveOrigin.lng, isOnline]);

  // Close search dropdown when clicking outside
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownField(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const handleSelectSuggestion = (item: PlaceSuggestion) => {
    const field = dropdownField ?? activeField;
    setSuggestions([]);
    setDropdownField(null);
    setPanelCollapsed(false);

    if (field === 'from') {
      skipNextFromSearchRef.current = true;
      setUseGpsForOrigin(false);
      setFromQuery(item.name);
      setFromPoint({
        lat: item.lat,
        lng: item.lng,
        label: item.name,
        subtitle: item.subtitle,
      });
    } else {
      skipNextToSearchRef.current = true;
      setToQuery(item.name);
      setToPoint({
        lat: item.lat,
        lng: item.lng,
        label: item.name,
        subtitle: item.subtitle,
      });
    }

    const map = mapRef.current;
    if (map) {
      map.flyTo({
        center: [item.lng, item.lat],
        zoom: Math.max(map.getZoom(), 14),
        pitch: is3DRef.current ? 60 : 0,
        bearing: is3DRef.current ? -15 : 0,
        duration: 1000,
      });
    }
  };

  const handleUseGpsOrigin = () => {
    skipNextFromSearchRef.current = true;
    setUseGpsForOrigin(true);
    setFromPoint(null);
    setFromQuery('');
    setDropdownField(null);
    if (!userGps) {
      requestGpsLocation(true);
    } else {
      mapRef.current?.flyTo({
        center: [userGps.lng, userGps.lat],
        zoom: 15,
        pitch: is3D ? 60 : 0,
        bearing: is3D ? -15 : 0,
        duration: 850,
      });
    }
  };

  const handleSwapEndpoints = () => {
    const prevFrom: PlacePoint | null =
      !useGpsForOrigin && fromPoint
        ? fromPoint
        : userGps
          ? {
              lat: userGps.lat,
              lng: userGps.lng,
              label: `My Live GPS (±${Math.round(userGps.accuracy ?? 25)}m)`,
            }
          : null;
    const prevTo = toPoint;

    skipNextFromSearchRef.current = true;
    skipNextToSearchRef.current = true;

    if (prevTo) {
      setUseGpsForOrigin(false);
      setFromPoint(prevTo);
      setFromQuery(prevTo.label);
    } else {
      setUseGpsForOrigin(true);
      setFromPoint(null);
      setFromQuery('');
    }

    if (prevFrom) {
      setToPoint(prevFrom);
      setToQuery(prevFrom.label);
    } else {
      setToPoint(null);
      setToQuery('');
    }
    setDropdownField(null);
  };

  const handleRecenterGps = () => {
    if (!userGps) {
      requestGpsLocation(true);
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

  const handleClearFrom = () => {
    skipNextFromSearchRef.current = true;
    setFromQuery('');
    setFromPoint(null);
    setUseGpsForOrigin(true);
    setSuggestions([]);
  };

  const handleClearTo = () => {
    skipNextToSearchRef.current = true;
    setToQuery('');
    setToPoint(null);
    setSuggestions([]);
    setRouteData(null);
    setRouteError(null);
  };

  const activeReceipt: TripReceiptData | null = useMemo(() => {
    if (!toPoint || !routeData) return null;
    return computeTripReceipt({
      fromLabel: effectiveOriginLabel,
      toLabel: toPoint.label,
      distanceMeters: routeData.distanceMeters,
      osrmDurationSeconds: routeData.durationSeconds,
      selectedTier,
      isGpsOrigin,
      isApproxRoute: Boolean(routeData.isFallbackStraightLine),
    });
  }, [toPoint, routeData, effectiveOriginLabel, selectedTier, isGpsOrigin]);

  const handleSendRouteReceipt = () => {
    if (!activeReceipt) return;
    onSendTripToAI(buildReceiptPromptForAI(activeReceipt), activeReceipt);
  };

  const activeModeBadge =
    MAP_MODES.find((m) => m.id === mapMode)?.badge ?? 'Hybrid + Roads';

  if (!isOnline) {
    return <OfflineTripCalculator onBackToChat={onBackToChat} />;
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Full-Bleed MapLibre GL JS Canvas */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Top Floating Dual From/To Route Card + 3-Mode Switcher + 3D Toggle */}
      <div className="pointer-events-none absolute top-14 left-3 right-3 z-20 flex flex-col gap-2 items-stretch sm:items-start">
        <div className="flex flex-col md:flex-row md:items-start gap-2 w-full">
          {/* Dual From / To Search Panel */}
          <div
            ref={searchBoxRef}
            className="pointer-events-auto relative w-full sm:w-[350px] md:w-[372px] rounded-2xl liquid-glass-strong p-2 shadow-xl"
          >
            <div className="flex items-stretch gap-1.5">
              {/* Vertical Route Indicator Dots */}
              <div className="flex flex-col items-center justify-center py-2.5 pl-1 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500 ring-2 ring-teal-500/25" />
                <span className="w-[1.5px] flex-1 my-1 border-l border-dashed border-neutral-400/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500 ring-2 ring-purple-500/25" />
              </div>

              {/* Dual Inputs */}
              <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                {/* FROM Input */}
                <div
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 min-h-[34px] transition-colors ${
                    activeField === 'from'
                      ? 'bg-black/[0.08] dark:bg-white/[0.12]'
                      : 'bg-black/[0.04] dark:bg-white/[0.06]'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 w-9 shrink-0">
                    From:
                  </span>
                  <input
                    type="text"
                    value={useGpsForOrigin && !fromQuery ? '' : fromQuery}
                    onFocus={() => {
                      setActiveField('from');
                      setDropdownField('from');
                    }}
                    onChange={(e) => {
                      setActiveField('from');
                      setDropdownField('from');
                      setUseGpsForOrigin(false);
                      setFromQuery(e.target.value);
                    }}
                    placeholder={
                      userGps
                        ? `My Live GPS (±${Math.round(userGps.accuracy ?? 25)}m)`
                        : 'Choose start or use GPS'
                    }
                    aria-label="Starting location (From)"
                    className="flex-1 min-w-0 bg-transparent text-xs text-neutral-950 dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none"
                  />
                  {searchLoading && dropdownField === 'from' && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400 shrink-0" />
                  )}
                  {(fromQuery || (!useGpsForOrigin && fromPoint)) && (
                    <button
                      type="button"
                      onClick={handleClearFrom}
                      aria-label="Clear starting point"
                      className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleUseGpsOrigin}
                    title="Use my real GPS location"
                    aria-label="Use my real GPS location"
                    className={`spring-tap px-1.5 py-0.5 rounded-lg text-[10px] font-semibold inline-flex items-center gap-0.5 shrink-0 ${
                      isGpsOrigin
                        ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300'
                        : 'bg-black/[0.06] dark:bg-white/[0.10] text-neutral-700 dark:text-neutral-200 hover:opacity-85'
                    }`}
                  >
                    <Crosshair className="w-3 h-3" />
                    <span>GPS</span>
                  </button>
                </div>

                {/* TO Input */}
                <div
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 min-h-[34px] transition-colors ${
                    activeField === 'to'
                      ? 'bg-black/[0.08] dark:bg-white/[0.12]'
                      : 'bg-black/[0.04] dark:bg-white/[0.06]'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 w-9 shrink-0">
                    To:
                  </span>
                  <input
                    type="text"
                    value={toQuery}
                    onFocus={() => {
                      setActiveField('to');
                      setDropdownField('to');
                    }}
                    onChange={(e) => {
                      setActiveField('to');
                      setDropdownField('to');
                      setToQuery(e.target.value);
                    }}
                    placeholder="Where are you riding to?"
                    aria-label="Destination location (To)"
                    className="flex-1 min-w-0 bg-transparent text-xs text-neutral-950 dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none"
                  />
                  {searchLoading && dropdownField === 'to' && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400 shrink-0" />
                  )}
                  {(toQuery || toPoint) && (
                    <button
                      type="button"
                      onClick={handleClearTo}
                      aria-label="Clear destination"
                      className="text-neutral-400 hover:text-neutral-900 dark:hover:text-white shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Swap From / To Button */}
              <button
                type="button"
                onClick={handleSwapEndpoints}
                title="Swap From and To"
                aria-label="Swap From and To"
                className="spring-tap w-8 self-center min-h-[52px] rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.10] dark:hover:bg-white/[0.14] flex items-center justify-center text-neutral-700 dark:text-neutral-200 shrink-0"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Live Autocomplete Dropdown */}
            {dropdownField && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-2xl liquid-glass-strong overflow-hidden max-h-60 overflow-y-auto shadow-2xl">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full px-3 py-2.5 text-left flex items-start gap-2.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.10] border-b border-black/[0.05] dark:border-white/[0.06] last:border-none"
                  >
                    <MapPin
                      className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                        dropdownField === 'from' ? 'text-teal-500' : 'text-purple-500'
                      }`}
                    />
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

          {/* 3-Mode Switcher Pill (Satellite / Terrain / Hybrid) + Independent 3D Toggle */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 self-start max-w-full">
            <div className="inline-flex items-center gap-0.5 p-1 rounded-2xl liquid-glass-strong shadow-lg max-w-full overflow-x-auto">
              {MAP_MODES.map((mode) => {
                const active = mapMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setMapMode(mode.id)}
                    aria-pressed={active}
                    className={`spring-tap min-h-[28px] px-3 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-black shadow-sm'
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

            <span className="hidden sm:inline-flex items-center px-2.5 min-h-[28px] rounded-xl liquid-glass text-[10px] font-medium text-neutral-800 dark:text-neutral-200 shadow-sm">
              {activeModeBadge}
              {is3D ? ' · 3D' : ''}
            </span>
          </div>
        </div>

        {/* Prominent GPS Prompt / Permission Denied / Error Notice */}
        {(gpsStatus === 'prompt' || gpsStatus === 'denied' || gpsStatus === 'error') &&
          !gpsBannerDismissed && (
            <div className="pointer-events-auto self-start max-w-md px-3 py-2 rounded-xl liquid-glass-strong text-[11px] text-amber-900 dark:text-amber-200 flex items-center gap-2 shadow-lg">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="leading-snug">
                {gpsStatus === 'denied'
                  ? 'Location permission is blocked. Enable location in browser/app settings, then tap Enable GPS.'
                  : gpsStatus === 'prompt'
                    ? 'Allow location access to pin your exact GPS position for accurate fare & battery calculations.'
                    : 'Waiting for accurate GPS fix. Tap Retry to refresh your location.'}
              </span>
              <button
                type="button"
                onClick={() => requestGpsLocation(true)}
                className="spring-tap px-2 py-1 rounded-lg bg-amber-500 text-black font-semibold text-[10px] whitespace-nowrap shrink-0"
              >
                {gpsStatus === 'error' ? 'Retry' : 'Enable GPS'}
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
          title="My Location (Live GPS)"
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

      {/* Bottom Floating Compact Trip, Battery & Receipt Card */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 sm:right-auto sm:w-[372px] z-20 pb-safe">
        <div className="pointer-events-auto rounded-2xl liquid-glass-strong p-3 space-y-2.5 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-300 flex items-center justify-center shrink-0">
                <Navigation className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                  {toPoint ? toPoint.label : 'Rabbit Mobility Live Map'}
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
                        ? 'Acquiring high-accuracy GPS...'
                        : 'Tap GPS to use live location'}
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
              {/* Rabbit Mobility Tiers with Logical Cost & Battery Preview */}
              <div className="grid grid-cols-3 gap-1.5">
                {RABBIT_MOBILITY_TIERS.map((tier) => {
                  const active = selectedTier === tier.id;
                  const breakdown = routeData
                    ? computeTierBreakdown(
                        tier.id,
                        routeData.distanceMeters,
                        routeData.durationSeconds
                      )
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
                      <div className="text-[11px] font-semibold leading-tight flex items-center justify-between gap-1">
                        <span>{tier.name}</span>
                        {breakdown && (
                          <span className="text-[9px] font-mono-code opacity-75">
                            -{Math.round(breakdown.batteryUsedPct)}%
                          </span>
                        )}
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
                      {breakdown && (
                        <div className="text-[10px] font-semibold mt-0.5">
                          {breakdown.costEgp.toFixed(1)} EGP
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {routeLoading && (
                <div className="px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] flex items-center gap-2 text-[11px] text-neutral-600 dark:text-neutral-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-500" />
                  <span>Calculating route, fare &amp; battery consumption...</span>
                </div>
              )}

              {routeError && (
                <div className="px-3 py-2 rounded-xl bg-amber-500/15 text-[11px] text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{routeError}</span>
                </div>
              )}

              {activeReceipt && !routeLoading && (
                <div className="p-2.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] space-y-2">
                  {/* Distance, ETA, Battery row */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-800 dark:text-neutral-200 flex-wrap">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <RouteIcon className="w-3.5 h-3.5 text-purple-500" />
                      {activeReceipt.distanceKm.toFixed(2)} km
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Clock className="w-3.5 h-3.5 text-teal-500" />
                      {activeReceipt.durationMinutes} min
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
                      -{activeReceipt.batteryUsedPct.toFixed(1)}% ({activeReceipt.energyWh.toFixed(0)} Wh)
                    </span>
                  </div>

                  {/* Cost & Send Stylized Receipt Button */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
                        <span>Rabbit {activeReceipt.tierName}</span>
                        {activeReceipt.roundTripSafe && (
                          <ShieldCheck className="w-3 h-3 text-emerald-500" />
                        )}
                      </div>
                      <div className="font-display text-lg font-semibold leading-tight text-neutral-950 dark:text-white">
                        {activeReceipt.costEgp.toFixed(2)}{' '}
                        <span className="text-[11px] font-normal text-neutral-500 dark:text-neutral-400">
                          EGP
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSendRouteReceipt}
                      className="spring-tap min-h-[34px] px-3 py-1.5 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-[11px] font-semibold flex items-center gap-1.5 hover:opacity-90 whitespace-nowrap"
                    >
                      <ReceiptText className="w-3.5 h-3.5" />
                      <span>Send Route &amp; Receipt</span>
                    </button>
                  </div>
                </div>
              )}

              {!toPoint && !routeLoading && (
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400 px-0.5 leading-relaxed">
                  Enter <strong className="text-neutral-700 dark:text-neutral-200">From</strong> &amp; <strong className="text-neutral-700 dark:text-neutral-200">To</strong> above, or tap anywhere on the map to set the active point ({activeField === 'from' ? 'From' : 'To'}).
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
