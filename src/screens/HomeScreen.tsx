import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  Box,
  Check,
  CloudRain,
  CloudSun,
  GitCompare,
  Layers,
  Leaf,
  Map as MapIcon,
  Mic,
  Satellite,
  Send,
  ShoppingBag,
  ShoppingCart,
  Sprout,
  Star,
  Thermometer,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppState } from '../context/AppStateContext';
import {
  ASSETS,
  MARKETPLACE_LISTINGS,
  REGIONS,
  SEED_VARIETIES,
  computeRecommendations,
} from '../data/seedSphereData';
import { IndiaMap, NasaDatasetLayer } from '../components/IndiaMap';
import { ScreenId } from '../types/seedsphere';

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

const ScoreRing: React.FC<{ value: number }> = ({ value }) => {
  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;

  return (
    <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
      <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="#EAF2E5"
          strokeWidth="3.5"
        />
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          stroke="#488D2B"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-mono-tabular text-[11px] font-bold text-[#152A21]">
        {value}%
      </span>
    </div>
  );
};

export const HomeScreen: React.FC = () => {
  const {
    userName,
    navigate,
    selectedRegion,
    openRegionProfile,
    openSeedProfile,
    openSiaWithPrompt,
    setIsSiaOpen,
    mapMode,
    setMapMode,
    addToCart,
    unitsSystem,
    siaMessages,
    siaLoading,
    sendSiaMessage,
  } = useAppState();

  const [dashboardNasaLayer, setDashboardNasaLayer] = useState<NasaDatasetLayer>('biome');
  const [siaInlineInput, setSiaInlineInput] = useState('');
  const [addedLotId, setAddedLotId] = useState<string | null>(null);

  const recommendations = useMemo(
    () => computeRecommendations({ region: selectedRegion }).slice(0, 3),
    [selectedRegion]
  );

  const featuredListings = MARKETPLACE_LISTINGS.slice(0, 3);

  const sixMonthRain = useMemo(
    () => selectedRegion.monthlyClimate.slice(0, 6),
    [selectedRegion]
  );

  const peakRainPoint = useMemo(() => {
    return sixMonthRain.reduce(
      (best, cur) => (cur.rainfallMm > best.rainfallMm ? cur : best),
      sixMonthRain[0]
    );
  }, [sixMonthRain]);

  const formattedRain =
    unitsSystem === 'metric'
      ? `${selectedRegion.avgRainfallMm} mm`
      : `${(selectedRegion.avgRainfallMm / 25.4).toFixed(1)} in`;
  const formattedTemp =
    unitsSystem === 'metric'
      ? `${selectedRegion.avgTempC}°C`
      : `${Math.round((selectedRegion.avgTempC * 9) / 5 + 32)}°F`;

  const activeMapTab: 'map' | 'satellite' | 'ndvi' =
    mapMode === 'satellite'
      ? 'satellite'
      : dashboardNasaLayer === 'ndvi'
        ? 'ndvi'
        : 'map';

  const handleMapTab = (tab: 'map' | 'satellite' | 'ndvi') => {
    if (tab === 'satellite') {
      setMapMode('satellite');
      setDashboardNasaLayer('biome');
    } else if (tab === 'ndvi') {
      setMapMode('map');
      setDashboardNasaLayer('ndvi');
    } else {
      setMapMode('map');
      setDashboardNasaLayer('biome');
    }
  };

  const handleInlineSiaAsk = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const prompt = siaInlineInput.trim();
    if (!prompt || siaLoading) return;
    setSiaInlineInput('');
    await sendSiaMessage(prompt);
  };

  const latestUserTurn = useMemo(
    () => [...siaMessages].reverse().find((m) => m.role === 'user'),
    [siaMessages]
  );
  const latestAssistantTurn = useMemo(
    () => [...siaMessages].reverse().find((m) => m.role === 'assistant' && m.id !== 'welcome'),
    [siaMessages]
  );

  const handleQuickAddCart = (lot: (typeof MARKETPLACE_LISTINGS)[number]) => {
    addToCart(lot, 1);
    setAddedLotId(lot.id);
    window.setTimeout(() => setAddedLotId((c) => (c === lot.id ? null : c)), 1400);
  };

  const categories: Array<{
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    target: ScreenId;
  }> = [
    { title: 'Traditional Varieties', icon: Leaf, target: 'varieties' },
    { title: 'Climate Profile', icon: CloudSun, target: 'climate' },
    { title: 'Soil Information', icon: Sprout, target: 'soil' },
    { title: 'Seed Recommendations', icon: BarChart3, target: 'recommendations' },
    { title: '3D Simulation', icon: Box, target: 'simulation-3d' },
  ];

  const defaultQuestion = `Which traditional rice or millet varieties fit ${selectedRegion.name}?`;
  const defaultAnswer =
    recommendations.length > 0
      ? `Based on ${selectedRegion.name}'s ${selectedRegion.majorSoilType.toLowerCase()} and ${formattedRain} rainfall, top documented matches include ${recommendations
          .slice(0, 2)
          .map((r) => r.seed.name)
          .join(' and ')}.`
      : 'Based on regional climate and soil data, view curated traditional varieties below.';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-4 pb-24 lg:pb-10 space-y-5">
      {/* 1. Lush Greeting Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-[#DCE6D8] bg-[#EAF2E5]">
        <img
          src={ASSETS.terracedHills}
          alt="Sunlit Indian agricultural terraces"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#F8FAF4] via-[#F8FAF4]/88 to-[#F8FAF4]/20"
        />

        <div className="relative z-10 p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold leading-tight tracking-tight text-[#152A21] text-balance">
              {getTimeGreeting()}, {userName}!
            </h1>
            <p className="text-sm sm:text-base font-medium text-[#152A21]/80">
              Explore. Analyse. Grow.
            </p>
          </div>

          <div className="self-start md:self-center rounded-2xl bg-[#F8FAF4]/85 backdrop-blur-md border border-white/70 px-4 py-3 shadow-xs max-w-xs">
            <p className="text-xs sm:text-sm font-medium text-[#152A21] leading-snug flex items-start gap-2">
              <Sprout className="w-4 h-4 text-[#488D2B] shrink-0 mt-0.5" />
              <span>“Traditional Seeds. A Sustainable Tomorrow.”</span>
            </p>
          </div>
        </div>
      </section>

      {/* 2. 4-Column KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            value: '1.2L+',
            label: 'Traditional Varieties',
            sub: `${SEED_VARIETIES.length} Curated Profiles`,
            icon: Leaf,
            onClick: () => navigate('varieties'),
          },
          {
            value: '28 States',
            label: 'Mapped Coverage',
            sub: `${REGIONS.length} Detailed Profiles`,
            icon: MapIcon,
            onClick: () => navigate('directory'),
          },
          {
            value: 'NASA + ESA',
            label: 'Satellite Data',
            sub: 'MODIS · GPM · SMAP',
            icon: Satellite,
            onClick: () => navigate('satellite'),
          },
          {
            value: '95%',
            label: 'Prediction Accuracy',
            sub: 'Explainable Seed AI',
            icon: Star,
            onClick: () => navigate('recommendations'),
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="rounded-2xl bg-white border border-[#DCE6D8] hover:border-[#76B943] px-4 py-3.5 flex items-center gap-3.5 text-left transition-colors shadow-[0_1px_6px_rgba(21,42,33,0.03)] cursor-pointer"
            >
              <span className="w-10 h-10 rounded-xl bg-[#EAF2E5] flex items-center justify-center text-[#488D2B] shrink-0">
                <Icon className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <span className="block font-display font-mono-tabular text-lg sm:text-xl font-bold text-[#152A21] leading-tight truncate">
                  {kpi.value}
                </span>
                <span className="block text-xs font-medium text-[#66746B] truncate">
                  {kpi.label}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* 3. Main 3-Column Bento Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: India's Agricultural Intelligence Map */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-[#DCE6D8] p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#152A21]">
              India’s Agricultural Intelligence
            </h2>
            <div className="inline-flex items-center p-0.5 rounded-full bg-[#F8FAF4] border border-[#DCE6D8]">
              {(['map', 'satellite', 'ndvi'] as const).map((tab) => {
                const active = activeMapTab === tab;
                const label = tab === 'map' ? 'Map' : tab === 'satellite' ? 'Satellite' : 'NDVI';
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleMapTab(tab)}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#173B2B] text-white font-semibold'
                        : 'text-[#66746B] hover:text-[#152A21]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <IndiaMap
            variant="home"
            heightClass="h-[310px] sm:h-[345px]"
            externalDataset={dashboardNasaLayer}
            hideTopControls
            controlsSide="right"
          />
        </div>

        {/* Center: Regional Insights */}
        <div className="lg:col-span-4 rounded-3xl bg-white border border-[#DCE6D8] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#152A21] truncate">
              Regional Insights – {selectedRegion.name}
            </h2>
            <button
              type="button"
              onClick={() => openRegionProfile(selectedRegion.id)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#488D2B] hover:text-[#173B2B] shrink-0 cursor-pointer whitespace-nowrap"
            >
              <span>View Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-2xl overflow-hidden border border-[#DCE6D8] h-28 bg-[#EAF2E5]">
            <img
              src={selectedRegion.imageUrl}
              alt={`${selectedRegion.name} agricultural terrain`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-2.5 text-center">
              <CloudRain className="w-4 h-4 text-[#488D2B] mx-auto mb-1" />
              <span className="block font-mono-tabular text-xs sm:text-sm font-bold text-[#152A21]">
                {formattedRain}
              </span>
              <span className="block text-[10px] text-[#66746B]">Rainfall</span>
            </div>
            <div className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-2.5 text-center">
              <Thermometer className="w-4 h-4 text-[#EB7D34] mx-auto mb-1" />
              <span className="block font-mono-tabular text-xs sm:text-sm font-bold text-[#152A21]">
                {formattedTemp}
              </span>
              <span className="block text-[10px] text-[#66746B]">Avg. Temp</span>
            </div>
            <div className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-2.5 text-center">
              <Layers className="w-4 h-4 text-[#488D2B] mx-auto mb-1" />
              <span className="block text-xs sm:text-sm font-bold text-[#152A21] truncate">
                {selectedRegion.majorSoilType.replace(' Soil', '')} Soil
              </span>
              <span className="block text-[10px] text-[#66746B]">Major Type</span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-[#152A21]">Rainfall Trend (mm)</span>
              <span className="px-2 py-0.5 rounded-full bg-[#173B2B] text-white font-mono-tabular text-[10px] font-semibold">
                Peak {peakRainPoint?.rainfallMm ?? 0} mm
              </span>
            </div>
            <div className="h-24">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sixMonthRain}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE6D8" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#66746B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#66746B' }} width={26} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="rainfallMm"
                    name="Rainfall (mm)"
                    stroke="#2E9E4B"
                    strokeWidth={2}
                    fill="#76B943"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right: Embedded Sia AI Assistant Widget */}
        <div className="lg:col-span-3 rounded-3xl bg-white border border-[#DCE6D8] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#DCE6D8]/70">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#EAF2E5] border border-[#DCE6D8] flex items-center justify-center text-[#488D2B]">
                <Bot className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display text-sm font-semibold text-[#152A21] leading-none">
                  Sia
                </h2>
                <span className="text-[11px] text-[#66746B]">Your Agri Assistant</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsSiaOpen(true)}
              className="text-[11px] font-medium text-[#488D2B] hover:text-[#173B2B] cursor-pointer"
            >
              Expand
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto max-h-56 pr-0.5">
            <div className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-2.5 text-xs text-[#152A21] leading-snug">
              {latestUserTurn?.text ?? defaultQuestion}
            </div>
            <div
              className={`rounded-2xl border p-3 space-y-2 ${
                latestAssistantTurn?.isError
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-[#EAF2E5]/75 border-[#DCE6D8]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#173B2B]">
                <Leaf className="w-3.5 h-3.5 text-[#488D2B]" />
                <span>SeedSphere AI Guidance</span>
              </div>
              <p className="text-xs text-[#152A21] leading-relaxed whitespace-pre-wrap">
                {siaLoading
                  ? 'Analyzing regional seed & climate records...'
                  : latestAssistantTurn?.text ?? defaultAnswer}
              </p>
              <button
                type="button"
                onClick={() => navigate('varieties')}
                className="w-full py-1.5 px-3 rounded-full bg-white border border-[#DCE6D8] hover:bg-[#F8FAF4] text-xs font-medium text-[#152A21] inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>View Varieties</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          <form onSubmit={handleInlineSiaAsk} className="flex items-center gap-1.5 pt-1">
            <input
              type="text"
              value={siaInlineInput}
              onChange={(e) => setSiaInlineInput(e.target.value)}
              placeholder="Ask Sia anything..."
              className="flex-1 min-w-0 h-9 px-3 rounded-full bg-[#F8FAF4] border border-[#DCE6D8] text-xs text-[#152A21] focus:outline-none focus:border-[#173B2B]"
            />
            <button
              type="submit"
              disabled={!siaInlineInput.trim() || siaLoading}
              aria-label="Send message to Sia"
              className="w-9 h-9 rounded-full bg-[#173B2B] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openSiaWithPrompt(`Recommend drought-resilient seeds for ${selectedRegion.name}`)}
              aria-label="Open Sia voice and full assistant"
              className="w-9 h-9 rounded-full bg-[#488D2B] hover:bg-[#173B2B] text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </section>

      {/* 4. Middle Row: Explore by Category + SeedSphere Marketplace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Explore by Category */}
        <div className="lg:col-span-5 rounded-3xl bg-white border border-[#DCE6D8] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#152A21]">
              Explore by Category
            </h2>
            <button
              type="button"
              onClick={() => navigate('directory')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#488D2B] hover:text-[#173B2B] cursor-pointer"
            >
              <span>See All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-5 gap-2">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.title}
                  type="button"
                  onClick={() => navigate(cat.target)}
                  className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] hover:border-[#76B943] hover:bg-[#EAF2E5]/60 p-3 flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-xl bg-white border border-[#DCE6D8] flex items-center justify-center text-[#488D2B]">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-medium text-[#152A21] leading-tight">
                    {cat.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SeedSphere Marketplace Strip */}
        <div className="lg:col-span-7 rounded-3xl bg-white border border-[#DCE6D8] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#488D2B]" />
              <h2 className="font-display text-base font-semibold text-[#152A21]">
                SeedSphere Marketplace
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('marketplace')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#488D2B] hover:text-[#173B2B] cursor-pointer"
            >
              <span>View Store</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {featuredListings.map((lot) => {
              const added = addedLotId === lot.id;
              return (
                <div
                  key={lot.id}
                  className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] hover:border-[#76B943] overflow-hidden flex flex-col transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => openSeedProfile(lot.seedId)}
                    className="h-24 w-full overflow-hidden bg-[#EAF2E5] cursor-pointer"
                  >
                    <img
                      src={lot.imageUrl}
                      alt={lot.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                  <div className="p-2.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openSeedProfile(lot.seedId)}
                        className="block text-xs font-semibold text-[#152A21] truncate hover:text-[#488D2B] cursor-pointer text-left"
                      >
                        {lot.title}
                      </button>
                      <span className="block font-mono-tabular text-xs font-bold text-[#173B2B] mt-0.5">
                        {lot.unitLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#66746B] mt-0.5">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span className="font-mono-tabular">{lot.rating}</span>
                        <span>({(lot.reviewCount / 1000).toFixed(1)}k)</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickAddCart(lot)}
                      aria-label={`Add ${lot.title} to basket`}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-white transition-colors shrink-0 cursor-pointer ${
                        added ? 'bg-[#488D2B]' : 'bg-[#173B2B] hover:bg-[#488D2B]'
                      }`}
                    >
                      {added ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Bottom Row: AI Recommendations, Key Alerts, Quick Actions, Promo CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* AI Seed Recommendations */}
        <div className="lg:col-span-4 rounded-3xl bg-white border border-[#DCE6D8] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <Sprout className="w-4 h-4 text-[#488D2B]" />
                <h2 className="font-display text-sm sm:text-base font-semibold text-[#152A21]">
                  AI Seed Recommendations
                </h2>
              </div>
              <p className="text-[11px] text-[#66746B]">
                Based on {selectedRegion.name} & soil fit
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('recommendations')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#488D2B] hover:text-[#173B2B] cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            {recommendations.map((rec) => (
              <button
                key={rec.seed.id}
                type="button"
                onClick={() => openSeedProfile(rec.seed.id)}
                className="w-full rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] hover:border-[#76B943] p-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={rec.seed.imageUrl}
                    alt={rec.seed.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-11 rounded-xl object-cover shrink-0 border border-[#DCE6D8]"
                  />
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-[#152A21] truncate">
                      {rec.seed.name}
                    </span>
                    <span className="block text-[11px] text-[#488D2B] truncate">
                      {rec.seed.cropCategory} · {rec.seed.growingSeason}
                    </span>
                  </div>
                </div>
                <ScoreRing value={rec.suitabilityScore} />
              </button>
            ))}
          </div>
        </div>

        {/* Key Alerts */}
        <div className="lg:col-span-3 rounded-3xl bg-white border border-[#DCE6D8] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm sm:text-base font-semibold text-[#152A21]">
              Key Alerts
            </h2>
            <button
              type="button"
              onClick={() => navigate('climate')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#488D2B] hover:text-[#173B2B] cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => navigate('climate')}
              className="w-full flex items-start justify-between gap-2 p-2.5 rounded-2xl bg-[#F8FAF4] hover:bg-[#EAF2E5]/60 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#152A21] truncate">
                    Drought Risk – {selectedRegion.climateRisks.drought}
                  </p>
                  <p className="text-[11px] text-[#66746B] truncate">
                    in parts of {selectedRegion.code}
                  </p>
                </div>
              </div>
              <span className="text-[10px] text-[#66746B] shrink-0">Live</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('climate')}
              className="w-full flex items-start justify-between gap-2 p-2.5 rounded-2xl bg-[#F8FAF4] hover:bg-[#EAF2E5]/60 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-full bg-blue-100 text-[#263C91] flex items-center justify-center shrink-0">
                  <CloudRain className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#152A21] truncate">
                    Flood Risk – {selectedRegion.climateRisks.flood}
                  </p>
                  <p className="text-[11px] text-[#66746B] truncate">
                    Peak {peakRainPoint?.month}: {peakRainPoint?.rainfallMm} mm
                  </p>
                </div>
              </div>
              <span className="text-[10px] text-[#66746B] shrink-0">Baseline</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('varieties')}
              className="w-full flex items-start justify-between gap-2 p-2.5 rounded-2xl bg-[#F8FAF4] hover:bg-[#EAF2E5]/60 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-full bg-[#EAF2E5] text-[#488D2B] flex items-center justify-center shrink-0">
                  <Sprout className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#152A21] truncate">
                    Best Time to Sow
                  </p>
                  <p className="text-[11px] text-[#66746B] truncate">
                    Kharif & Rabi Season Ready
                  </p>
                </div>
              </div>
              <span className="text-[10px] text-[#66746B] shrink-0">Calendar</span>
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-2 rounded-3xl bg-white border border-[#DCE6D8] p-4 space-y-2.5">
          <h2 className="font-display text-sm sm:text-base font-semibold text-[#152A21]">
            Quick Actions
          </h2>
          <div className="space-y-2">
            {[
              { label: 'Compare Seeds', icon: GitCompare, onClick: () => navigate('comparison') },
              { label: 'Run 3D Simulation', icon: Box, onClick: () => navigate('simulation-3d') },
              { label: 'Ask Sia', icon: Bot, onClick: () => setIsSiaOpen(true) },
              { label: 'Explore Marketplace', icon: ShoppingBag, onClick: () => navigate('marketplace') },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  type="button"
                  onClick={act.onClick}
                  className="w-full px-3 py-2.5 rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] hover:border-[#76B943] hover:bg-[#EAF2E5]/60 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <Icon className="w-4 h-4 text-[#488D2B] shrink-0" />
                  <span className="text-xs font-medium text-[#152A21] truncate">
                    {act.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Future of Agriculture Promo Card */}
        <div className="lg:col-span-3 relative rounded-3xl overflow-hidden border border-[#DCE6D8] min-h-[200px] flex flex-col justify-between p-5">
          <img
            src={ASSETS.paddyField}
            alt="Vibrant paddy terraces across India"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#152A21]/92 via-[#152A21]/55 to-[#152A21]/30"
          />
          <div className="relative z-10 mt-auto space-y-3">
            <h2 className="font-display text-lg font-semibold text-white leading-snug">
              The Future of Agriculture Begins with SeedSphere
            </h2>
            <button
              type="button"
              onClick={() => navigate('explore')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#152A21] text-xs font-semibold hover:bg-[#EAF2E5] transition-colors cursor-pointer"
            >
              <span>Explore More</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
