import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  FileText,
  Globe,
  HelpCircle,
  Info,
  Mail,
  MessageSquare,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { SEED_VARIETIES } from '../data/seedSphereData';
import { SiaLanguage } from '../types/seedsphere';

interface MorePageMeta {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ITEMS: MorePageMeta[] = [
  { id: 'about-seedsphere', title: 'About SeedSphere', subtitle: 'Mission & agrobiodiversity preservation', icon: Info },
  { id: 'about-sia', title: 'About Sia', subtitle: 'Multilingual RAG agricultural assistant', icon: MessageSquare },
  { id: 'tech-stack', title: 'Technology Stack', subtitle: 'MapLibre GL, Three.js, Recharts & Gemini AI', icon: Cpu },
  { id: 'data-sources', title: 'Data Sources', subtitle: 'NASA POWER, SoilGrids, Sentinel-2, ICAR & PPV&FRA', icon: Database },
  { id: 'partners', title: 'Research Partners', subtitle: 'Agricultural universities & community seed banks', icon: Users },
  { id: 'settings', title: 'Settings', subtitle: 'Measurement units, search history & filter resets', icon: Settings },
  { id: 'language', title: 'Language Preferences', subtitle: 'English, Telugu, Hindi & Tamil for Sia', icon: Globe },
  { id: 'privacy', title: 'Privacy Policy', subtitle: 'Geolocation handling & data stewardship', icon: Shield },
  { id: 'terms', title: 'Terms and Conditions', subtitle: 'Scientific advisory disclaimer & usage', icon: FileText },
  { id: 'help', title: 'Help & Support', subtitle: 'Guides, FAQs & troubleshooting', icon: HelpCircle },
  { id: 'contact', title: 'Contact', subtitle: 'Reach the SeedSphere research team', icon: Mail },
];

export const MoreScreen: React.FC = () => {
  const {
    moreSubPage,
    setMoreSubPage,
    siaLanguage,
    setSiaLanguage,
    unitsSystem,
    setUnitsSystem,
    clearRecentSearches,
    resetFilters,
    setIsSiaOpen,
    userName,
    setUserName,
    savedSeedIds,
    openSeedProfile,
  } = useAppState();

  const [contactSent, setContactSent] = useState(false);
  const [contactMsg, setContactMsg] = useState('');

  if (moreSubPage) {
    const active =
      moreSubPage === 'saved'
        ? { id: 'saved', title: 'Saved Seed Varieties', subtitle: 'Bookmarked traditional landraces & accessions' }
        : ITEMS.find((i) => i.id === moreSubPage) ?? ITEMS[0];
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-5">
        <button
          type="button"
          onClick={() => setMoreSubPage(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#173B2B] hover:text-[#488D2B] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to More</span>
        </button>

        <div className="rounded-3xl bg-white border border-[#DCE6D8] p-6 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#152A21]">{active.title}</h1>
          <p className="text-xs text-[#66746B]">{active.subtitle}</p>

          {moreSubPage === 'about-seedsphere' && (
            <div className="space-y-3 text-sm text-[#152A21]/90 leading-relaxed">
              <p>
                SeedSphere is an agricultural biodiversity and climate intelligence platform built around India’s traditional crop landraces—including heritage rices, dryland millets, pulses, and oilseeds.
              </p>
              <p>
                Every recommendation and regional profile explicitly separates peer-reviewed agronomic facts, open Earth observation measurements, deterministic model suitability estimates, and unverified knowledge gaps.
              </p>
            </div>
          )}

          {moreSubPage === 'about-sia' && (
            <div className="space-y-4 text-sm text-[#152A21]/90 leading-relaxed">
              <p>
                Sia is SeedSphere’s Retrieval-Augmented Generation (RAG) assistant powered by Gemini 4 Hydrogen. Before answering, Sia retrieves relevant traditional variety records, state climate baselines, and soil profiles so her answers remain grounded in documented agricultural evidence.
              </p>
              <button
                type="button"
                onClick={() => setIsSiaOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold cursor-pointer"
              >
                Open Sia Assistant
              </button>
            </div>
          )}

          {moreSubPage === 'tech-stack' && (
            <ul className="space-y-2 text-sm text-[#152A21] list-disc pl-5">
              <li>Frontend: React 19, TypeScript, Tailwind CSS v4</li>
              <li>Geospatial Mapping: MapLibre GL JS + India GeoJSON boundaries + Esri/CARTO tiles</li>
              <li>3D Digital Twin: Three.js WebGL with RoomEnvironment PBR & OrbitControls</li>
              <li>Data Visualization: Recharts & custom interactive SVG Knowledge Graph</li>
              <li>AI & Earth Observation APIs: Server-side @google/genai, NASA POWER v2, ISRIC SoilGrids v2.0, OSM Nominatim</li>
            </ul>
          )}

          {moreSubPage === 'data-sources' && (
            <ul className="space-y-2.5 text-sm text-[#152A21] list-disc pl-5">
              <li><strong>NASA POWER (LaRC):</strong> Live climatology API for temperature, precipitation, and relative humidity.</li>
              <li><strong>ISRIC SoilGrids v2.0:</strong> 250m global soil grid for pH, organic carbon, nitrogen, clay, and sand fractions.</li>
              <li><strong>Sentinel-2 & MODIS:</strong> Copernicus optical mosaic and vegetation phenology concepts.</li>
              <li><strong>ICAR-NBPGR / IIMR / NRRI / PPV&FRA:</strong> Traditional variety origins, farmer registrations, and stress trait documentation.</li>
            </ul>
          )}

          {moreSubPage === 'partners' && (
            <p className="text-sm text-[#152A21]/90 leading-relaxed">
              SeedSphere aligns its dataset schema with public germplasm registries curated by ICAR-NBPGR, ICAR-IIMR, ICAR-NRRI, ICRISAT, TNAU, KAU, ANGRAU, PJTSAU, and community seed bank networks such as MSSRF Koraput.
            </p>
          )}

          {moreSubPage === 'saved' && (
            <div className="space-y-2.5">
              {savedSeedIds.length === 0 ? (
                <p className="text-sm text-[#66746B]">
                  No varieties bookmarked yet. Save varieties from Explore or Seed Profiles.
                </p>
              ) : (
                savedSeedIds.map((sid) => {
                  const seed = SEED_VARIETIES.find((s) => s.id === sid);
                  if (!seed) return null;
                  return (
                    <button
                      key={seed.id}
                      type="button"
                      onClick={() => openSeedProfile(seed.id)}
                      className="w-full rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] hover:border-[#76B943] p-3 flex items-center justify-between text-left cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#152A21]">{seed.name}</p>
                        <p className="text-xs text-[#66746B]">
                          {seed.cropCategory} · {seed.growingSeason} · {seed.origin}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#66746B]" />
                    </button>
                  );
                })
              )}
            </div>
          )}

          {moreSubPage === 'settings' && (
            <div className="space-y-4 text-sm">
              <div className="py-2 border-b border-[#DCE6D8] space-y-1.5">
                <label htmlFor="profile-name-input" className="block font-semibold text-[#152A21]">
                  Workspace Display Name
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full max-w-sm h-10 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-sm text-[#152A21]"
                />
              </div>
              <div className="flex items-center justify-between py-2 border-b border-[#DCE6D8]">
                <div>
                  <div className="font-semibold text-[#152A21]">Measurement Units</div>
                  <div className="text-xs text-[#66746B]">Switch rainfall and temperature display units</div>
                </div>
                <div className="inline-flex p-1 rounded-xl bg-[#EAF2E5]">
                  {(['metric', 'imperial'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnitsSystem(u)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        unitsSystem === u ? 'bg-[#173B2B] text-white' : 'text-[#152A21]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="px-4 py-2 rounded-xl border border-[#DCE6D8] text-xs font-semibold hover:bg-[#EAF2E5] cursor-pointer"
                >
                  Clear Recent Search History
                </button>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-xl border border-[#DCE6D8] text-xs font-semibold hover:bg-[#EAF2E5] cursor-pointer"
                >
                  Reset Active Map Filters
                </button>
              </div>
            </div>
          )}

          {moreSubPage === 'language' && (
            <div className="space-y-3">
              <p className="text-xs text-[#66746B]">
                Select the response language used by Sia (AI Agricultural Assistant) and voice synthesis.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    ['en', 'English'],
                    ['te', 'తెలుగు (Telugu)'],
                    ['hi', 'हिन्दी (Hindi)'],
                    ['ta', 'தமிழ் (Tamil)'],
                  ] as Array<[SiaLanguage, string]>
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setSiaLanguage(code)}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                      siaLanguage === code
                        ? 'bg-[#173B2B] text-white border-[#173B2B]'
                        : 'bg-[#F8FAF4] text-[#152A21] border-[#DCE6D8]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {moreSubPage === 'privacy' && (
            <p className="text-sm text-[#152A21]/90 leading-relaxed">
              Browser geolocation coordinates are requested strictly when you click “Locate Me” or “Detect My Location”. Coordinates are used only to reverse-geocode your district/state and query public NASA POWER / SoilGrids APIs. No personal tracking profile is persisted on external servers.
            </p>
          )}

          {moreSubPage === 'terms' && (
            <p className="text-sm text-[#152A21]/90 leading-relaxed">
              SeedSphere suitability scores, climate perturbation curves, and 3D stress visuals are decision-support tools. Farmers and agronomists should consult local Krishi Vigyan Kendra (KVK) extension advisories before large-scale sowing decisions.
            </p>
          )}

          {moreSubPage === 'help' && (
            <div className="space-y-2 text-sm text-[#152A21]/90">
              <p><strong>Map not zooming?</strong> Use the + / - buttons or pinch/scroll directly on the MapLibre canvas.</p>
              <p><strong>Location permission denied?</strong> Use the top search bar or state selector pills to explore any region manually.</p>
              <p><strong>Need variety guidance?</strong> Tap the floating Sia button in the bottom-right corner anytime.</p>
            </div>
          )}

          {moreSubPage === 'contact' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!contactMsg.trim()) return;
                setContactSent(true);
                setContactMsg('');
              }}
              className="space-y-3"
            >
              <textarea
                rows={3}
                value={contactMsg}
                onChange={(e) => setContactMsg(e.target.value)}
                placeholder="Share regional seed accession feedback, data corrections, or research partnership inquiries..."
                className="w-full rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-3 text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold cursor-pointer"
              >
                Submit Feedback
              </button>
              {contactSent && (
                <p className="text-xs font-medium text-[#488D2B]">
                  Thank you — your message has been recorded for the SeedSphere curation team.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
          More & Platform Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#66746B] mt-1">
          Documentation, data provenance, language preferences, and support.
        </p>
      </div>

      <div className="rounded-3xl bg-white border border-[#DCE6D8] divide-y divide-[#DCE6D8]/70 overflow-hidden">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setMoreSubPage(item.id)}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-[#EAF2E5]/55 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EAF2E5] flex items-center justify-center text-[#173B2B] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#152A21]">{item.title}</div>
                  <div className="text-xs text-[#66746B] truncate">{item.subtitle}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#66746B] shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
