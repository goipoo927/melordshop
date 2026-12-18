import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bike,
  Car,
  Compass,
  ExternalLink,
  Footprints,
  Layers,
  LocateFixed,
  MapPin,
  Minus,
  Move,
  Navigation,
  PersonStanding,
  Plus,
  Ruler,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';

interface WorldMapExplorerToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
}

interface LandmarkItem {
  pageid: number;
  title: string;
  distMeters: number;
  lat: number;
  lng: number;
  extract: string;
  thumbnailUrl?: string;
  wikiUrl: string;
}

interface GeoExploreResponse {
  lat: number;
  lng: number;
  placeName: string;
  landmarks: LandmarkItem[];
}

interface GeoGuideResponse {
  regionTitle: string;
  culturalSummary: string;
  walkingHighlights: string[];
  localTip: string;
  error?: string;
}

interface RouteResponse {
  origin: { lat: number; lng: number; label: string };
  destination: { lat: number; lng: number; label: string };
  profile: string;
  distanceKm: number;
  durationMin: number;
  coordinates: Array<{ lat: number; lng: number }>;
  steps: string[];
}

interface PoiItem {
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
}

type MapLayer = 'street' | 'satellite' | 'terrain';
type InteractionMode = 'pan' | 'explorer' | 'pin' | 'measure';

function latLngToTileXY(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const x = ((lng + 180) / 360) * n;
  const latRad = (clampedLat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

function tileXYToLatLng(tx: number, ty: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const wrappedX = ((tx % n) + n) % n;
  const clampedY = Math.max(0.01, Math.min(n - 0.01, ty));
  const lng = (wrappedX / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * clampedY) / n)));
  const lat = (latRad * 180) / Math.PI;
  return { lat, lng };
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function getTileUrl(layer: MapLayer, z: number, x: number, y: number): string {
  if (layer === 'satellite') {
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  }
  if (layer === 'terrain') {
    return `https://tile.opentopomap.org/${z}/${x}/${y}.png`;
  }
  return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
}

const FAMOUS_HUBS = [
  { label: 'Samarkand', lat: 39.6542, lng: 66.9597 },
  { label: 'Tashkent', lat: 41.2995, lng: 69.2401 },
  { label: 'Tokyo', lat: 35.6595, lng: 139.7004 },
  { label: 'Paris', lat: 48.8584, lng: 2.2945 },
  { label: 'New York', lat: 40.758, lng: -73.9855 },
  { label: 'London', lat: 51.5007, lng: -0.1246 },
];

const POI_CATEGORIES = [
  { id: 'metro', label: 'Metro' },
  { id: 'cafe', label: 'Cafes' },
  { id: 'park', label: 'Parks' },
  { id: 'museum', label: 'Museums' },
  { id: 'hospital', label: 'Hospitals' },
];

export const WorldMapExplorerTool: React.FC<WorldMapExplorerToolProps> = ({ variant, onSaveCreation }) => {
  const isDark = variant === 'midnight';
  const [searchText, setSearchText] = useState('');
  const [lat, setLat] = useState(41.2995);
  const [lng, setLng] = useState(69.2401);
  const [zoom, setZoom] = useState(14);
  const [layer, setLayer] = useState<MapLayer>('street');
  const [mode, setMode] = useState<InteractionMode>('pan');
  const [placeLabel, setPlaceLabel] = useState('Tashkent, Uzbekistan');
  const [landmarks, setLandmarks] = useState<LandmarkItem[]>([]);
  const [selectedLandmark, setSelectedLandmark] = useState<LandmarkItem | null>(null);
  const [customPins, setCustomPins] = useState<Array<{ id: string; lat: number; lng: number }>>([]);
  const [measurePoints, setMeasurePoints] = useState<Array<{ lat: number; lng: number }>>([]);
  const [explorerSpot, setExplorerSpot] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [loadingGeo, setLoadingGeo] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoStatus, setGeoStatus] = useState<'requesting' | 'gps' | 'ip' | 'fallback'>('requesting');
  const [guideData, setGuideData] = useState<GeoGuideResponse | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);
  const [failedThumbId, setFailedThumbId] = useState<number | null>(null);

  // Route planner state
  const [routeFrom, setRouteFrom] = useState('Tashkent');
  const [routeTo, setRouteTo] = useState('Samarkand');
  const [routeMode, setRouteMode] = useState<'driving' | 'walking' | 'cycling'>('driving');
  const [routeData, setRouteData] = useState<RouteResponse | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Quick POIs state
  const [activePoiCat, setActivePoiCat] = useState<string | null>(null);
  const [pois, setPois] = useState<PoiItem[]>([]);

  const [panDelta, setPanDelta] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; moved: number }>({
    active: false,
    startX: 0,
    startY: 0,
    moved: 0,
  });

  const exploreCoordinates = useCallback(async (nextLat: number, nextLng: number, queryOverride?: string) => {
    setLoadingGeo(true);
    setGeoError(null);
    setGuideData(null);
    try {
      const params = queryOverride
        ? `q=${encodeURIComponent(queryOverride)}`
        : `lat=${nextLat.toFixed(5)}&lng=${nextLng.toFixed(5)}`;
      const res = await fetch(`/api/geo/explore?${params}`);
      const data = (await res.json()) as Partial<GeoExploreResponse> & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not load map location.');
      if (typeof data.lat === 'number' && typeof data.lng === 'number') {
        setLat(data.lat);
        setLng(data.lng);
      }
      if (data.placeName) setPlaceLabel(data.placeName);
      const nextLandmarks = Array.isArray(data.landmarks) ? data.landmarks : [];
      setLandmarks(nextLandmarks);
      setSelectedLandmark(nextLandmarks[0] ?? null);
      setFailedThumbId(null);
      return data;
    } catch (err) {
      setGeoError(err instanceof Error ? err.message : 'Location lookup failed.');
      return null;
    } finally {
      setLoadingGeo(false);
    }
  }, []);

  const locateMyGps = useCallback(async (silent = false) => {
    setGeoError(null);
    setGeoStatus('requesting');

    const runFallback = async () => {
      try {
        const res = await fetch('/api/geo/locate');
        const d = (await res.json()) as { lat: number; lng: number; placeName: string; source?: string };
        const useLat = typeof d.lat === 'number' ? d.lat : 41.2995;
        const useLng = typeof d.lng === 'number' ? d.lng : 69.2401;
        setZoom(13);
        setLat(useLat);
        setLng(useLng);
        setPlaceLabel(d.placeName || 'Tashkent, Uzbekistan');
        setRouteFrom(`${useLat.toFixed(4)},${useLng.toFixed(4)}`);
        setGeoStatus(d.source === 'ip' ? 'ip' : 'fallback');
        await exploreCoordinates(useLat, useLng);
      } catch {
        setGeoStatus('fallback');
        setLat(41.2995);
        setLng(69.2401);
        setPlaceLabel('Tashkent, Uzbekistan (Default)');
        if (!silent) setGeoError('GPS permission unavailable — showing Tashkent, Uzbekistan.');
        await exploreCoordinates(41.2995, 69.2401);
      }
    };

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      await runFallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoStatus('gps');
        setZoom(15);
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setRouteFrom(`${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`);
        void exploreCoordinates(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        void runFallback();
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  }, [exploreCoordinates]);

  useEffect(() => {
    void locateMyGps(true);
  }, [locateMyGps]);

  const askCulturalGuide = async () => {
    if (guideLoading) return;
    setGuideLoading(true);
    try {
      const res = await fetch('/api/geo/guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat,
          lng,
          placeName: placeLabel,
          landmarks: landmarks.slice(0, 6).map((l) => l.title),
        }),
      });
      const data = (await res.json()) as GeoGuideResponse;
      setGuideData(data);
      onSaveCreation?.(`Map Guide: ${placeLabel}`, data.culturalSummary?.slice(0, 120) || placeLabel);
    } catch {
      setGuideData({
        regionTitle: placeLabel,
        culturalSummary: 'Could not reach AI cultural guide right now.',
        walkingHighlights: [],
        localTip: '',
        error: 'Request interrupted.',
      });
    } finally {
      setGuideLoading(false);
    }
  };

  const calculateRoute = async (overrideTo?: string) => {
    const fromQ = routeFrom.trim();
    const toQ = (overrideTo ?? routeTo).trim();
    if (!fromQ || !toQ || routeLoading) return;
    setRouteLoading(true);
    setRouteError(null);
    try {
      const res = await fetch(
        `/api/geo/route?from=${encodeURIComponent(fromQ)}&to=${encodeURIComponent(toQ)}&mode=${encodeURIComponent(routeMode)}`
      );
      const d = (await res.json()) as Partial<RouteResponse> & { error?: string };
      if (!res.ok || !d.coordinates?.length) {
        throw new Error(d.error || 'Could not calculate route.');
      }
      setRouteData(d as RouteResponse);
      const mid = d.coordinates[Math.floor(d.coordinates.length / 2)];
      if (mid) {
        setLat(mid.lat);
        setLng(mid.lng);
        const distKm = d.distanceKm ?? 0;
        if (distKm > 80) setZoom(7);
        else if (distKm > 15) setZoom(11);
        else setZoom(13);
      }
      onSaveCreation?.(`Route: ${fromQ} → ${toQ}`, `${d.distanceKm} km · ${d.durationMin} min (${routeMode})`);
    } catch (err) {
      setRouteError(err instanceof Error ? err.message : 'Route lookup failed.');
    } finally {
      setRouteLoading(false);
    }
  };

  const togglePoiCategory = async (cat: string) => {
    if (activePoiCat === cat) {
      setActivePoiCat(null);
      setPois([]);
      return;
    }
    setActivePoiCat(cat);
    try {
      const res = await fetch(`/api/geo/pois?category=${encodeURIComponent(cat)}&lat=${lat}&lng=${lng}`);
      const d = (await res.json()) as { pois?: PoiItem[] };
      setPois(Array.isArray(d.pois) ? d.pois : []);
    } catch {
      setPois([]);
    }
  };

  const centerTile = latLngToTileXY(lat, lng, zoom);
  const baseTileX = Math.floor(centerTile.x);
  const baseTileY = Math.floor(centerTile.y);
  const fracX = (centerTile.x - baseTileX) * 256;
  const fracY = (centerTile.y - baseTileY) * 256;

  // Coarser background tile (zoom - 2) acts as instant non-flickering underlay while tiles pan/zoom
  const coarseZoom = Math.max(2, zoom - 2);
  const coarseTile = latLngToTileXY(lat, lng, coarseZoom);
  const coarseBaseX = Math.floor(coarseTile.x);
  const coarseBaseY = Math.floor(coarseTile.y);
  const coarseScale = Math.pow(2, zoom - coarseZoom);
  const coarseTilePx = 256 * coarseScale;
  const coarseFracX = (coarseTile.x - coarseBaseX) * coarseTilePx;
  const coarseFracY = (coarseTile.y - coarseBaseY) * coarseTilePx;

  const projectPixelOffset = (itemLat: number, itemLng: number) => {
    const pt = latLngToTileXY(itemLat, itemLng, zoom);
    return {
      dx: (pt.x - centerTile.x) * 256,
      dy: (pt.y - centerTile.y) * 256,
    };
  };

  const totalMeasureKm = measurePoints.reduce((acc, pt, idx) => {
    if (idx === 0) return 0;
    return acc + haversineKm(measurePoints[idx - 1], pt);
  }, 0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, moved: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.moved = Math.hypot(dx, dy);
    setPanDelta({ x: dx, y: dy });
  };

  const handlePointerUp = async (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const { moved } = dragRef.current;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.active = false;
    setPanDelta({ x: 0, y: 0 });

    if (moved >= 6) {
      const next = tileXYToLatLng(centerTile.x - dx / 256, centerTile.y - dy / 256, zoom);
      setLat(next.lat);
      setLng(next.lng);
      void exploreCoordinates(next.lat, next.lng);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickDx = e.clientX - (rect.left + rect.width / 2);
      const clickDy = e.clientY - (rect.top + rect.height / 2);
      const target = tileXYToLatLng(centerTile.x + clickDx / 256, centerTile.y + clickDy / 256, zoom);

      if (mode === 'explorer') {
        setExplorerSpot({ lat: target.lat, lng: target.lng, address: 'Loading street panorama...' });
        const d = await exploreCoordinates(target.lat, target.lng);
        setExplorerSpot({
          lat: target.lat,
          lng: target.lng,
          address: d?.placeName || `${target.lat.toFixed(4)}, ${target.lng.toFixed(4)}`,
        });
      } else if (mode === 'pin') {
        setCustomPins((prev) => [...prev.slice(-14), { id: `${Date.now()}`, lat: target.lat, lng: target.lng }]);
        setLat(target.lat);
        setLng(target.lng);
        void exploreCoordinates(target.lat, target.lng);
      } else if (mode === 'measure') {
        setMeasurePoints((prev) => [...prev, { lat: target.lat, lng: target.lng }]);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.deltaY < 0) setZoom((z) => Math.min(18, z + 1));
    else if (e.deltaY > 0) setZoom((z) => Math.max(3, z - 1));
  };

  return (
    <div className="space-y-4">
      {/* Top Search & Quick Hubs */}
      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchText.trim()) void exploreCoordinates(lat, lng, searchText.trim());
          }}
          className="flex flex-1 min-w-[240px] gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search any city, street, metro, or landmark..."
              className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border outline-none ${
                isDark ? 'bg-[#0C0C10] border-neutral-800 text-white' : 'bg-white border-stone-300 text-stone-900'
              }`}
            />
          </div>
          <button
            type="submit"
            disabled={loadingGeo}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-orange-500 text-neutral-950 hover:bg-emerald-400 cursor-pointer disabled:opacity-50"
          >
            {loadingGeo ? 'Locating...' : 'Explore'}
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {FAMOUS_HUBS.map((hub) => (
            <button
              key={hub.label}
              type="button"
              onClick={() => {
                setZoom(14);
                setLat(hub.lat);
                setLng(hub.lng);
                void exploreCoordinates(hub.lat, hub.lng);
              }}
              className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border cursor-pointer ${
                isDark
                  ? 'bg-[#0C0C10] border-neutral-800 text-neutral-200 hover:border-orange-400'
                  : 'bg-white border-stone-200 text-stone-700 hover:border-orange-600'
              }`}
            >
              {hub.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clear Map Toolbar + Explorer ("Человечек") + Quick POI Chips */}
      <div
        className={`rounded-xl border px-3.5 py-2.5 space-y-2 ${
          isDark ? 'bg-[#09090D]/90 border-neutral-800 text-neutral-200' : 'bg-stone-100 border-stone-200 text-stone-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-orange-400 mr-1" />
            {(['street', 'satellite', 'terrain'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLayer(l)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                  layer === l
                    ? 'bg-orange-500 text-neutral-950 font-bold'
                    : isDark
                      ? 'bg-neutral-900 text-neutral-300 hover:text-white'
                      : 'bg-white text-stone-700 border border-stone-200'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode('pan')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                mode === 'pan' ? 'bg-orange-500 text-neutral-950 font-bold' : isDark ? 'bg-neutral-900 text-neutral-300' : 'bg-white border border-stone-200'
              }`}
            >
              <Move className="w-3 h-3" /> Pan
            </button>
            <button
              type="button"
              onClick={() => setMode('explorer')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                mode === 'explorer'
                  ? 'bg-orange-500 text-neutral-950 font-bold'
                  : isDark
                    ? 'bg-neutral-900 text-orange-300'
                    : 'bg-white border border-stone-200 text-orange-700'
              }`}
            >
              <PersonStanding className="w-3.5 h-3.5" /> Explorer View
            </button>
            <button
              type="button"
              onClick={() => setMode('pin')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                mode === 'pin' ? 'bg-amber-400 text-neutral-950 font-bold' : isDark ? 'bg-neutral-900 text-neutral-300' : 'bg-white border border-stone-200'
              }`}
            >
              <MapPin className="w-3 h-3" /> Drop Pin
            </button>
            <button
              type="button"
              onClick={() => setMode('measure')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                mode === 'measure' ? 'bg-purple-400 text-neutral-950 font-bold' : isDark ? 'bg-neutral-900 text-neutral-300' : 'bg-white border border-stone-200'
              }`}
            >
              <Ruler className="w-3 h-3" /> Measure {measurePoints.length >= 2 ? `(${totalMeasureKm.toFixed(2)} km)` : ''}
            </button>
            {(measurePoints.length > 0 || customPins.length > 0 || explorerSpot || routeData) && (
              <button
                type="button"
                onClick={() => {
                  setMeasurePoints([]);
                  setCustomPins([]);
                  setExplorerSpot(null);
                  setRouteData(null);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => void locateMyGps(false)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                geoStatus === 'gps'
                  ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                  : isDark
                    ? 'bg-[#0C0C10] border-neutral-700 text-orange-300 hover:border-orange-400'
                    : 'bg-white border-stone-200 text-orange-700'
              }`}
            >
              <LocateFixed className="w-3 h-3" />
              {geoStatus === 'requesting'
                ? 'Locating...'
                : geoStatus === 'gps'
                  ? 'GPS Active'
                  : 'Use My GPS'}
            </button>
          </div>
        </div>

        {/* Yandex-style Quick POI Filter Bar + GPS Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-neutral-800/60">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold opacity-70 mr-1">Nearby POIs:</span>
            {POI_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => void togglePoiCategory(cat.id)}
                className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold border cursor-pointer ${
                  activePoiCat === cat.id
                    ? 'bg-orange-500 text-neutral-950 border-orange-400'
                    : isDark
                      ? 'bg-[#050507] border-neutral-700 text-neutral-300 hover:border-orange-400'
                      : 'bg-white border-stone-300 text-stone-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <span className="text-[10px] opacity-75">
            {geoStatus === 'gps'
              ? 'Live browser GPS enabled'
              : geoStatus === 'ip'
                ? 'Approximate IP location — click Use My GPS for exact pin'
                : geoStatus === 'requesting'
                  ? 'Allow location prompt to center on your city'
                  : 'Centered on Tashkent, Uzbekistan · Click Use My GPS to share location'}
          </span>
        </div>
      </div>

      {/* A -> B Yandex-Style Route Planner Strip */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void calculateRoute();
        }}
        className={`rounded-xl border p-3 flex flex-wrap items-center gap-2 ${
          isDark ? 'bg-[#09090D]/90 border-neutral-800 text-neutral-100' : 'bg-white border-stone-200 text-stone-900'
        }`}
      >
        <Navigation className="w-4 h-4 text-orange-400 shrink-0" />
        <input
          type="text"
          value={routeFrom}
          onChange={(e) => setRouteFrom(e.target.value)}
          placeholder="From (A)"
          aria-label="Route origin"
          className={`flex-1 min-w-[140px] px-2.5 py-1.5 text-xs rounded-lg border outline-none ${
            isDark ? 'bg-[#050507] border-neutral-700 text-white' : 'bg-stone-50 border-stone-300'
          }`}
        />
        <span className="text-xs opacity-60">→</span>
        <input
          type="text"
          value={routeTo}
          onChange={(e) => setRouteTo(e.target.value)}
          placeholder="Destination (B)"
          aria-label="Route destination"
          className={`flex-1 min-w-[140px] px-2.5 py-1.5 text-xs rounded-lg border outline-none ${
            isDark ? 'bg-[#050507] border-neutral-700 text-white' : 'bg-stone-50 border-stone-300'
          }`}
        />

        <div className="flex items-center gap-1">
          {[
            { id: 'driving' as const, icon: <Car className="w-3.5 h-3.5" />, label: 'Car' },
            { id: 'walking' as const, icon: <Footprints className="w-3.5 h-3.5" />, label: 'Walk' },
            { id: 'cycling' as const, icon: <Bike className="w-3.5 h-3.5" />, label: 'Bike' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setRouteMode(m.id)}
              title={m.label}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border cursor-pointer ${
                routeMode === m.id
                  ? 'bg-orange-500 text-neutral-950 border-orange-400'
                  : isDark
                    ? 'bg-[#050507] border-neutral-700 text-neutral-300'
                    : 'bg-stone-50 border-stone-300 text-stone-700'
              }`}
            >
              {m.icon}
              <span className="hidden sm:inline">{m.label}</span>
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={routeLoading}
          className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-orange-500 text-neutral-950 hover:bg-orange-400 cursor-pointer disabled:opacity-50"
        >
          {routeLoading ? 'Routing...' : 'Build Route'}
        </button>
      </form>

      {(geoError || routeError) && (
        <div className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/40 rounded-xl px-3.5 py-2">
          {geoError || routeError}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr] items-start">
        {/* Flicker-Free 5x5 Buffered Tile Map Viewport */}
        <div className="rounded-2xl overflow-hidden border border-neutral-700 bg-[#0B0F1A] shadow-lg">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-neutral-800 text-xs text-neutral-200">
            <span className="truncate font-semibold inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              {placeLabel} ({lat.toFixed(4)}, {lng.toFixed(4)})
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              Zoom {zoom} · {mode === 'explorer' ? 'Click anywhere to place Explorer' : mode}
            </span>
          </div>

          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => void handlePointerUp(e)}
            onWheel={handleWheel}
            className={`relative w-full h-[420px] overflow-hidden select-none touch-none bg-[#1B2432] ${
              mode === 'pan' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
            }`}
          >
            {/* Underlay Coarse Layer (prevents white/black gaps during drag/zoom) */}
            <div
              className="absolute left-1/2 top-1/2 opacity-80"
              style={{
                transform: `translate(${-coarseFracX + panDelta.x}px, ${-coarseFracY + panDelta.y}px)`,
              }}
            >
              {[-1, 0, 1].map((dy) =>
                [-1, 0, 1].map((dx) => {
                  const n = Math.pow(2, coarseZoom);
                  const tx = (((coarseBaseX + dx) % n) + n) % n;
                  const ty = Math.max(0, Math.min(n - 1, coarseBaseY + dy));
                  return (
                    <img
                      key={`bg-${layer}-${coarseZoom}-${tx}-${ty}`}
                      src={getTileUrl(layer, coarseZoom, tx, ty)}
                      alt=""
                      draggable={false}
                      className="absolute max-w-none pointer-events-none"
                      style={{
                        left: dx * coarseTilePx,
                        top: dy * coarseTilePx,
                        width: coarseTilePx,
                        height: coarseTilePx,
                      }}
                    />
                  );
                })
              )}
            </div>

            {/* 5x5 Foreground Buffered Slippy Tiles */}
            <div
              className="absolute left-1/2 top-1/2"
              style={{
                transform: `translate(${-fracX + panDelta.x}px, ${-fracY + panDelta.y}px)`,
              }}
            >
              {[-2, -1, 0, 1, 2].map((dy) =>
                [-2, -1, 0, 1, 2].map((dx) => {
                  const n = Math.pow(2, zoom);
                  const tx = (((baseTileX + dx) % n) + n) % n;
                  const ty = Math.max(0, Math.min(n - 1, baseTileY + dy));
                  return (
                    <img
                      key={`${layer}-${zoom}-${tx}-${ty}`}
                      src={getTileUrl(layer, zoom, tx, ty)}
                      alt=""
                      draggable={false}
                      className="absolute w-[256px] h-[256px] max-w-none pointer-events-none"
                      style={{ left: dx * 256, top: dy * 256 }}
                    />
                  );
                })
              )}
            </div>

            {/* OSRM Route & Measure Polyline SVG Overlay */}
            {(measurePoints.length >= 2 || (routeData && routeData.coordinates.length >= 2)) && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {routeData && routeData.coordinates.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#FB923C"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={routeData.coordinates
                      .map((pt) => {
                        const off = projectPixelOffset(pt.lat, pt.lng);
                        return `calc(50% + ${off.dx}px),calc(50% + ${off.dy}px)`;
                      })
                      .join(' ')}
                  />
                )}
                {measurePoints.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#A855F7"
                    strokeWidth="3"
                    strokeDasharray="6 4"
                    points={measurePoints
                      .map((pt) => {
                        const off = projectPixelOffset(pt.lat, pt.lng);
                        return `calc(50% + ${off.dx}px),calc(50% + ${off.dy}px)`;
                      })
                      .join(' ')}
                  />
                )}
              </svg>
            )}

            {/* Route A/B Badges */}
            {routeData &&
              [
                { pt: routeData.origin, label: 'A', cls: 'bg-orange-500 text-neutral-950' },
                { pt: routeData.destination, label: 'B', cls: 'bg-orange-500 text-neutral-950' },
              ].map((end) => {
                const off = projectPixelOffset(end.pt.lat, end.pt.lng);
                return (
                  <div
                    key={end.label}
                    style={{ transform: `translate(calc(-50% + ${off.dx}px), calc(-50% + ${off.dy}px))` }}
                    className={`absolute left-1/2 top-1/2 w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center border-2 border-white shadow-lg pointer-events-none z-20 ${end.cls}`}
                  >
                    {end.label}
                  </div>
                );
              })}

            {/* Nearby POIs */}
            {pois.map((poi, idx) => {
              const off = projectPixelOffset(poi.lat, poi.lng);
              if (Math.abs(off.dx) > 320 || Math.abs(off.dy) > 220) return null;
              return (
                <button
                  key={`poi-${idx}`}
                  type="button"
                  title={poi.subtitle}
                  onClick={() => {
                    setLat(poi.lat);
                    setLng(poi.lng);
                    setRouteTo(poi.subtitle);
                  }}
                  style={{ transform: `translate(calc(-50% + ${off.dx}px), calc(-50% + ${off.dy}px))` }}
                  className="absolute left-1/2 top-1/2 px-2 py-0.5 rounded-md bg-orange-500 text-neutral-950 text-[10px] font-bold border border-white shadow cursor-pointer z-10 hover:scale-105"
                >
                  {poi.title.slice(0, 16)}
                </button>
              );
            })}

            {/* Measure Vertex Dots */}
            {measurePoints.map((pt, idx) => {
              const off = projectPixelOffset(pt.lat, pt.lng);
              return (
                <div
                  key={`m-${idx}`}
                  style={{ transform: `translate(calc(-50% + ${off.dx}px), calc(-50% + ${off.dy}px))` }}
                  className="absolute left-1/2 top-1/2 w-5 h-5 rounded-full bg-purple-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow pointer-events-none"
                >
                  {idx + 1}
                </div>
              );
            })}

            {/* Explorer Figure Pin ("Человечек") */}
            {explorerSpot &&
              (() => {
                const off = projectPixelOffset(explorerSpot.lat, explorerSpot.lng);
                return (
                  <div
                    style={{ transform: `translate(calc(-50% + ${off.dx}px), calc(-90% + ${off.dy}px))` }}
                    className="absolute left-1/2 top-1/2 pointer-events-none z-20 flex flex-col items-center"
                  >
                    <span className="w-8 h-8 rounded-full bg-orange-500 text-neutral-950 border-2 border-white shadow-xl flex items-center justify-center">
                      <PersonStanding className="w-5 h-5" />
                    </span>
                  </div>
                );
              })()}

            {/* Custom User Pins */}
            {customPins.map((pin) => {
              const off = projectPixelOffset(pin.lat, pin.lng);
              return (
                <div
                  key={pin.id}
                  style={{ transform: `translate(calc(-50% + ${off.dx}px), calc(-100% + ${off.dy}px))` }}
                  className="absolute left-1/2 top-1/2 pointer-events-none text-amber-400 drop-shadow-md"
                >
                  <MapPin className="w-6 h-6 fill-amber-400 text-neutral-950" />
                </div>
              );
            })}

            {/* Clickable Landmark Pins */}
            {landmarks.slice(0, 10).map((item) => {
              const off = projectPixelOffset(item.lat, item.lng);
              if (Math.abs(off.dx) > 280 || Math.abs(off.dy) > 210) return null;
              const isSelected = selectedLandmark?.pageid === item.pageid;
              return (
                <button
                  key={item.pageid}
                  type="button"
                  title={item.title}
                  onClick={() => setSelectedLandmark(item)}
                  style={{ transform: `translate(calc(-50% + ${off.dx}px), calc(-50% + ${off.dy}px))` }}
                  className={`absolute left-1/2 top-1/2 px-2 py-0.5 rounded-full text-[10px] font-bold border shadow cursor-pointer transition ${
                    isSelected
                      ? 'bg-emerald-400 text-neutral-950 border-white scale-110 z-20'
                      : 'bg-[#050507]/95 text-white border-orange-400/70 hover:bg-orange-500 hover:text-neutral-950 z-10'
                  }`}
                >
                  {item.title.slice(0, 18)}
                </button>
              );
            })}

            {/* Center Crosshair */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
              <div className="w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white shadow-md" />
            </div>

            {/* Bottom-Right Zoom & Explorer Quick Controls */}
            <div className="absolute right-3 bottom-3 flex flex-col gap-1 z-20">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(18, z + 1))}
                aria-label="Zoom in"
                className="w-8 h-8 rounded-lg bg-[#09090D]/95 border border-neutral-700 text-white flex items-center justify-center hover:border-orange-400 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(3, z - 1))}
                aria-label="Zoom out"
                className="w-8 h-8 rounded-lg bg-[#09090D]/95 border border-neutral-700 text-white flex items-center justify-center hover:border-orange-400 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Explorer Panorama Card + Route Summary + Landmark Inspector + AI Guide */}
        <div className="space-y-4">
          {explorerSpot && (
            <div className={`rounded-2xl border p-4 space-y-2 border-orange-500/50 ${isDark ? 'bg-orange-500/10 text-orange-100' : 'bg-orange-50 text-stone-900'}`}>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-400">
                  <PersonStanding className="w-4 h-4" /> Street Explorer Panorama Card
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const coord = `${explorerSpot.lat.toFixed(4)},${explorerSpot.lng.toFixed(4)}`;
                    setRouteTo(coord);
                    void calculateRoute(coord);
                  }}
                  className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-orange-500 text-neutral-950 cursor-pointer"
                >
                  Route Here
                </button>
              </div>
              <div className="text-xs font-semibold leading-snug">{explorerSpot.address}</div>
              <div className="text-[11px] font-mono opacity-75">
                {explorerSpot.lat.toFixed(5)}, {explorerSpot.lng.toFixed(5)}
              </div>
            </div>
          )}

          {routeData && (
            <div className={`rounded-2xl border p-4 space-y-2.5 ${isDark ? 'bg-[#09090D]/90 border-orange-500/40 text-neutral-100' : 'bg-white border-orange-300 text-stone-900'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-orange-400 uppercase tracking-wider">Active Route ({routeData.profile})</div>
                <div className="text-xs font-mono font-bold text-orange-400">
                  {routeData.distanceKm} km · {routeData.durationMin} min
                </div>
              </div>
              <div className="text-[11px] opacity-80">
                <strong>From:</strong> {routeData.origin.label.split(',')[0]} → <strong>To:</strong>{' '}
                {routeData.destination.label.split(',')[0]}
              </div>
              {routeData.steps.length > 0 && (
                <ol className="text-[11px] space-y-1 max-h-32 overflow-y-auto pl-4 list-decimal opacity-85">
                  {routeData.steps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ol>
              )}
            </div>
          )}

          {selectedLandmark && (
            <div className={`rounded-2xl border p-4 space-y-2.5 ${isDark ? 'bg-[#09090D]/90 border-neutral-800 text-neutral-100' : 'bg-white border-stone-200 text-stone-900'}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] uppercase tracking-wider font-bold text-orange-400">
                    Nearby Landmark · {Math.round(selectedLandmark.distMeters)}m away
                  </div>
                  <h4 className="text-sm font-bold mt-0.5">{selectedLandmark.title}</h4>
                </div>
                <a
                  href={selectedLandmark.wikiUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-orange-400 hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  Wiki <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              {selectedLandmark.thumbnailUrl && failedThumbId !== selectedLandmark.pageid && (
                <img
                  src={selectedLandmark.thumbnailUrl}
                  alt={selectedLandmark.title}
                  onError={() => setFailedThumbId(selectedLandmark.pageid)}
                  className="w-full h-36 object-cover rounded-xl"
                />
              )}
              <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-stone-600'}`}>
                {selectedLandmark.extract || 'Historic regional landmark.'}
              </p>
            </div>
          )}

          {landmarks.length > 1 && (
            <div className={`rounded-2xl border p-3.5 space-y-2 ${isDark ? 'bg-[#09090D]/90 border-neutral-800' : 'bg-stone-50 border-stone-200'}`}>
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-orange-400" />
                Discovered Landmarks ({landmarks.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {landmarks.slice(0, 8).map((lm) => (
                  <button
                    key={lm.pageid}
                    type="button"
                    onClick={() => {
                      setSelectedLandmark(lm);
                      setLat(lm.lat);
                      setLng(lm.lng);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer ${
                      selectedLandmark?.pageid === lm.pageid
                        ? 'bg-orange-500 text-neutral-950 border-emerald-400 font-bold'
                        : isDark
                          ? 'bg-[#050507] border-neutral-800 text-neutral-300'
                          : 'bg-white border-stone-200 text-stone-700'
                    }`}
                  >
                    {lm.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={`rounded-2xl border p-4 space-y-3 ${isDark ? 'bg-[#09090D]/90 border-neutral-800 text-neutral-100' : 'bg-white border-stone-200 text-stone-900'}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold">AI Local Cultural Guide</div>
              <button
                type="button"
                onClick={askCulturalGuide}
                disabled={guideLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-orange-500 text-neutral-950 hover:bg-orange-400 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {guideLoading ? 'Guiding...' : 'Brief This Area'}
              </button>
            </div>
            {guideData && (
              <div className="space-y-2 text-xs leading-relaxed">
                <p>{guideData.culturalSummary}</p>
                {guideData.walkingHighlights.length > 0 && (
                  <ul className="list-disc pl-4 space-y-1 opacity-90">
                    {guideData.walkingHighlights.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                )}
                {guideData.localTip && (
                  <div className="p-2.5 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-300">
                    <strong>Local Tip:</strong> {guideData.localTip}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
