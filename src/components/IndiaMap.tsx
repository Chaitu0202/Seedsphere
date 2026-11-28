import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { Crosshair, Layers, Minus, Plus, RefreshCw, Sparkles, X } from 'lucide-react';
import { INDIA_OUTLINE_GEOJSON, INDIA_STATES_GEOJSON } from '../data/indiaGeo';
import { REGIONS } from '../data/seedSphereData';
import { useAppState } from '../context/AppStateContext';
import { CropCategory, DistrictData, SeedVariety } from '../types/seedsphere';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

export type NasaDatasetLayer = 'biome' | 'ndvi' | 'rain' | 'soil' | 'temp';

interface IndiaMapProps {
  variant?: 'home' | 'explore' | 'satellite';
  heightClass?: string;
  onSelectDistrict?: (district: DistrictData) => void;
  focusSeedId?: string | null;
  overlayLayer?: 'none' | 'ndvi' | 'precipitation';
  externalDataset?: NasaDatasetLayer;
  hideTopControls?: boolean;
  controlsSide?: 'left' | 'right';
}

interface NasaStationTelemetry {
  stateId: string;
  name: string;
  lat: number;
  lng: number;
  annualRainfallMm: number;
  meanTempC: number;
  humidityPct: number;
  solarMjM2Day: number;
  rootZoneWetness: number;
}

const CROP_LEGEND: Array<{ category: CropCategory; color: string }> = [
  { category: 'Rice', color: '#28A745' },
  { category: 'Millets', color: '#C9DF2B' },
  { category: 'Pulses', color: '#E8A525' },
  { category: 'Oilseeds', color: '#EB7D34' },
  { category: 'Others', color: '#4B63E7' },
];

const NASA_DATASETS: Array<{
  id: NasaDatasetLayer;
  label: string;
  shortLabel: string;
  mission: string;
  description: string;
  gradient: string;
  minLabel: string;
  maxLabel: string;
}> = [
  {
    id: 'biome',
    label: 'NASA Agro-Biome',
    shortLabel: 'Biome',
    mission: 'NASA Blue Marble · ASTER Relief · POWER',
    description: 'Vibrant agro-ecological relief & biodiversity hotspots',
    gradient: 'linear-gradient(90deg, #E0AA3E 0%, #8BC943 45%, #259B49 100%)',
    minLabel: 'Arid Millet Belt',
    maxLabel: 'Humid Evergreen',
  },
  {
    id: 'ndvi',
    label: 'MODIS NDVI',
    shortLabel: 'NDVI',
    mission: 'NASA MODIS Terra 8-Day NDVI (250m)',
    description: 'Satellite vegetation canopy vigor & chlorophyll density',
    gradient: 'linear-gradient(90deg, #D9B468 0%, #99D143 45%, #126E2D 100%)',
    minLabel: '0.15 Sparse',
    maxLabel: '0.85 Lush',
  },
  {
    id: 'rain',
    label: 'GPM Rainfall',
    shortLabel: 'Rain',
    mission: 'NASA GPM IMERG + POWER Precipitation',
    description: 'Satellite precipitation rate & monsoon moisture distribution',
    gradient: 'linear-gradient(90deg, #F5D061 0%, #38BDF8 50%, #263C91 100%)',
    minLabel: 'Low mm',
    maxLabel: 'Monsoon Peak',
  },
  {
    id: 'soil',
    label: 'SMAP Soil',
    shortLabel: 'Soil',
    mission: 'NASA SMAP L4 Root-Zone Soil Moisture',
    description: 'Root-zone soil wetness for drought & flood resilience',
    gradient: 'linear-gradient(90deg, #D97736 0%, #76B943 50%, #0EA5E9 100%)',
    minLabel: 'Dry Root-Zone',
    maxLabel: 'Saturated',
  },
  {
    id: 'temp',
    label: 'Land Temp',
    shortLabel: 'Temp',
    mission: 'NASA MODIS Terra Daytime LST',
    description: 'Thermal surface stress & heat-wave intensity across India',
    gradient: 'linear-gradient(90deg, #3B82F6 0%, #FACC15 55%, #DC2626 100%)',
    minLabel: '15°C Alpine',
    maxLabel: '44°C Heat Stress',
  },
];

function getCropColor(cat: CropCategory): string {
  if (cat === 'Rice') return '#28A745';
  if (cat === 'Millets') return '#C9DF2B';
  if (cat === 'Pulses') return '#E8A525';
  if (cat === 'Oilseeds') return '#EB7D34';
  return '#4B63E7';
}

function getTelemetryFillColor(
  dataset: NasaDatasetLayer,
  fallbackBiomeColor: string,
  station?: NasaStationTelemetry
): string {
  if (!station || dataset === 'biome') return fallbackBiomeColor;

  if (dataset === 'rain') {
    const r = station.annualRainfallMm;
    if (r >= 1800) return '#1D4ED8';
    if (r >= 1200) return '#0284C7';
    if (r >= 850) return '#22C55E';
    if (r >= 600) return '#84CC16';
    return '#EAB308';
  }

  if (dataset === 'soil') {
    const w = station.rootZoneWetness;
    if (w >= 0.72) return '#0EA5E9';
    if (w >= 0.62) return '#10B981';
    if (w >= 0.52) return '#84CC16';
    return '#D97706';
  }

  if (dataset === 'temp') {
    const t = station.meanTempC;
    if (t >= 28.5) return '#EF4444';
    if (t >= 26.8) return '#F97316';
    if (t >= 24.5) return '#EAB308';
    return '#38BDF8';
  }

  return fallbackBiomeColor;
}

export const IndiaMap: React.FC<IndiaMapProps> = ({
  variant = 'explore',
  heightClass = 'h-[360px] sm:h-[430px]',
  onSelectDistrict,
  focusSeedId = null,
  overlayLayer = 'none',
  externalDataset,
  hideTopControls = false,
  controlsSide,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const activePopupRef = useRef<maplibregl.Popup | null>(null);

  const {
    mapMode,
    setMapMode,
    activeCropLayers,
    toggleCropLayer,
    selectedStateId,
    setSelectedStateId,
    selectedDistrictId,
    setSelectedDistrictId,
    selectedRegion,
    filteredSeeds,
    userLocation,
    requestUserLocation,
    clearUserLocation,
    openRegionProfile,
    openSeedProfile,
    navigate,
  } = useAppState();

  const [mapReady, setMapReady] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [nasaDataset, setNasaDataset] = useState<NasaDatasetLayer>('biome');
  const [hoveredStateId, setHoveredStateId] = useState<string | null>(null);
  const [nasaStations, setNasaStations] = useState<Record<string, NasaStationTelemetry>>({});
  const [nasaLoaded, setNasaLoaded] = useState(false);

  // Sync external overlayLayer / externalDataset prop with nasaDataset
  useEffect(() => {
    if (externalDataset) {
      setNasaDataset(externalDataset);
      return;
    }
    if (overlayLayer === 'ndvi') setNasaDataset('ndvi');
    else if (overlayLayer === 'precipitation') setNasaDataset('rain');
    else if (variant === 'satellite' && overlayLayer === 'none') setNasaDataset('biome');
  }, [overlayLayer, variant, externalDataset]);

  // Fetch live NASA POWER multi-state telemetry grid once
  useEffect(() => {
    let active = true;
    fetch('/api/nasa/india-telemetry')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stations?: Record<string, NasaStationTelemetry> } | null) => {
        if (!active || !data?.stations) return;
        setNasaStations(data.stations);
        setNasaLoaded(true);
      })
      .catch(() => {
        // Fallback gracefully to documented regional baselines
      });
    return () => {
      active = false;
    };
  }, []);

  // Build live-enriched GeoJSON for states so colors reflect real NASA POWER data & biome palette
  const enrichedStatesGeoJson = useMemo(() => {
    return {
      ...INDIA_STATES_GEOJSON,
      features: INDIA_STATES_GEOJSON.features.map((f) => {
        const station = nasaStations[f.properties.id];
        const fillColor = getTelemetryFillColor(nasaDataset, f.properties.biomeColor, station);
        return {
          ...f,
          properties: {
            ...f.properties,
            dynamicColor: fillColor,
          },
        };
      }),
    };
  }, [nasaStations, nasaDataset]);

  // Build GeoJSON for glowing seed biodiversity nodes
  const seedsGeoJson = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: filteredSeeds.map((seed) => ({
        type: 'Feature' as const,
        properties: {
          id: seed.id,
          name: seed.name,
          cropCategory: seed.cropCategory,
          color: getCropColor(seed.cropCategory),
        },
        geometry: {
          type: 'Point' as const,
          coordinates: seed.coordinates,
        },
      })),
    };
  }, [filteredSeeds]);

  // Keep latest callbacks & telemetry in refs for MapLibre event handlers
  const handlersRef = useRef({
    setSelectedStateId,
    setSelectedDistrictId,
    openRegionProfile,
    openSeedProfile,
    onSelectDistrict,
    variant,
    nasaStations,
  });
  handlersRef.current = {
    setSelectedStateId,
    setSelectedDistrictId,
    openRegionProfile,
    openSeedProfile,
    onSelectDistrict,
    variant,
    nasaStations,
  };

  // Initialize MapLibre GL JS with authentic NASA GIBS Earth Observation tiles
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          'nasa-bluemarble': {
            type: 'raster',
            tiles: [
              'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg',
            ],
            tileSize: 256,
            maxzoom: 8,
            attribution: 'NASA EOSDIS Blue Marble · POWER · SeedSphere',
          },
          'nasa-relief': {
            type: 'raster',
            tiles: [
              'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/ASTER_GDEM_Color_Shaded_Relief/default/GoogleMapsCompatible_Level12/{z}/{y}/{x}.png',
            ],
            tileSize: 256,
            maxzoom: 12,
            attribution: 'NASA ASTER GDEM',
          },
          'nasa-ndvi': {
            type: 'raster',
            tiles: [
              'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_NDVI_8Day/default/2025-10-16/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png',
            ],
            tileSize: 256,
            maxzoom: 9,
            attribution: 'NASA MODIS Terra NDVI',
          },
          'nasa-rain': {
            type: 'raster',
            tiles: [
              'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/IMERG_Precipitation_Rate/default/2025-10-16T00:00:00Z/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png',
            ],
            tileSize: 256,
            maxzoom: 6,
            attribution: 'NASA GPM IMERG',
          },
          'nasa-soil': {
            type: 'raster',
            tiles: [
              'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/SMAP_L4_Analyzed_Root_Zone_Soil_Moisture/default/2024-10-16/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png',
            ],
            tileSize: 256,
            maxzoom: 6,
            attribution: 'NASA SMAP L4 Soil Moisture',
          },
          'nasa-temp': {
            type: 'raster',
            tiles: [
              'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_Land_Surface_Temp_Day/default/2025-10-16/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png',
            ],
            tileSize: 256,
            maxzoom: 7,
            attribution: 'NASA MODIS Terra LST',
          },
          'nasa-viirs': {
            type: 'raster',
            tiles: [
              'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/2025-10-20/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
            ],
            tileSize: 256,
            maxzoom: 9,
            attribution: 'NASA VIIRS Suomi-NPP',
          },
          'esri-hires': {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            minzoom: 8,
            maxzoom: 16,
            attribution: 'Esri World Imagery',
          },
        },
        layers: [
          {
            id: 'layer-bluemarble',
            type: 'raster',
            source: 'nasa-bluemarble',
            paint: {
              'raster-saturation': 0.28,
              'raster-contrast': 0.14,
              'raster-brightness-min': 0.04,
            },
          },
          {
            id: 'layer-relief',
            type: 'raster',
            source: 'nasa-relief',
            paint: {
              'raster-opacity': 0.3,
              'raster-saturation': 0.35,
            },
          },
          {
            id: 'layer-viirs',
            type: 'raster',
            source: 'nasa-viirs',
            layout: { visibility: 'none' },
          },
          {
            id: 'layer-esri-hires',
            type: 'raster',
            source: 'esri-hires',
            layout: { visibility: 'none' },
          },
          {
            id: 'layer-ndvi',
            type: 'raster',
            source: 'nasa-ndvi',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.84, 'raster-saturation': 0.2 },
          },
          {
            id: 'layer-rain',
            type: 'raster',
            source: 'nasa-rain',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.85 },
          },
          {
            id: 'layer-soil',
            type: 'raster',
            source: 'nasa-soil',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.82 },
          },
          {
            id: 'layer-temp',
            type: 'raster',
            source: 'nasa-temp',
            layout: { visibility: 'none' },
            paint: { 'raster-opacity': 0.8 },
          },
        ],
      },
      center: [81.2, 22.4],
      zoom: 3.75,
      minZoom: 3.2,
      maxZoom: 14,
      attributionControl: { compact: true },
    });

    map.on('error', () => {
      setTileError(true);
    });

    map.on('load', () => {
      // 1. Luminous National Silhouette Glow (matches glowing Indian coastline in reference screenshots)
      map.addSource('india-outline', {
        type: 'geojson',
        data: INDIA_OUTLINE_GEOJSON,
      });

      map.addLayer({
        id: 'india-outer-glow',
        type: 'line',
        source: 'india-outline',
        paint: {
          'line-color': '#9CF276',
          'line-width': 11,
          'line-opacity': 0.42,
          'line-blur': 6,
        },
      });

      map.addLayer({
        id: 'india-outer-crisp',
        type: 'line',
        source: 'india-outline',
        paint: {
          'line-color': '#FFFFFF',
          'line-width': 1.8,
          'line-opacity': 0.92,
        },
      });

      // 2. Colorful State Agro-Biome & NASA Telemetry Polygons
      map.addSource('india-states', {
        type: 'geojson',
        data: INDIA_STATES_GEOJSON,
      });

      map.addLayer({
        id: 'india-states-fill',
        type: 'fill',
        source: 'india-states',
        paint: {
          'fill-color': ['coalesce', ['get', 'dynamicColor'], ['get', 'biomeColor'], '#56BA46'],
          'fill-opacity': [
            'case',
            ['==', ['get', 'id'], selectedStateId],
            0.56,
            0.34,
          ],
        },
      });

      map.addLayer({
        id: 'india-states-outline',
        type: 'line',
        source: 'india-states',
        paint: {
          'line-color': [
            'case',
            ['==', ['get', 'id'], selectedStateId],
            '#D8FF9B',
            '#FFFFFF',
          ],
          'line-width': [
            'case',
            ['==', ['get', 'id'], selectedStateId],
            2.4,
            1.05,
          ],
          'line-opacity': 0.88,
        },
      });

      // 3. Luminous Biodiversity Hotspot Glow Nodes underneath HTML markers
      map.addSource('seed-glow-points', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: 'seed-glow-halo',
        type: 'circle',
        source: 'seed-glow-points',
        paint: {
          'circle-radius': 13,
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.45,
          'circle-blur': 0.85,
        },
      });

      map.on('mousemove', 'india-states-fill', (e: maplibregl.MapLayerMouseEvent) => {
        map.getCanvas().style.cursor = 'pointer';
        const stId = (e.features?.[0]?.properties?.id as string | undefined) ?? null;
        setHoveredStateId(stId);
      });

      map.on('mouseleave', 'india-states-fill', () => {
        map.getCanvas().style.cursor = '';
        setHoveredStateId(null);
      });

      map.on('click', 'india-states-fill', (e: maplibregl.MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        const stateId = feature?.properties?.id as string | undefined;
        const stateName = feature?.properties?.name as string | undefined;
        const biomeLabel = feature?.properties?.biomeLabel as string | undefined;
        if (!stateId) return;

        const region = REGIONS.find((r) => r.id === stateId);
        const liveNasa = handlersRef.current.nasaStations[stateId];

        if (region) {
          handlersRef.current.setSelectedStateId(stateId);
          map.flyTo({ center: region.center, zoom: region.zoom, duration: 900 });
        }

        if (activePopupRef.current) activePopupRef.current.remove();

        const popupEl = document.createElement('div');
        popupEl.className = 'min-w-[220px] space-y-2';

        const rainVal = liveNasa?.annualRainfallMm ?? region?.avgRainfallMm;
        const tempVal = liveNasa?.meanTempC ?? region?.avgTempC;
        const wetnessPct = liveNasa ? Math.round(liveNasa.rootZoneWetness * 100) : null;

        popupEl.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <span class="font-semibold text-sm text-[#152A21]">${region?.name ?? stateName ?? 'India Region'}</span>
            <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EAF2E5] text-[#173B2B]">NASA POWER</span>
          </div>
          <div class="text-[11px] text-[#66746B]">${biomeLabel ?? region?.agroClimaticZone ?? ''}</div>
          ${
            rainVal !== undefined && tempVal !== undefined
              ? `<div class="text-xs font-medium text-[#152A21]">${rainVal} mm/yr · ${tempVal}°C${
                  wetnessPct !== null ? ` · ${wetnessPct}% soil wetness` : ''
                }</div>`
              : ''
          }
          ${
            region
              ? `<div class="text-[11px] text-[#173B2B]">Crops: ${region.majorCrops.join(', ')}</div>`
              : ''
          }
        `;

        if (region) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className =
            'mt-1 w-full px-3 py-1.5 rounded-lg bg-[#173B2B] text-white text-xs font-medium hover:bg-[#1f4f3a] transition-colors cursor-pointer';
          btn.textContent =
            handlersRef.current.variant === 'home'
              ? 'Explore local varieties →'
              : 'View State Intelligence →';
          btn.onclick = () => {
            handlersRef.current.openRegionProfile(region.id);
          };
          popupEl.appendChild(btn);
        }

        const popup = new maplibregl.Popup({ offset: 10, maxWidth: '275px' })
          .setLngLat(e.lngLat)
          .setDOMContent(popupEl)
          .addTo(map);
        activePopupRef.current = popup;
      });

      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      userMarkerRef.current?.remove();
      activePopupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Push live NASA POWER state colors & glowing seed GeoJSON into MapLibre sources
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const statesSource = map.getSource('india-states') as maplibregl.GeoJSONSource | undefined;
    if (statesSource) {
      statesSource.setData(
        enrichedStatesGeoJson as unknown as Parameters<maplibregl.GeoJSONSource['setData']>[0]
      );
    }
    const seedsSource = map.getSource('seed-glow-points') as maplibregl.GeoJSONSource | undefined;
    if (seedsSource) {
      seedsSource.setData(
        seedsGeoJson as unknown as Parameters<maplibregl.GeoJSONSource['setData']>[0]
      );
    }
  }, [mapReady, enrichedStatesGeoJson, seedsGeoJson]);

  // Sync NASA GIBS raster layers, Map/Satellite mode, and selected/hovered state styling
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const effectiveMode = variant === 'satellite' ? 'satellite' : mapMode;

    const setVis = (id: string, visible: boolean) => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
    };

    // Base photography / satellite layer visibility
    setVis('layer-bluemarble', effectiveMode === 'map');
    setVis('layer-relief', effectiveMode === 'map' && nasaDataset === 'biome');
    setVis('layer-viirs', effectiveMode === 'satellite');
    setVis('layer-esri-hires', effectiveMode === 'satellite');

    // Scientific NASA dataset overlay visibility
    setVis('layer-ndvi', nasaDataset === 'ndvi');
    setVis('layer-rain', nasaDataset === 'rain');
    setVis('layer-soil', nasaDataset === 'soil');
    setVis('layer-temp', nasaDataset === 'temp');

    if (map.getLayer('india-states-fill')) {
      const isScientificOverlay = nasaDataset !== 'biome';
      const baseOpacity = effectiveMode === 'satellite' ? 0.1 : isScientificOverlay ? 0.14 : 0.42;
      const selectedOpacity =
        effectiveMode === 'satellite' ? 0.24 : isScientificOverlay ? 0.28 : 0.62;
      const hoverOpacity =
        effectiveMode === 'satellite' ? 0.2 : isScientificOverlay ? 0.24 : 0.54;

      map.setPaintProperty('india-states-fill', 'fill-color', [
        'coalesce',
        ['get', 'dynamicColor'],
        ['get', 'biomeColor'],
        '#56BA46',
      ]);
      map.setPaintProperty('india-states-fill', 'fill-opacity', [
        'case',
        ['==', ['get', 'id'], selectedStateId],
        selectedOpacity,
        ['==', ['get', 'id'], hoveredStateId ?? ''],
        hoverOpacity,
        baseOpacity,
      ]);

      map.setPaintProperty('india-states-outline', 'line-color', [
        'case',
        ['==', ['get', 'id'], selectedStateId],
        '#D8FF9B',
        ['==', ['get', 'id'], hoveredStateId ?? ''],
        '#FFFFFF',
        'rgba(255,255,255,0.86)',
      ]);
      map.setPaintProperty('india-states-outline', 'line-width', [
        'case',
        ['==', ['get', 'id'], selectedStateId],
        2.6,
        ['==', ['get', 'id'], hoveredStateId ?? ''],
        1.9,
        1.05,
      ]);
    }
  }, [mapMode, mapReady, selectedStateId, hoveredStateId, variant, nasaDataset]);

  // Fly to focused seed when changed externally
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !focusSeedId) return;
    const seed = filteredSeeds.find((s) => s.id === focusSeedId);
    if (seed) {
      map.flyTo({ center: seed.coordinates, zoom: 6.8, duration: 900 });
    }
  }, [focusSeedId, mapReady, filteredSeeds]);

  // Render District & Seed Variety markers cleanly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // 1. District chips for currently selected region
    selectedRegion.districts.forEach((dist) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `Select district ${dist.name}`);
      const isDistSelected = selectedDistrictId === dist.id;
      el.className = `px-2 py-0.5 rounded-full text-[10px] font-semibold shadow-sm border transition-transform hover:scale-105 cursor-pointer ${
        isDistSelected
          ? 'bg-[#263C91] text-white border-white'
          : 'bg-white/95 text-[#152A21] border-[#DCE6D8]'
      }`;
      el.textContent = dist.name;

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        handlersRef.current.setSelectedDistrictId(dist.id);
        handlersRef.current.onSelectDistrict?.(dist);
        map.flyTo({ center: dist.coordinates, zoom: 7.4, duration: 750 });

        if (activePopupRef.current) activePopupRef.current.remove();
        const popupEl = document.createElement('div');
        popupEl.className = 'min-w-[210px] space-y-1.5';
        popupEl.innerHTML = `
          <div class="font-semibold text-sm text-[#152A21]">${dist.name} District</div>
          <div class="text-xs text-[#66746B]">${dist.soilType} · ${dist.avgRainfallMm} mm · ${dist.avgTempC}°C</div>
          <div class="text-[11px] text-[#173B2B]">Stress: ${dist.stressIndicators.slice(0, 2).join(', ')}</div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'mt-1 w-full px-3 py-1.5 rounded-lg bg-[#173B2B] text-white text-xs font-medium cursor-pointer';
        btn.textContent = 'Open District Intelligence →';
        btn.onclick = () => handlersRef.current.openRegionProfile(dist.stateId, dist.id);
        popupEl.appendChild(btn);

        const p = new maplibregl.Popup({ offset: 12 })
          .setLngLat(dist.coordinates)
          .setDOMContent(popupEl)
          .addTo(map);
        activePopupRef.current = p;
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat(dist.coordinates)
        .addTo(map);
      markersRef.current.push(marker);
    });

    // 2. Seed biodiversity markers filtered by active legend & filters
    filteredSeeds.forEach((seed: SeedVariety) => {
      const color = getCropColor(seed.cropCategory);
      const isFocused = focusSeedId === seed.id;
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `${seed.name} marker`);
      el.style.width = isFocused ? '17px' : '12px';
      el.style.height = isFocused ? '17px' : '12px';
      el.style.backgroundColor = color;
      el.style.boxShadow = `0 0 10px ${color}`;
      el.className =
        'rounded-full border-2 border-white hover:scale-125 transition-transform cursor-pointer';

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (activePopupRef.current) activePopupRef.current.remove();

        const popupEl = document.createElement('div');
        popupEl.className = 'min-w-[215px] space-y-1.5';
        popupEl.innerHTML = `
          <div class="text-[11px] font-medium text-[#66746B]">${seed.cropCategory} · ${seed.growingSeason}</div>
          <div class="font-semibold text-sm text-[#152A21]">${seed.name}</div>
          <div class="text-xs text-[#66746B]">Local: ${seed.localNames.slice(0, 2).join(', ')}</div>
          <div class="text-[11px] text-[#173B2B]">Drought: ${seed.tolerance.drought} · Flood: ${seed.tolerance.flood}</div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'mt-1.5 w-full px-3 py-1.5 rounded-lg bg-[#173B2B] text-white text-xs font-medium hover:bg-[#1f4f3a] cursor-pointer';
        btn.textContent = 'View Seed Profile →';
        btn.onclick = () => handlersRef.current.openSeedProfile(seed.id);
        popupEl.appendChild(btn);

        const p = new maplibregl.Popup({ offset: 10 })
          .setLngLat(seed.coordinates)
          .setDOMContent(popupEl)
          .addTo(map);
        activePopupRef.current = p;
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(seed.coordinates)
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [mapReady, filteredSeeds, selectedRegion, selectedDistrictId, focusSeedId]);

  // Render real user location pulsing blue marker ONLY when geolocation permission was granted
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (userLocation.status === 'granted' && userLocation.coordinates) {
      const el = document.createElement('div');
      el.className =
        'w-5 h-5 rounded-full bg-[#263C91] border-[3px] border-white shadow-[0_0_0_7px_rgba(38,60,145,0.32)]';
      el.title = userLocation.label ?? 'Detected Location';

      const m = new maplibregl.Marker({ element: el })
        .setLngLat(userLocation.coordinates)
        .addTo(map);
      userMarkerRef.current = m;
      map.flyTo({ center: userLocation.coordinates, zoom: 7.0, duration: 1000 });
    }
  }, [mapReady, userLocation.status, userLocation.coordinates, userLocation.label]);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn({ duration: 300 });
  };

  const handleZoomOut = () => {
    mapRef.current?.zoomOut({ duration: 300 });
  };

  const activeDatasetMeta =
    NASA_DATASETS.find((d) => d.id === nasaDataset) ?? NASA_DATASETS[0];
  const activeTelemetry = nasaStations[hoveredStateId ?? selectedStateId];
  const controlsRight =
    controlsSide !== undefined
      ? controlsSide === 'right'
      : variant === 'explore' || variant === 'satellite';

  const cycleHomeNasaLayer = () => {
    const idx = NASA_DATASETS.findIndex((d) => d.id === nasaDataset);
    const next = NASA_DATASETS[(idx + 1) % NASA_DATASETS.length];
    setNasaDataset(next.id);
  };

  return (
    <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-[#DCE6D8] bg-[#0B2D26]">
      <div ref={containerRef} className={`w-full ${heightClass}`} />

      {/* Top-Left NASA Dataset Layer Switcher */}
      {!hideTopControls && (
        variant === 'home' ? (
          <button
            type="button"
            onClick={cycleHomeNasaLayer}
            title="Cycle NASA Earth Observation layer"
            className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#152A21]/80 backdrop-blur-sm border border-white/20 text-white text-[11px] font-medium hover:bg-[#173B2B] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#A4E063]" />
            <span>{activeDatasetMeta.label}</span>
            <span className="text-white/60">· Switch</span>
          </button>
        ) : (
        <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[#152A21]/80 backdrop-blur-sm border border-white/20 max-w-[65%] sm:max-w-none">
          {NASA_DATASETS.map((ds) => {
            const active = nasaDataset === ds.id;
            return (
              <button
                key={ds.id}
                type="button"
                onClick={() => setNasaDataset(ds.id)}
                title={ds.description}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#76B943] text-[#152A21] font-semibold'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                {ds.shortLabel}
              </button>
            );
          })}
        </div>
        )
      )}

      {/* Map / Satellite Segmented Toggle (top-right on Explore & Satellite screens) */}
      {!hideTopControls && variant !== 'home' && (
        <div className="absolute top-3 right-3 z-10 inline-flex items-center p-1 rounded-full bg-[#152A21]/80 backdrop-blur-sm border border-white/20">
          <button
            type="button"
            onClick={() => setMapMode('map')}
            className={`px-3.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              mapMode === 'map'
                ? 'bg-[#76B943] text-[#152A21] font-semibold'
                : 'text-white/90 hover:text-white'
            }`}
          >
            Map
          </button>
          <button
            type="button"
            onClick={() => setMapMode('satellite')}
            className={`px-3.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              mapMode === 'satellite'
                ? 'bg-[#76B943] text-[#152A21] font-semibold'
                : 'text-white/90 hover:text-white'
            }`}
          >
            Satellite
          </button>
        </div>
      )}

      {/* Live NASA POWER + GIBS Mission Pill (bottom-center / subtle floating telemetry strip) */}
      <div className="hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 z-10 items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#152A21]/82 backdrop-blur-sm border border-white/15 text-white text-[11px] pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-[#A4E063]" />
        <span className="font-medium text-white/95">{activeDatasetMeta.mission}</span>
        {nasaLoaded && activeTelemetry && (
          <span className="font-mono-tabular text-[#D8FF9B] border-l border-white/20 pl-2">
            {activeTelemetry.name}: {activeTelemetry.annualRainfallMm} mm · {activeTelemetry.meanTempC}°C ·{' '}
            {Math.round(activeTelemetry.rootZoneWetness * 100)}% soil
          </span>
        )}
      </div>

      {/* Reference-Matching Floating Selected Region Callout */}
      {variant === 'home' && (
        <button
          type="button"
          onClick={() => openRegionProfile(selectedRegion.id)}
          className="hidden sm:flex absolute bottom-16 right-16 z-10 items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/95 border border-[#DCE6D8] shadow-md text-left hover:bg-white transition-colors cursor-pointer"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#263C91] ring-4 ring-[#263C91]/20 shrink-0" />
          <div>
            <span className="block text-xs font-semibold text-[#152A21] leading-tight">
              {userLocation.status === 'granted' && userLocation.label
                ? userLocation.label
                : selectedRegion.name}
            </span>
            <span className="block text-[10px] text-[#488D2B] font-medium">
              Explore Region →
            </span>
          </div>
        </button>
      )}

      {/* Zoom & Locate Me Controls */}
      <div
        className={`absolute bottom-3 z-10 flex flex-col gap-2 ${
          controlsRight ? 'right-3' : 'left-3'
        }`}
      >
        <div className="flex flex-col rounded-xl overflow-hidden bg-white/95 border border-[#DCE6D8] shadow-md">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in map"
            className="w-10 h-10 flex items-center justify-center text-[#152A21] hover:bg-[#EAF2E5] border-b border-[#DCE6D8] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out map"
            className="w-10 h-10 flex items-center justify-center text-[#152A21] hover:bg-[#EAF2E5] cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={requestUserLocation}
          aria-label="Detect my current location"
          title="Locate Me"
          className={`w-10 h-10 rounded-xl border shadow-md flex items-center justify-center transition-colors cursor-pointer ${
            userLocation.status === 'granted'
              ? 'bg-[#263C91] text-white border-[#263C91]'
              : 'bg-white/95 text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
          }`}
        >
          {userLocation.status === 'requesting' ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Crosshair className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Interactive Crop & NASA Color Scale Legend */}
      <div
        className={`absolute bottom-3 z-10 rounded-2xl bg-[#152A21]/82 backdrop-blur-sm border border-white/15 px-3 py-2.5 text-white space-y-2 max-w-[168px] ${
          controlsRight ? 'left-3' : 'right-3'
        }`}
      >
        <div className="space-y-1">
          {CROP_LEGEND.map((item) => {
            const active = activeCropLayers.includes(item.category);
            return (
              <button
                key={item.category}
                type="button"
                onClick={() => toggleCropLayer(item.category)}
                className={`flex items-center gap-2 w-full text-left text-[11px] transition-opacity cursor-pointer ${
                  active ? 'opacity-100 font-medium' : 'opacity-45 hover:opacity-75'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.category}</span>
              </button>
            );
          })}
        </div>

        {/* Scientific NASA Color Ramp */}
        <div className="pt-1.5 border-t border-white/15 space-y-1">
          <div className="text-[9px] uppercase tracking-wider text-white/75 font-semibold">
            {activeDatasetMeta.label}
          </div>
          <div
            className="h-1.5 w-full rounded-full"
            style={{ background: activeDatasetMeta.gradient }}
          />
          <div className="flex justify-between text-[9px] text-white/75">
            <span>{activeDatasetMeta.minLabel}</span>
            <span>{activeDatasetMeta.maxLabel}</span>
          </div>
        </div>
      </div>

      {/* Geolocation Denied / Error Feedback Banner (honest, never fabricates location) */}
      {(userLocation.status === 'denied' ||
        userLocation.status === 'error' ||
        userLocation.status === 'unavailable') && (
        <div className="absolute top-14 left-3 right-3 z-20 rounded-xl bg-white/95 border border-[#DCE6D8] shadow-lg p-3 flex items-start justify-between gap-3 text-xs text-[#152A21]">
          <div className="space-y-1">
            <p className="font-semibold text-[#173B2B]">Location Access Unavailable</p>
            <p className="text-[#66746B]">{userLocation.errorMessage}</p>
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="text-[#263C91] font-medium underline cursor-pointer"
            >
              Use search or click a state manually
            </button>
          </div>
          <button
            type="button"
            onClick={clearUserLocation}
            aria-label="Dismiss location notice"
            className="p-1 text-[#66746B] hover:text-[#152A21] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active Detected Location Chip */}
      {userLocation.status === 'granted' && userLocation.label && (
        <div className="absolute top-14 left-3 z-10 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 border border-[#DCE6D8] shadow-sm text-xs text-[#152A21]">
          <span className="w-2 h-2 rounded-full bg-[#263C91]" />
          <span className="font-medium truncate max-w-[170px]">{userLocation.label}</span>
          <button
            type="button"
            onClick={requestUserLocation}
            aria-label="Refresh detected location"
            className="text-[#66746B] hover:text-[#173B2B] cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={clearUserLocation}
            aria-label="Clear detected location"
            className="text-[#66746B] hover:text-[#152A21] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {tileError && (
        <div className="pointer-events-none absolute inset-x-3 top-14 z-10 rounded-xl bg-white/90 border border-[#DCE6D8] px-3 py-2 text-[11px] text-[#66746B] flex items-center gap-2">
          <Layers className="w-3.5 h-3.5 text-[#173B2B] shrink-0" />
          <span>
            NASA GIBS tile server experienced a delay; interactive India GeoJSON boundaries and NASA POWER telemetry remain active.
          </span>
        </div>
      )}
    </div>
  );
};
