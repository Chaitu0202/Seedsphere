import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import {
  CartItem,
  CropCategory,
  FilterState,
  MarketplaceListing,
  RegionData,
  ScreenId,
  SeedVariety,
  SiaChatMessage,
  SiaLanguage,
  SimulationSettings,
  UserLocationState,
} from '../types/seedsphere';
import { MARKETPLACE_LISTINGS, REGIONS, RESEARCH_RECORDS, SEED_VARIETIES } from '../data/seedSphereData';
import { findStateByCoordinates } from '../data/indiaGeo';

export const DEFAULT_FILTERS: FilterState = {
  stateId: null,
  districtId: null,
  agroZone: null,
  cropCategories: [],
  tolerances: [],
  soilTypes: [],
  registrationTypes: [],
  confidenceLevels: [],
};

const DEFAULT_SIMULATION: SimulationSettings = {
  rainfallMm: 940,
  temperatureC: 28,
  soilMoisturePct: 58,
  humidityPct: 64,
  irrigationAvailable: true,
  preset: 'normal',
  compareSeedIds: ['swarna-sub1', 'korra-sia-3085'],
  splitView: false,
};

interface AppStateContextValue {
  activeScreen: ScreenId;
  history: ScreenId[];
  navigate: (screen: ScreenId, options?: { resetHistory?: boolean }) => void;
  goBack: () => void;

  selectedStateId: string;
  setSelectedStateId: (id: string | null) => void;
  selectedDistrictId: string | null;
  setSelectedDistrictId: (id: string | null) => void;
  selectedRegion: RegionData;

  selectedSeedId: string;
  setSelectedSeedId: (id: string) => void;
  selectedSeed: SeedVariety;
  openSeedProfile: (seedId: string) => void;
  openRegionProfile: (stateId: string, districtId?: string | null) => void;

  compareSeedIds: string[];
  toggleCompareSeed: (seedId: string) => void;
  clearCompareSeeds: () => void;

  savedSeedIds: string[];
  toggleSaveSeed: (seedId: string) => void;

  searchQuery: string;
  setSearchQuery: (q: string) => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;

  mapMode: 'map' | 'satellite';
  setMapMode: (mode: 'map' | 'satellite') => void;
  activeCropLayers: CropCategory[];
  toggleCropLayer: (cat: CropCategory) => void;
  setActiveCropLayers: (cats: CropCategory[]) => void;

  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;
  activeFilterCount: number;
  filteredSeeds: SeedVariety[];
  isFilterOpen: boolean;
  setIsFilterOpen: (open: boolean) => void;

  userLocation: UserLocationState;
  requestUserLocation: () => Promise<void>;
  clearUserLocation: () => void;

  simulation: SimulationSettings;
  setSimulation: React.Dispatch<React.SetStateAction<SimulationSettings>>;

  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  isDemoOpen: boolean;
  setIsDemoOpen: (open: boolean) => void;

  isSiaOpen: boolean;
  setIsSiaOpen: (open: boolean) => void;
  siaLanguage: SiaLanguage;
  setSiaLanguage: (lang: SiaLanguage) => void;
  siaDraftPrompt: string;
  setSiaDraftPrompt: (prompt: string) => void;
  openSiaWithPrompt: (prompt: string) => void;
  siaMessages: SiaChatMessage[];
  siaLoading: boolean;
  sendSiaMessage: (text: string) => Promise<void>;
  clearSiaMessages: () => void;
  appendSiaNotice: (text: string) => void;

  moreSubPage: string | null;
  setMoreSubPage: (sub: string | null) => void;

  unitsSystem: 'metric' | 'imperial';
  setUnitsSystem: (u: 'metric' | 'imperial') => void;

  userName: string;
  setUserName: (name: string) => void;

  cartItems: CartItem[];
  addToCart: (listing: MarketplaceListing, qty?: number) => void;
  updateCartQty: (listingId: string, qty: number) => void;
  removeFromCart: (listingId: string) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  cartCount: number;
  cartSubtotal: number;

  isAlertsOpen: boolean;
  setIsAlertsOpen: (open: boolean) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function fuzzyIncludes(haystack: string, needle: string): boolean {
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase().trim();
  if (!n) return true;
  if (h.includes(n)) return true;
  // Simple subsequence / 1-edit typo tolerance for words >= 4 chars
  if (n.length >= 4) {
    let mismatches = 0;
    for (let i = 0; i <= h.length - n.length; i++) {
      mismatches = 0;
      for (let j = 0; j < n.length; j++) {
        if (h[i + j] !== n[j]) mismatches++;
        if (mismatches > 1) break;
      }
      if (mismatches <= 1) return true;
    }
  }
  return false;
}

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [history, setHistory] = useState<ScreenId[]>(['home']);

  const [selectedStateId, setSelectedStateIdRaw] = useState<string>('andhra-pradesh');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string | null>(null);
  const [selectedSeedId, setSelectedSeedId] = useState<string>('swarna-sub1');
  const [compareSeedIds, setCompareSeedIds] = useState<string[]>(['swarna-sub1', 'korra-sia-3085']);
  const [savedSeedIds, setSavedSeedIds] = useState<string[]>(['swarna-sub1']);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [recentSearches, setRecentSearches] = useState<string[]>([
    'Andhra Pradesh',
    'Korra SiA-3085',
    'Pokkali',
    'Millets',
  ]);

  const [mapMode, setMapMode] = useState<'map' | 'satellite'>('map');
  const [activeCropLayers, setActiveCropLayers] = useState<CropCategory[]>([
    'Rice',
    'Millets',
    'Pulses',
    'Oilseeds',
    'Others',
  ]);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [userLocation, setUserLocation] = useState<UserLocationState>({
    status: 'idle',
    coordinates: null,
    detectedStateId: null,
    detectedDistrictName: null,
    label: null,
    errorMessage: null,
  });

  const [simulation, setSimulation] = useState<SimulationSettings>(DEFAULT_SIMULATION);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const [isSiaOpen, setIsSiaOpen] = useState(false);
  const [siaLanguage, setSiaLanguage] = useState<SiaLanguage>('en');
  const [siaDraftPrompt, setSiaDraftPrompt] = useState('');
  const [siaMessages, setSiaMessages] = useState<SiaChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello, I am Sia — SeedSphere’s agricultural biodiversity assistant. Ask me about traditional Indian seed varieties, drought/flood tolerances, soil compatibility, marketplace stock, or 3D simulation behavior.',
    },
  ]);
  const [siaLoading, setSiaLoading] = useState(false);
  const [moreSubPage, setMoreSubPage] = useState<string | null>(null);
  const [unitsSystem, setUnitsSystem] = useState<'metric' | 'imperial'>('metric');
  const [userName, setUserName] = useState<string>('Dogga Chaitanya');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);

  const navigate = useCallback((screen: ScreenId, options?: { resetHistory?: boolean }) => {
    setActiveScreen(screen);
    setHistory((prev) => {
      if (options?.resetHistory) return [screen];
      if (prev[prev.length - 1] === screen) return prev;
      return [...prev, screen];
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBack = useCallback(() => {
    setHistory((prev) => {
      if (prev.length <= 1) {
        setActiveScreen('home');
        return ['home'];
      }
      const next = prev.slice(0, -1);
      setActiveScreen(next[next.length - 1]);
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setSelectedStateId = useCallback((id: string | null) => {
    if (id) {
      setSelectedStateIdRaw(id);
      setSelectedDistrictId(null);
    }
  }, []);

  const selectedRegion = useMemo(() => {
    return REGIONS.find((r) => r.id === selectedStateId) ?? REGIONS[0];
  }, [selectedStateId]);

  const selectedSeed = useMemo(() => {
    return SEED_VARIETIES.find((s) => s.id === selectedSeedId) ?? SEED_VARIETIES[0];
  }, [selectedSeedId]);

  const openSeedProfile = useCallback(
    (seedId: string) => {
      setSelectedSeedId(seedId);
      navigate('seed-profile');
    },
    [navigate]
  );

  const openRegionProfile = useCallback(
    (stateId: string, districtId: string | null = null) => {
      setSelectedStateIdRaw(stateId);
      setSelectedDistrictId(districtId);
      navigate('regional-profile');
    },
    [navigate]
  );

  const toggleCompareSeed = useCallback((seedId: string) => {
    setCompareSeedIds((prev) => {
      if (prev.includes(seedId)) return prev.filter((id) => id !== seedId);
      if (prev.length >= 4) return [...prev.slice(1), seedId];
      return [...prev, seedId];
    });
  }, []);

  const clearCompareSeeds = useCallback(() => setCompareSeedIds([]), []);

  const toggleSaveSeed = useCallback((seedId: string) => {
    setSavedSeedIds((prev) =>
      prev.includes(seedId) ? prev.filter((id) => id !== seedId) : [...prev, seedId]
    );
  }, []);

  const addRecentSearch = useCallback((q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((item) => item !== clean)].slice(0, 6));
  }, []);

  const clearRecentSearches = useCallback(() => setRecentSearches([]), []);

  const toggleCropLayer = useCallback((cat: CropCategory) => {
    setActiveCropLayers((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }, []);

  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.stateId) count++;
    if (filters.districtId) count++;
    if (filters.agroZone) count++;
    count += filters.cropCategories.length;
    count += filters.tolerances.length;
    count += filters.soilTypes.length;
    count += filters.registrationTypes.length;
    count += filters.confidenceLevels.length;
    return count;
  }, [filters]);

  const filteredSeeds = useMemo(() => {
    return SEED_VARIETIES.filter((seed) => {
      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.trim();
        const regionNames = seed.states
          .map((sid) => REGIONS.find((r) => r.id === sid)?.name ?? '')
          .join(' ');
        const combined = [
          seed.name,
          seed.botanicalName,
          seed.cropCategory,
          seed.origin,
          seed.localNames.join(' '),
          seed.districts.join(' '),
          regionNames,
        ].join(' ');
        if (!fuzzyIncludes(combined, q)) return false;
      }

      // Map legend active layers
      if (activeCropLayers.length > 0 && activeCropLayers.length < 5) {
        const mappedCat =
          seed.cropCategory === 'Wheat' || seed.cropCategory === 'Cereals' || seed.cropCategory === 'Vegetables'
            ? 'Others'
            : seed.cropCategory;
        if (!activeCropLayers.includes(mappedCat as CropCategory) && !activeCropLayers.includes(seed.cropCategory)) {
          return false;
        }
      }

      // Advanced filters
      if (filters.stateId && !seed.states.includes(filters.stateId)) return false;
      if (
        filters.districtId &&
        !seed.districts.some((d) => d.toLowerCase().replace(/\s+/g, '-') === filters.districtId)
      ) {
        return false;
      }
      if (filters.agroZone) {
        const matchingStates = REGIONS.filter((r) => r.agroClimaticZone === filters.agroZone).map((r) => r.id);
        if (!seed.states.some((s) => matchingStates.includes(s))) return false;
      }
      if (filters.cropCategories.length > 0 && !filters.cropCategories.includes(seed.cropCategory)) {
        return false;
      }
      if (filters.soilTypes.length > 0 && !filters.soilTypes.some((st) => seed.soilRequirements.includes(st))) {
        return false;
      }
      if (filters.confidenceLevels.length > 0 && !filters.confidenceLevels.includes(seed.dataConfidence)) {
        return false;
      }
      if (filters.registrationTypes.length > 0 && !filters.registrationTypes.includes(seed.registrationStatus)) {
        return false;
      }
      if (filters.tolerances.length > 0) {
        for (const tol of filters.tolerances) {
          if (tol === 'drought' && seed.tolerance.drought !== 'Verified High' && seed.tolerance.drought !== 'Verified Moderate') {
            return false;
          }
          if (tol === 'flood' && seed.tolerance.flood !== 'Verified High' && seed.tolerance.flood !== 'Verified Moderate') {
            return false;
          }
          if (tol === 'salinity' && seed.tolerance.salinity !== 'Verified High' && seed.tolerance.salinity !== 'Verified Moderate') {
            return false;
          }
          if (tol === 'heat' && seed.tolerance.heat !== 'Verified High' && seed.tolerance.heat !== 'Verified Moderate') {
            return false;
          }
          if (tol === 'lowRainfall' && seed.rainfallRangeMm[0] > 600) {
            return false;
          }
          if (tol === 'multiStress') {
            const verifiedCount = [
              seed.tolerance.drought,
              seed.tolerance.flood,
              seed.tolerance.salinity,
              seed.tolerance.heat,
            ].filter((v) => v === 'Verified High' || v === 'Verified Moderate').length;
            if (verifiedCount < 2) return false;
          }
        }
      }
      return true;
    });
  }, [searchQuery, activeCropLayers, filters]);

  const requestUserLocation = useCallback(async () => {
    if (!('geolocation' in navigator)) {
      setUserLocation({
        status: 'unavailable',
        coordinates: null,
        detectedStateId: null,
        detectedDistrictName: null,
        label: null,
        errorMessage: 'Geolocation is not supported by your browser. Please search or select a region manually.',
      });
      return;
    }

    setUserLocation((prev) => ({ ...prev, status: 'requesting', errorMessage: null }));

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lng = pos.coords.longitude;
        const lat = pos.coords.latitude;
        const polyMatch = findStateByCoordinates(lng, lat);

        let stateLabel: string | null = polyMatch?.name ?? null;
        let districtLabel: string | null = null;
        let matchedStateId: string | null = polyMatch?.id ?? null;

        try {
          const resp = await fetch(`/api/geo/reverse?lat=${lat}&lng=${lng}`);
          if (resp.ok) {
            const geo = (await resp.json()) as {
              state?: string | null;
              district?: string | null;
              locality?: string | null;
              country?: string | null;
            };
            if (geo.state) {
              stateLabel = geo.state;
              const matchedRegion = REGIONS.find(
                (r) => r.name.toLowerCase() === geo.state?.toLowerCase()
              );
              if (matchedRegion) matchedStateId = matchedRegion.id;
            }
            districtLabel = geo.district ?? geo.locality ?? null;
          }
        } catch {
          // Graceful fallback to local GeoJSON polygon lookup
        }

        const label =
          districtLabel && stateLabel
            ? `${districtLabel}, ${stateLabel}`
            : stateLabel ?? `${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E`;

        if (matchedStateId && REGIONS.some((r) => r.id === matchedStateId)) {
          setSelectedStateIdRaw(matchedStateId);
        }

        setUserLocation({
          status: 'granted',
          coordinates: [lng, lat],
          detectedStateId: matchedStateId,
          detectedDistrictName: districtLabel,
          label,
          errorMessage: null,
        });
      },
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        setUserLocation({
          status: denied ? 'denied' : 'error',
          coordinates: null,
          detectedStateId: null,
          detectedDistrictName: null,
          label: null,
          errorMessage: denied
            ? 'Location permission was denied. You can search or click any Indian state manually on the map.'
            : 'Unable to determine GPS position right now. Please select your region manually.',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  const clearUserLocation = useCallback(() => {
    setUserLocation({
      status: 'idle',
      coordinates: null,
      detectedStateId: null,
      detectedDistrictName: null,
      label: null,
      errorMessage: null,
    });
  }, []);

  const openSiaWithPrompt = useCallback((prompt: string) => {
    setSiaDraftPrompt(prompt);
    setIsSiaOpen(true);
  }, []);

  const clearSiaMessages = useCallback(() => {
    setSiaMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: 'Conversation reset. Ask Sia about regional seeds, climate stress tolerances, soil data, or marketplace FPO lots.',
      },
    ]);
  }, []);

  const appendSiaNotice = useCallback((text: string) => {
    setSiaMessages((prev) => [
      ...prev,
      { id: `n-${Date.now()}`, role: 'assistant', text, isError: true },
    ]);
  }, []);

  const sendSiaMessage = useCallback(
    async (rawText: string) => {
      const content = rawText.trim();
      if (!content || siaLoading) return;

      const userMsg: SiaChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: content,
      };
      const historySnapshot = [...siaMessages.filter((m) => !m.isError), userMsg];
      setSiaMessages((prev) => [...prev, userMsg]);
      setSiaLoading(true);

      try {
        const q = content.toLowerCase();
        const tokens = q.split(/\s+/).filter((t) => t.length > 2);
        const matchedSeeds = SEED_VARIETIES.filter((s) => {
          const hay = `${s.name} ${s.localNames.join(' ')} ${s.cropCategory} ${s.origin} ${s.states.join(' ')} ${s.tolerance.drought} ${s.tolerance.flood} ${s.tolerance.salinity} ${s.tolerance.heat}`.toLowerCase();
          return tokens.some((t) => hay.includes(t)) || s.states.includes(selectedRegion.id);
        }).slice(0, 7);

        const seedLines = matchedSeeds.map((s) => {
          const states = s.states.map((id) => REGIONS.find((r) => r.id === id)?.name ?? id).join(', ');
          return `SEED: ${s.name} (${s.botanicalName}, ${s.cropCategory}) | Local: ${s.localNames.join(', ')} | States: ${states} | Season: ${s.growingSeason} (${s.durationDays}) | Rain: ${s.rainfallRangeMm[0]}-${s.rainfallRangeMm[1]} mm | Temp: ${s.tempRangeC[0]}-${s.tempRangeC[1]}°C | Soils: ${s.soilRequirements.join(', ')} | Tolerances -> Drought: ${s.tolerance.drought}, Flood: ${s.tolerance.flood}, Salinity: ${s.tolerance.salinity}, Heat: ${s.tolerance.heat} | Missing: ${s.missingInformation.join('; ')} | Ref: ${s.researchReferences[0]?.source} (${s.researchReferences[0]?.year})`;
        });

        const districtLines = selectedRegion.districts
          .slice(0, 3)
          .map(
            (d) =>
              `DISTRICT: ${d.name} (${selectedRegion.name}) | Soil: ${d.soilType}, pH ${d.soilMetrics.ph ?? 'N/A'}, Rain ${d.avgRainfallMm} mm, Temp ${d.avgTempC}°C | Stressors: ${d.stressIndicators.join(', ')}`
          );

        const regionLine = `REGION: ${selectedRegion.name} (${selectedRegion.agroClimaticZone}) | Rain: ${selectedRegion.avgRainfallMm} mm (${selectedRegion.rainfallPeriod}) | Temp: ${selectedRegion.avgTempC}°C | Major Soil: ${selectedRegion.majorSoilType} (${selectedRegion.soilOverview.phRange} pH) | Risks: Drought=${selectedRegion.climateRisks.drought}, Flood=${selectedRegion.climateRisks.flood}, Heat=${selectedRegion.climateRisks.heatStress}, Salinity=${selectedRegion.climateRisks.salinity}`;

        const simLine = `SIMULATION_ACTIVE: Preset=${simulation.preset}, Rainfall=${simulation.rainfallMm}mm, Temp=${simulation.temperatureC}°C, Moisture=${simulation.soilMoisturePct}%, Irrigation=${simulation.irrigationAvailable ? 'ON' : 'OFF'}, Comparing=[${simulation.compareSeedIds.join(' vs ')}]`;

        const marketLines = MARKETPLACE_LISTINGS.slice(0, 4).map(
          (m) => `MARKETPLACE: ${m.title} | ₹${m.pricePerKg}/kg | Germ ${m.germinationPct}% | Stock ${m.stockKg}kg | FPO: ${m.fpoSupplier}`
        );

        const researchLines = RESEARCH_RECORDS.slice(0, 3).map(
          (r) => `RESEARCH: ${r.title} — ${r.authorsOrOrg} (${r.year})`
        );

        const ragContext = [
          regionLine,
          ...districtLines,
          ...seedLines,
          simLine,
          ...marketLines,
          ...researchLines,
        ]
          .filter(Boolean)
          .join('\n');

        const resp = await fetch('/api/sia/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: content,
            language: siaLanguage,
            history: historySnapshot.slice(-8).map((m) => ({ role: m.role, text: m.text })),
            ragContext,
            activeLocation: selectedRegion.name,
          }),
        });
        const json = await resp.json();
        if (!resp.ok) {
          setSiaMessages((prev) => [
            ...prev,
            {
              id: `e-${Date.now()}`,
              role: 'assistant',
              text: json.error || `HTTP ${resp.status}`,
              isError: true,
              errorCode: json.errorCode,
            },
          ]);
          return;
        }

        const replyText = String(json.reply || '');
        const mentionedSeeds = SEED_VARIETIES.filter((s) =>
          replyText.toLowerCase().includes(s.name.toLowerCase())
        ).map((s) => s.id);

        setSiaMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: replyText,
            matchedSeedIds: mentionedSeeds.slice(0, 4),
          },
        ]);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach Sia AI service.';
        setSiaMessages((prev) => [
          ...prev,
          { id: `e-${Date.now()}`, role: 'assistant', text: msg, isError: true },
        ]);
      } finally {
        setSiaLoading(false);
      }
    },
    [siaLoading, siaMessages, selectedRegion, simulation, siaLanguage]
  );

  const addToCart = useCallback((listing: MarketplaceListing, qty = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.listing.id === listing.id);
      if (existing) {
        return prev.map((i) =>
          i.listing.id === listing.id ? { ...i, quantityKg: i.quantityKg + qty } : i
        );
      }
      return [...prev, { listing, quantityKg: qty }];
    });
  }, []);

  const updateCartQty = useCallback((listingId: string, qty: number) => {
    if (qty <= 0) {
      setCartItems((prev) => prev.filter((i) => i.listing.id !== listingId));
      return;
    }
    setCartItems((prev) =>
      prev.map((i) => (i.listing.id === listingId ? { ...i, quantityKg: qty } : i))
    );
  }, []);

  const removeFromCart = useCallback((listingId: string) => {
    setCartItems((prev) => prev.filter((i) => i.listing.id !== listingId));
  }, []);

  const clearCart = useCallback(() => setCartItems([]), []);

  const cartCount = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.quantityKg, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.listing.pricePerKg * item.quantityKg, 0),
    [cartItems]
  );

  const value: AppStateContextValue = {
    activeScreen,
    history,
    navigate,
    goBack,
    selectedStateId,
    setSelectedStateId,
    selectedDistrictId,
    setSelectedDistrictId,
    selectedRegion,
    selectedSeedId,
    setSelectedSeedId,
    selectedSeed,
    openSeedProfile,
    openRegionProfile,
    compareSeedIds,
    toggleCompareSeed,
    clearCompareSeeds,
    savedSeedIds,
    toggleSaveSeed,
    searchQuery,
    setSearchQuery,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    mapMode,
    setMapMode,
    activeCropLayers,
    toggleCropLayer,
    setActiveCropLayers,
    filters,
    setFilters,
    resetFilters,
    activeFilterCount,
    filteredSeeds,
    isFilterOpen,
    setIsFilterOpen,
    userLocation,
    requestUserLocation,
    clearUserLocation,
    simulation,
    setSimulation,
    isDrawerOpen,
    setIsDrawerOpen,
    isDemoOpen,
    setIsDemoOpen,
    isSiaOpen,
    setIsSiaOpen,
    siaLanguage,
    setSiaLanguage,
    siaDraftPrompt,
    setSiaDraftPrompt,
    openSiaWithPrompt,
    siaMessages,
    siaLoading,
    sendSiaMessage,
    clearSiaMessages,
    appendSiaNotice,
    moreSubPage,
    setMoreSubPage,
    unitsSystem,
    setUnitsSystem,
    userName,
    setUserName,
    cartItems,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    cartCount,
    cartSubtotal,
    isAlertsOpen,
    setIsAlertsOpen,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
