import React, { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Search, X } from 'lucide-react';
import { ASSETS, RESEARCH_RECORDS } from '../data/seedSphereData';
import { ResearchRecord } from '../types/seedsphere';

const CATEGORIES: Array<'All' | ResearchRecord['category']> = [
  'All',
  'Traditional Seed Research',
  'Scientific Publications',
  'Agricultural Reports',
  'Climate Datasets',
  'Satellite Data Docs',
  'Research Institutions',
  'Model Documentation',
];

export const ResearchScreen: React.FC = () => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | ResearchRecord['category']>('All');
  const [selectedRecord, setSelectedRecord] = useState<ResearchRecord | null>(null);

  const filtered = useMemo(() => {
    return RESEARCH_RECORDS.filter((rec) => {
      if (activeCategory !== 'All' && rec.category !== activeCategory) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${rec.title} ${rec.authorsOrOrg} ${rec.summary} ${rec.tags.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [query, activeCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-5">
      {/* Header Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-[#DCE6D8] h-40 sm:h-48">
        <img
          src={ASSETS.terracedHills}
          alt="Terraced agricultural landscape"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#152A21]/90 via-[#152A21]/70 to-transparent flex items-center px-6 sm:px-8">
          <div className="max-w-xl space-y-1.5 text-white">
            <div className="inline-flex items-center gap-1.5 text-xs text-[#A4E063] font-semibold">
              <BookOpen className="w-4 h-4" />
              <span>Research & Scientific Documentation</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Evidence Library & Dataset Provenance
            </h1>
            <p className="text-xs sm:text-sm text-white/85">
              Peer-reviewed biodiversity studies, ICAR/PPV&FRA registries, NASA/ESA documentation, and SeedSphere model cards.
            </p>
          </div>
        </div>
      </section>

      {/* Search */}
      <div className="flex items-center gap-2 bg-white border border-[#DCE6D8] rounded-full px-4 h-11">
        <Search className="w-4 h-4 text-[#66746B]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search publications, institutions, NASA/ESA datasets, or model docs..."
          className="w-full bg-transparent text-sm text-[#152A21] placeholder:text-[#66746B] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear research search"
            className="p-1 text-[#66746B] hover:text-[#152A21] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border cursor-pointer ${
              activeCategory === cat
                ? 'bg-[#173B2B] text-white border-[#173B2B]'
                : 'bg-white text-[#66746B] border-[#DCE6D8] hover:text-[#152A21]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Records List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#DCE6D8] p-8 text-center text-sm text-[#66746B]">
          No research records matched "{query}". Try clearing filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="rounded-3xl bg-white border border-[#DCE6D8] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="text-xs text-[#66746B]">
                  {rec.category} · {rec.dataTypeLabel} · {rec.year}
                </div>
                <h2 className="font-display text-base font-bold text-[#152A21] leading-snug">
                  {rec.title}
                </h2>
                <p className="text-xs font-medium text-[#173B2B]">{rec.authorsOrOrg}</p>
                <p className="text-xs text-[#66746B] leading-relaxed">{rec.summary}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#DCE6D8]/70 text-xs">
                <span className="text-[#66746B] truncate max-w-[60%]">{rec.tags.join(' · ')}</span>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedRecord(rec)}
                    className="font-semibold text-[#173B2B] hover:text-[#488D2B] cursor-pointer"
                  >
                    Read Summary
                  </button>
                  {rec.sourceUrl.startsWith('http') && (
                    <a
                      href={rec.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#263C91] font-semibold hover:underline"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Record Reader Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#152A21]/50 backdrop-blur-xs"
            onClick={() => setSelectedRecord(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label={selectedRecord.title}
            className="relative z-10 w-full max-w-xl rounded-3xl bg-[#F8FAF4] border border-[#DCE6D8] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[#488D2B]">
                  {selectedRecord.category} · {selectedRecord.year}
                </span>
                <h3 className="font-display text-lg font-bold text-[#152A21] mt-1">
                  {selectedRecord.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="w-9 h-9 rounded-xl hover:bg-[#EAF2E5] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-semibold text-[#173B2B]">{selectedRecord.authorsOrOrg}</p>
            <p className="text-sm text-[#152A21]/90 leading-relaxed">{selectedRecord.summary}</p>
            <div className="text-xs text-[#66746B]">
              Classification: {selectedRecord.dataTypeLabel} · Keywords: {selectedRecord.tags.join(', ')}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              {selectedRecord.sourceUrl.startsWith('http') && (
                <a
                  href={selectedRecord.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173B2B] text-white text-xs font-semibold"
                >
                  <span>Visit Official Source</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 rounded-xl border border-[#DCE6D8] bg-white text-xs font-semibold text-[#152A21] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
