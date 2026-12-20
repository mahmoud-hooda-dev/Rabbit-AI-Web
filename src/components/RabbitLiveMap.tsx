import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
  Box,
  ChevronDown,
  ChevronUp,
  Clock,
  Crosshair,
  Loader2,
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
import type { MapModeId, RabbitTierId, TripLocation } from '../types';
import {
  isQuotaExhaustedError,
  useAutocompleteSuggestions,
} from '../hooks/useAutocompleteSuggestions';

interface RabbitLiveMapProps {
  isOnline: boolean;
  isDark: boolean;
  languageCode: string;
  onSendTripToAI: (prompt: string) => void;
  onBackToChat: () => void;
}

interface RouteSummaryData {
  distanceMeters: number;
  durationMillis: number;
  staticDurationMillis?: number;
}

const DEFAULT_CENTER = { lat: 30.0444, lng: 31.2357 }; // Cairo, Egypt (Rabbit Mobility)
const DEMO_MAP_ID = 'DEMO_MAP_ID';

const MAP_MODES: Array<{ id: MapModeId; label: string }> = [
  { id: 'roadmap', label: 'Normal' },
  { id: 'satellite', label: 'Satellite' },
  { id: 'terrain', label: 'Terrain' },
  { id: 'hybrid', label: 'Hybrid' },
];

function formatDurationMinutes(ms: number): string {
  const totalMins = Math.max(1, Math.round(ms / 60000));
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function calculateCostEgp(durationMs: number, ratePerMin: number): number {
  const exactMinutes = Math.max(1, durationMs / 60000);
  return Number((exactMinutes * ratePerMin).toFixed(2));
}

async function reverseGeocodeViaProxy(
  lat: number,
  lng: number,
  languageCode: string
): Promise<string> {
  try {
    const res = await fetch(
      `/api/geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&lang=${encodeURIComponent(languageCode)}`
    );
    if (res.status === 429) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    }
    if (!res.ok) {
      return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    }
    const data = (await res.json()) as {
      address?: string;
      status?: string;
    };
    if (data.status === 'OVER_QUERY_LIMIT' || data.status === 'RESOURCE_EXHAUSTED') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    return data.address?.trim() || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

/* -------------------------------------------------------------------------- */
/* Offline Mode Trip Calculator                                                */
/* -------------------------------------------------------------------------- */

const OfflineTripCalculator: React.FC<{
  onBackToChat: () => void;
}> = ({ onBackToChat }) => {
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
            <div>No live traffic</div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Map Camera / 3D / Zoom Controller                                           */
/* -------------------------------------------------------------------------- */

const MapCameraController: React.FC<{
  mapMode: MapModeId;
  is3D: boolean;
  heading: number;
  focusTarget: { lat: number; lng: number; zoom?: number; seq: number } | null;
}> = ({ mapMode, is3D, heading, focusTarget }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.setMapTypeId(mapMode);
  }, [map, mapMode]);

  useEffect(() => {
    if (!map) return;
    try {
      map.setTilt(is3D ? 45 : 0);
      map.setHeading(is3D ? heading : 0);
    } catch {
      // Some raster zoom levels gracefully ignore tilt/heading until zoomed in
    }
  }, [map, is3D, heading]);

  useEffect(() => {
    if (!map || !focusTarget) return;
    map.panTo({ lat: focusTarget.lat, lng: focusTarget.lng });
    if (focusTarget.zoom != null) {
      map.setZoom(focusTarget.zoom);
    }
    if (is3D) {
      try {
        map.setTilt(45);
        map.setHeading(heading);
      } catch {
        // ignore if unsupported at current zoom
      }
    }
  }, [map, focusTarget, is3D, heading]);

  return null;
};

/* -------------------------------------------------------------------------- */
/* Traffic-Aware Route Renderer (Modern Routes Library)                        */
/* -------------------------------------------------------------------------- */

const TrafficRouteLayer: React.FC<{
  origin: TripLocation | null;
  destination: TripLocation | null;
  onRouteLoading: (loading: boolean) => void;
  onRouteResult: (summary: RouteSummaryData | null, error: string | null) => void;
}> = ({ origin, destination, onRouteLoading, onRouteResult }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const onRouteLoadingRef = useRef(onRouteLoading);
  const onRouteResultRef = useRef(onRouteResult);

  useEffect(() => {
    onRouteLoadingRef.current = onRouteLoading;
    onRouteResultRef.current = onRouteResult;
  });

  const originKey = origin ? `${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}` : '';
  const destinationKey = destination
    ? `${destination.lat.toFixed(6)},${destination.lng.toFixed(6)}`
    : '';

  useEffect(() => {
    if (!originKey || !destinationKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      onRouteLoadingRef.current(false);
      onRouteResultRef.current(null, null);
      return;
    }

    if (!routesLib || !map || !origin || !destination) return;

    const requestKey = `${originKey}->${destinationKey}:DRIVING_TRAFFIC`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    lastFetchedKeyRef.current = requestKey;

    onRouteLoadingRef.current(true);
    onRouteResultRef.current(null, null);

    const request: google.maps.routes.ComputeRoutesRequest = {
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: 'DRIVING',
      routingPreference: 'TRAFFIC_AWARE',
      extraComputations: ['TRAFFIC_ON_POLYLINE'],
      fields: [
        'path',
        'speedPaths',
        'distanceMeters',
        'durationMillis',
        'staticDurationMillis',
        'viewport',
        'legs',
      ],
    };

    routesLib.Route.computeRoutes(request)
      .then(({ routes }) => {
        if (cancelled) return;
        onRouteLoadingRef.current(false);
        const primaryRoute = routes?.[0];
        if (!primaryRoute) {
          onRouteResultRef.current(null, 'No driving route found between these points.');
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          const currentOpts = {
            strokeWeight: 5,
            strokeOpacity: 0.92,
          };
          polyline.setOptions(
            polyline.get('strokeColor')
              ? currentOpts
              : { ...currentOpts, strokeColor: '#14b8a6' }
          );
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, {
            top: 90,
            right: 40,
            bottom: 240,
            left: 40,
          });
        }

        onRouteResultRef.current(
          {
            distanceMeters: primaryRoute.distanceMeters ?? 0,
            durationMillis: primaryRoute.durationMillis ?? 0,
            staticDurationMillis: primaryRoute.staticDurationMillis ?? undefined,
          },
          null
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        onRouteLoadingRef.current(false);
        if (isQuotaExhaustedError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteResultRef.current(
          null,
          err instanceof Error
            ? err.message
            : 'Unable to calculate live traffic route right now.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey, origin, destination]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

/* -------------------------------------------------------------------------- */
/* Autocomplete Place Input                                                    */
/* -------------------------------------------------------------------------- */

const PlaceAutocompleteInput: React.FC<{
  label: string;
  placeholder: string;
  value: string;
  activeTarget: boolean;
  onFocusTarget: () => void;
  onValueChange: (val: string) => void;
  onSelectPlace: (loc: TripLocation) => void;
  onClear: () => void;
  pinColorClass: string;
  languageCode: string;
  biasCenter: { lat: number; lng: number };
  trailingAction?: React.ReactNode;
}> = ({
  label,
  placeholder,
  value,
  activeTarget,
  onFocusTarget,
  onValueChange,
  onSelectPlace,
  onClear,
  pinColorClass,
  languageCode,
  biasCenter,
  trailingAction,
}) => {
  const placesLib = useMapsLibrary('places');
  const [isOpen, setIsOpen] = useState(false);
  const [resolving, setResolving] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(
      value,
      {
        language: languageCode,
        region: 'EG',
        locationBias: { center: biasCenter, radius: 45000 },
      },
      isOpen
    );

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const pred = suggestion.placePrediction;
      const place = pred.toPlace();
      setResolving(true);
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
        });
        if (place.location) {
          const lat = place.location.lat();
          const lng = place.location.lng();
          const display =
            place.displayName ||
            place.formattedAddress ||
            pred.text?.text ||
            `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
          onSelectPlace({
            label: display,
            lat,
            lng,
            placeId: pred.placeId,
          });
          setIsOpen(false);
          resetSession();
        }
      } catch (err: unknown) {
        if (isQuotaExhaustedError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      } finally {
        setResolving(false);
      }
    },
    [placesLib, onSelectPlace, resetSession]
  );

  return (
    <div ref={containerRef} className="relative">
      <div
        className={`flex items-center gap-2 rounded-xl px-2.5 min-h-[36px] transition-colors ${
          activeTarget
            ? 'bg-white/85 dark:bg-white/[0.12] ring-1 ring-teal-500/60'
            : 'bg-black/[0.05] dark:bg-white/[0.07]'
        }`}
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${pinColorClass}`} />
        <input
          type="text"
          value={value}
          onFocus={() => {
            onFocusTarget();
            setIsOpen(true);
          }}
          onChange={(e) => {
            onValueChange(e.target.value);
            setIsOpen(true);
          }}
          placeholder={placeholder}
          aria-label={label}
          className="flex-1 min-w-0 bg-transparent text-xs text-neutral-950 dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none"
        />
        {(isLoading || resolving) && (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-400 shrink-0" />
        )}
        {value && !isLoading && !resolving && (
          <button
            type="button"
            onClick={() => {
              onClear();
              resetSession();
            }}
            aria-label={`Clear ${label}`}
            className="text-neutral-400 hover:text-neutral-700 dark:hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        {trailingAction}
      </div>

      {isOpen && (suggestions.length > 0 || error) && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-40 rounded-2xl liquid-glass-strong overflow-hidden max-h-48 overflow-y-auto shadow-xl">
          {error ? (
            <div className="px-3 py-2 text-[11px] flex items-center justify-between gap-2 text-neutral-700 dark:text-neutral-200">
              <span>Couldn&apos;t load place suggestions.</span>
              <button
                type="button"
                onClick={retry}
                className="font-semibold underline text-teal-600 dark:text-teal-400 shrink-0"
              >
                Retry
              </button>
            </div>
          ) : (
            suggestions.map((suggestion) => {
              const pred = suggestion.placePrediction;
              if (!pred) return null;
              const mainText = pred.mainText?.text || pred.text?.text || '';
              const secondaryText = pred.secondaryText?.text || '';
              return (
                <button
                  key={pred.placeId || pred.text?.text}
                  type="button"
                  onClick={() => void handleSelectSuggestion(suggestion)}
                  className="w-full px-3 py-2 text-left flex items-start gap-2 hover:bg-black/[0.06] dark:hover:bg-white/[0.10] border-b border-black/[0.04] dark:border-white/[0.06] last:border-none"
                >
                  <MapPin className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-neutral-950 dark:text-white truncate">
                      {mainText}
                    </div>
                    {secondaryText && (
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                        {secondaryText}
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Map Controls Overlay (Zoom + 3D Rotate)                                     */
/* -------------------------------------------------------------------------- */

const MapQuickButtons: React.FC<{
  is3D: boolean;
  onToggle3D: () => void;
  onRotate: () => void;
  onLocateUser: () => void;
  locating: boolean;
}> = ({ is3D, onToggle3D, onRotate, onLocateUser, locating }) => {
  const map = useMap();

  return (
    <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5">
      <button
        type="button"
        onClick={onLocateUser}
        disabled={locating}
        title="Use my real location"
        aria-label="Use my real location"
        className="spring-tap w-9 h-9 rounded-xl liquid-glass-strong flex items-center justify-center text-neutral-900 dark:text-white hover:opacity-90 disabled:opacity-60"
      >
        {locating ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Crosshair className="w-4 h-4" />
        )}
      </button>

      <button
        type="button"
        onClick={onToggle3D}
        title="Toggle 3D view"
        aria-label="Toggle 3D view"
        className={`spring-tap w-9 h-9 rounded-xl flex items-center justify-center text-[11px] font-bold ${
          is3D
            ? 'bg-neutral-900 text-white dark:bg-white dark:text-black shadow-md'
            : 'liquid-glass-strong text-neutral-900 dark:text-white'
        }`}
      >
        3D
      </button>

      {is3D && (
        <button
          type="button"
          onClick={onRotate}
          title="Rotate 3D camera"
          aria-label="Rotate 3D camera"
          className="spring-tap w-9 h-9 rounded-xl liquid-glass-strong flex items-center justify-center text-neutral-900 dark:text-white hover:opacity-90"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
      )}

      <div className="flex flex-col rounded-xl liquid-glass-strong overflow-hidden">
        <button
          type="button"
          onClick={() => map && map.setZoom((map.getZoom() ?? 12) + 1)}
          aria-label="Zoom in"
          className="spring-tap w-9 h-8 flex items-center justify-center text-neutral-900 dark:text-white border-b border-black/[0.06] dark:border-white/[0.08]"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => map && map.setZoom((map.getZoom() ?? 12) - 1)}
          aria-label="Zoom out"
          className="spring-tap w-9 h-8 flex items-center justify-center text-neutral-900 dark:text-white"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Inner Interactive Live Map                                                  */
/* -------------------------------------------------------------------------- */

const RabbitLiveMapInner: React.FC<{
  isDark: boolean;
  languageCode: string;
  onSendTripToAI: (prompt: string) => void;
}> = ({ isDark, languageCode, onSendTripToAI }) => {
  const [mapMode, setMapMode] = useState<MapModeId>('roadmap');
  const [is3D, setIs3D] = useState(false);
  const [heading, setHeading] = useState(35);

  const [origin, setOrigin] = useState<TripLocation | null>(null);
  const [destination, setDestination] = useState<TripLocation | null>(null);
  const [originInput, setOriginInput] = useState('');
  const [destinationInput, setDestinationInput] = useState('');
  const [pickingTarget, setPickingTarget] = useState<'origin' | 'destination'>('origin');

  const [selectedTier, setSelectedTier] = useState<RabbitTierId>('standard');
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeSummary, setRouteSummary] = useState<RouteSummaryData | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [userPosition, setUserPosition] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [focusTarget, setFocusTarget] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    seq: number;
  } | null>(null);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  const biasCenter = useMemo(
    () => userPosition ?? (origin ? { lat: origin.lat, lng: origin.lng } : DEFAULT_CENTER),
    [userPosition, origin]
  );

  const focusOn = useCallback((lat: number, lng: number, zoom?: number) => {
    setFocusTarget({ lat, lng, zoom, seq: Date.now() });
  }, []);

  const handleUseRealLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError('Location services are not supported in this browser.');
      return;
    }
    setLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserPosition({ lat, lng });
        focusOn(lat, lng, 15);
        const label = await reverseGeocodeViaProxy(lat, lng, languageCode);
        const loc: TripLocation = { label, lat, lng };
        setOrigin(loc);
        setOriginInput(label);
        setPickingTarget('destination');
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError('Location permission denied. Search or tap the map instead.');
        } else {
          setGeoError('Could not detect your GPS location right now.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, [focusOn, languageCode]);

  const handleMapClick = useCallback(
    async (e: MapMouseEvent) => {
      const latLng = e.detail.latLng;
      if (!latLng) return;
      const { lat, lng } = latLng;

      const tempLabel = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      const target = pickingTarget;
      const placeTemp: TripLocation = { label: tempLabel, lat, lng };

      if (target === 'origin') {
        setOrigin(placeTemp);
        setOriginInput(tempLabel);
        setPickingTarget('destination');
      } else {
        setDestination(placeTemp);
        setDestinationInput(tempLabel);
      }

      const resolved = await reverseGeocodeViaProxy(lat, lng, languageCode);
      const updated: TripLocation = { label: resolved, lat, lng };
      if (target === 'origin') {
        setOrigin((prev) =>
          prev && prev.lat === lat && prev.lng === lng ? updated : prev
        );
        setOriginInput((prev) => (prev === tempLabel ? resolved : prev));
      } else {
        setDestination((prev) =>
          prev && prev.lat === lat && prev.lng === lng ? updated : prev
        );
        setDestinationInput((prev) => (prev === tempLabel ? resolved : prev));
      }
    },
    [pickingTarget, languageCode]
  );

  const handleSwapEndpoints = () => {
    setOrigin(destination);
    setDestination(origin);
    setOriginInput(destinationInput);
    setDestinationInput(originInput);
  };

  const activeTier =
    RABBIT_MOBILITY_TIERS.find((t) => t.id === selectedTier) ??
    RABBIT_MOBILITY_TIERS[0];

  const estimatedCostEgp = routeSummary
    ? calculateCostEgp(routeSummary.durationMillis, activeTier.ratePerMin)
    : null;

  const trafficDelayMins =
    routeSummary?.staticDurationMillis != null
      ? Math.round((routeSummary.durationMillis - routeSummary.staticDurationMillis) / 60000)
      : 0;

  const handleAskRabbitAI = () => {
    if (!origin || !destination || !routeSummary || estimatedCostEgp === null) return;
    const prompt = [
      'Rabbit Mobility Trip Estimate:',
      `- Pickup: ${origin.label}`,
      `- Destination: ${destination.label}`,
      `- Distance: ${formatDistance(routeSummary.distanceMeters)}`,
      `- Live traffic ETA: ${formatDurationMinutes(routeSummary.durationMillis)}${
        trafficDelayMins > 1 ? ` (+${trafficDelayMins} min traffic delay)` : ''
      }`,
      `- Selected tier: ${activeTier.name} (${activeTier.ratePerMin} EGP/min)`,
      `- Estimated cost: ${estimatedCostEgp.toFixed(2)} EGP`,
      '',
      'Please summarize this trip, compare Standard (3 EGP/min), Pro (3.35 EGP/min), and Ultra (3.95 EGP/min), and give quick arrival tips.',
    ].join('\n');
    onSendTripToAI(prompt);
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      <GoogleMap
        mapId={DEMO_MAP_ID}
        defaultCenter={DEFAULT_CENTER}
        defaultZoom={12}
        mapTypeId={mapMode}
        tilt={is3D ? 45 : 0}
        heading={is3D ? heading : 0}
        colorScheme={isDark ? 'DARK' : 'LIGHT'}
        gestureHandling="greedy"
        disableDefaultUI
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onClick={(e) => void handleMapClick(e)}
        className="w-full h-full"
      >
        <MapCameraController
          mapMode={mapMode}
          is3D={is3D}
          heading={heading}
          focusTarget={focusTarget}
        />

        <TrafficRouteLayer
          origin={origin}
          destination={destination}
          onRouteLoading={setRouteLoading}
          onRouteResult={(summary, error) => {
            setRouteSummary(summary);
            setRouteError(error);
          }}
        />

        {userPosition && (
          <AdvancedMarker position={userPosition} title="Your current location">
            <div className="w-3.5 h-3.5 rounded-full bg-sky-500 ring-4 ring-sky-400/35 border-2 border-white shadow-md" />
          </AdvancedMarker>
        )}

        {origin && (
          <AdvancedMarker
            position={{ lat: origin.lat, lng: origin.lng }}
            title={`Pickup: ${origin.label}`}
          >
            <Pin background="#14b8a6" borderColor="#0f766e" glyphColor="#ffffff" />
          </AdvancedMarker>
        )}

        {destination && (
          <AdvancedMarker
            position={{ lat: destination.lat, lng: destination.lng }}
            title={`Destination: ${destination.label}`}
          >
            <Pin background="#a855f7" borderColor="#7e22ce" glyphColor="#ffffff" />
          </AdvancedMarker>
        )}
      </GoogleMap>

      {/* Top Map Mode Switcher + 3D Toggle */}
      <div className="pointer-events-none absolute top-14 left-3 right-3 z-20 flex items-center justify-center sm:justify-start">
        <div className="pointer-events-auto inline-flex items-center gap-0.5 p-1 rounded-2xl liquid-glass-strong max-w-full overflow-x-auto">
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
          <span className="w-px h-4 bg-black/10 dark:bg-white/15 mx-0.5 shrink-0" />
          <button
            type="button"
            onClick={() => setIs3D((prev) => !prev)}
            className={`spring-tap min-h-[28px] px-2.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap ${
              is3D
                ? 'bg-teal-500 text-white'
                : 'text-neutral-700 dark:text-neutral-300 hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <Box className="w-3 h-3" />
            <span>3D</span>
          </button>
        </div>
      </div>

      {/* Right Map Quick Controls */}
      <MapQuickButtons
        is3D={is3D}
        onToggle3D={() => setIs3D((prev) => !prev)}
        onRotate={() => setHeading((h) => (h + 45) % 360)}
        onLocateUser={handleUseRealLocation}
        locating={locating}
      />

      {/* Compact Liquid Glass Trip Planner & Cost Card */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 sm:right-auto sm:w-[360px] z-20 pb-safe">
        <div className="pointer-events-auto rounded-2xl liquid-glass-strong p-3 space-y-2.5 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-300 flex items-center justify-center shrink-0">
                <Navigation className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                  Rabbit Mobility Live Map
                </div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                  {pickingTarget === 'origin'
                    ? 'Search or tap map for Pickup'
                    : 'Search or tap map for Destination'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPanelCollapsed((c) => !c)}
              aria-label={panelCollapsed ? 'Expand trip card' : 'Minimize trip card'}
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
              <div className="space-y-1.5">
                <PlaceAutocompleteInput
                  label="Pickup location"
                  placeholder="Search pickup location..."
                  value={originInput}
                  activeTarget={pickingTarget === 'origin'}
                  onFocusTarget={() => setPickingTarget('origin')}
                  onValueChange={(val) => {
                    setOriginInput(val);
                    if (!val) setOrigin(null);
                  }}
                  onSelectPlace={(loc) => {
                    setOrigin(loc);
                    setOriginInput(loc.label);
                    focusOn(loc.lat, loc.lng, 15);
                    setPickingTarget('destination');
                  }}
                  onClear={() => {
                    setOrigin(null);
                    setOriginInput('');
                    setPickingTarget('origin');
                  }}
                  pinColorClass="bg-teal-500"
                  languageCode={languageCode}
                  biasCenter={biasCenter}
                  trailingAction={
                    <button
                      type="button"
                      onClick={handleUseRealLocation}
                      disabled={locating}
                      title="Use current GPS location"
                      aria-label="Use current GPS location"
                      className="spring-tap p-1 rounded-lg text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 shrink-0"
                    >
                      {locating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Crosshair className="w-3.5 h-3.5" />
                      )}
                    </button>
                  }
                />

                <PlaceAutocompleteInput
                  label="Destination"
                  placeholder="Search destination..."
                  value={destinationInput}
                  activeTarget={pickingTarget === 'destination'}
                  onFocusTarget={() => setPickingTarget('destination')}
                  onValueChange={(val) => {
                    setDestinationInput(val);
                    if (!val) setDestination(null);
                  }}
                  onSelectPlace={(loc) => {
                    setDestination(loc);
                    setDestinationInput(loc.label);
                    focusOn(loc.lat, loc.lng, 14);
                  }}
                  onClear={() => {
                    setDestination(null);
                    setDestinationInput('');
                    setPickingTarget('destination');
                  }}
                  pinColorClass="bg-purple-500"
                  languageCode={languageCode}
                  biasCenter={biasCenter}
                  trailingAction={
                    origin || destination ? (
                      <button
                        type="button"
                        onClick={handleSwapEndpoints}
                        title="Swap pickup and destination"
                        aria-label="Swap pickup and destination"
                        className="spring-tap p-1 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white shrink-0"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5" />
                      </button>
                    ) : null
                  }
                />
              </div>

              {geoError && (
                <div className="text-[11px] px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{geoError}</span>
                </div>
              )}

              {/* Rabbit Mobility Tiers */}
              <div className="grid grid-cols-3 gap-1.5">
                {RABBIT_MOBILITY_TIERS.map((tier) => {
                  const active = selectedTier === tier.id;
                  const tierCost = routeSummary
                    ? calculateCostEgp(routeSummary.durationMillis, tier.ratePerMin)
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

              {/* Live Route Summary */}
              {routeLoading && (
                <div className="px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] flex items-center gap-2 text-[11px] text-neutral-600 dark:text-neutral-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-500" />
                  <span>Calculating live traffic route...</span>
                </div>
              )}

              {routeError && (
                <div className="px-3 py-2 rounded-xl bg-amber-500/15 text-[11px] text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{routeError}</span>
                </div>
              )}

              {routeSummary && estimatedCostEgp !== null && !routeLoading && (
                <div className="p-2.5 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 text-[11px] text-neutral-700 dark:text-neutral-300">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3 text-teal-500" />
                        {formatDurationMinutes(routeSummary.durationMillis)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <RouteIcon className="w-3 h-3 text-purple-500" />
                        {formatDistance(routeSummary.distanceMeters)}
                      </span>
                    </div>
                    <span className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                      {trafficDelayMins > 1
                        ? `+${trafficDelayMins}m traffic`
                        : 'Live traffic'}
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

              {!origin && !destination && !routeLoading && !routeError && (
                <div className="flex items-center gap-1.5 text-[10px] text-neutral-500 dark:text-neutral-400 px-0.5">
                  <Search className="w-3 h-3 shrink-0" />
                  <span>
                    Pick real locations above or tap the map to calculate ride time &amp; cost.
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Public Export                                                               */
/* -------------------------------------------------------------------------- */

export const RabbitLiveMap: React.FC<RabbitLiveMapProps> = ({
  isOnline,
  isDark,
  languageCode,
  onSendTripToAI,
  onBackToChat,
}) => {
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!isOnline) {
    return <OfflineTripCalculator onBackToChat={onBackToChat} />;
  }

  if (!mapsApiKey || !mapsApiKey.trim()) {
    return (
      <div className="w-full h-full flex items-center justify-center p-4 pt-16">
        <div className="max-w-sm rounded-3xl liquid-glass-strong p-5 text-center space-y-3">
          <div className="w-10 h-10 mx-auto rounded-2xl bg-black/[0.06] dark:bg-white/[0.09] flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <h2 className="font-display text-base font-semibold">
            Google Maps Key Needed
          </h2>
          <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Configure <span className="font-mono-code">VITE_GOOGLE_MAPS_API_KEY</span> in
            your environment to activate live Google Maps, traffic ETAs, and place search.
          </p>
          <button
            type="button"
            onClick={onBackToChat}
            className="spring-tap min-h-[36px] px-4 rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-black text-xs font-medium"
          >
            Back to Chat
          </button>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={mapsApiKey} language={languageCode} region="EG">
      <RabbitLiveMapInner
        isDark={isDark}
        languageCode={languageCode}
        onSendTripToAI={onSendTripToAI}
        />
    </APIProvider>
  );
};
