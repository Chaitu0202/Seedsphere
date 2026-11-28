import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Box,
  CloudSun,
  Compass,
  GitCompare,
  Leaf,
  Network,
  Satellite,
  Sprout,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { ScreenId } from '../types/seedsphere';

export const DirectoryScreen: React.FC = () => {
  const { navigate } = useAppState();

  const modules: Array<{
    num: string;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    target: ScreenId;
  }> = [
    {
      num: '01',
      title: 'Traditional Seed Varieties',
      desc: 'Search and explore documented Indian landraces, farmer varieties, and stress tolerances.',
      icon: Leaf,
      target: 'varieties',
    },
    {
      num: '02',
      title: 'Climate Intelligence',
      desc: 'Historical rainfall, temperature trends, NASA POWER climatology, and scenario simulations.',
      icon: CloudSun,
      target: 'climate',
    },
    {
      num: '03',
      title: 'Soil Information',
      desc: 'Regional soil classifications, SoilGrids point queries, horizon profiles, and crop suitability.',
      icon: Sprout,
      target: 'soil',
    },
    {
      num: '04',
      title: 'Seed Recommendations',
      desc: 'Multi-criteria explainable AI seed ranking with transparent factor attributions.',
      icon: BarChart3,
      target: 'recommendations',
    },
    {
      num: '05',
      title: 'Satellite Intelligence',
      desc: 'Sentinel-2 & MODIS NDVI layers, acquisition provenance, and vegetation dynamics.',
      icon: Satellite,
      target: 'satellite',
    },
    {
      num: '06',
      title: 'Geospatial Exploration',
      desc: 'Interactive MapLibre India map with state/district selection and crop distribution layers.',
      icon: Compass,
      target: 'explore',
    },
    {
      num: '07',
      title: '3D Digital Twin',
      desc: 'Interactive Three.js agricultural terrain, soil horizons, and flood/drought simulations.',
      icon: Box,
      target: 'simulation-3d',
    },
    {
      num: '08',
      title: 'Seed Comparison',
      desc: 'Side-by-side radar charts and trait tables comparing up to 4 traditional varieties.',
      icon: GitCompare,
      target: 'comparison',
    },
    {
      num: '09',
      title: 'Agricultural Knowledge Graph',
      desc: 'Interactive network connecting varieties, crops, soils, climate zones, and citations.',
      icon: Network,
      target: 'knowledge-graph',
    },
    {
      num: '10',
      title: 'Research & Documentation',
      desc: 'Peer-reviewed seed studies, PPV&FRA registries, Earth observation docs, and model cards.',
      icon: BookOpen,
      target: 'research',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
          SeedSphere Intelligence Directory
        </h1>
        <p className="text-xs sm:text-sm text-[#66746B] mt-1">
          All 10 agricultural biodiversity, geospatial, climate, and AI modules in one place.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.num}
              type="button"
              onClick={() => navigate(m.target)}
              className="rounded-3xl bg-white border border-[#DCE6D8] p-5 text-left hover:border-[#76B943] hover:bg-[#EAF2E5]/35 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs font-semibold text-[#488D2B]">
                    {m.num}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-[#EAF2E5] flex items-center justify-center text-[#173B2B]">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <h2 className="font-display text-base font-bold text-[#152A21]">{m.title}</h2>
                <p className="text-xs text-[#66746B] leading-relaxed">{m.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#173B2B]">
                <span>Open Module</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
