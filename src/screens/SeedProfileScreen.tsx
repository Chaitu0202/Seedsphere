import React from 'react';
import {
  AlertTriangle,
  Bookmark,
  ExternalLink,
  GitCompare,
  MapPin,
  MessageSquare,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { REGIONS } from '../data/seedSphereData';

export const SeedProfileScreen: React.FC = () => {
  const {
    selectedSeed,
    compareSeedIds,
    toggleCompareSeed,
    savedSeedIds,
    toggleSaveSeed,
    setSelectedStateId,
    navigate,
    openSiaWithPrompt,
  } = useAppState();

  const isSaved = savedSeedIds.includes(selectedSeed.id);
  const isCompared = compareSeedIds.includes(selectedSeed.id);

  const stateNames = selectedSeed.states
    .map((id) => REGIONS.find((r) => r.id === id)?.name ?? id)
    .join(', ');

  const handleViewOnMap = () => {
    if (selectedSeed.states[0]) {
      setSelectedStateId(selectedSeed.states[0]);
    }
    navigate('explore');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      {/* Header Card */}
      <section className="rounded-3xl bg-white border border-[#DCE6D8] overflow-hidden shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-4 h-48 md:h-auto bg-[#EAF2E5]">
            <img
              src={selectedSeed.imageUrl}
              alt={selectedSeed.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-8 p-5 sm:p-6 space-y-3">
            <div className="text-xs text-[#66746B]">
              {selectedSeed.cropCategory} · {selectedSeed.botanicalName} ·{' '}
              {selectedSeed.registrationStatus}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
              {selectedSeed.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#66746B]">
              Local / Alternative names: <strong className="text-[#152A21]">{selectedSeed.localNames.join(', ')}</strong>
            </p>
            <p className="text-xs sm:text-sm text-[#173B2B] font-medium">
              Origin: {selectedSeed.origin}
            </p>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleViewOnMap}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#76B943]" />
                <span>View on Map</span>
              </button>

              <button
                type="button"
                onClick={() => toggleCompareSeed(selectedSeed.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                  isCompared
                    ? 'bg-[#263C91] text-white border-[#263C91]'
                    : 'bg-white text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>{isCompared ? 'In Comparison' : 'Add to Compare'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleSaveSeed(selectedSeed.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                  isSaved
                    ? 'bg-[#EAF2E5] text-[#173B2B] border-[#76B943]'
                    : 'bg-white text-[#152A21] border-[#DCE6D8] hover:bg-[#EAF2E5]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{isSaved ? 'Saved' : 'Save Variety'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openSiaWithPrompt(
                    `Tell me about ${selectedSeed.name}, its documented tolerances, and where it grows best.`
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAF2E5] text-[#173B2B] text-xs font-semibold hover:bg-[#DCE6D8] cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Ask Sia</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 12-Section Profile Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#152A21]">
            01. Overview & Origin History
          </h2>
          <p className="text-sm text-[#152A21]/85 leading-relaxed">{selectedSeed.historyAndOrigin}</p>
          <div className="pt-2 space-y-1.5 text-xs">
            <div>
              <span className="text-[#66746B]">Geographical Distribution: </span>
              <strong className="text-[#152A21]">{stateNames}</strong>
            </div>
            <div>
              <span className="text-[#66746B]">Documented Districts: </span>
              <span className="text-[#152A21]">{selectedSeed.districts.join(', ')}</span>
            </div>
            <div>
              <span className="text-[#66746B]">Cultivation Season & Duration: </span>
              <span className="font-mono-tabular text-[#152A21]">
                {selectedSeed.growingSeason} · {selectedSeed.durationDays}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#152A21]">
            02. Agricultural Characteristics
          </h2>
          <ul className="space-y-2 text-sm text-[#152A21]/90 list-disc pl-5">
            {selectedSeed.documentedProperties.map((prop) => (
              <li key={prop}>{prop}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#152A21]">
            03. Soil & Climate Requirements
          </h2>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-2 border-b border-[#DCE6D8]/70">
              <span className="text-[#66746B]">Suitable Soils</span>
              <span className="font-medium text-[#152A21] text-right">
                {selectedSeed.soilRequirements.join(', ')}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#DCE6D8]/70">
              <span className="text-[#66746B]">Optimal Soil pH</span>
              <span className="font-mono-tabular font-semibold text-[#152A21]">
                {selectedSeed.phOptimal
                  ? `${selectedSeed.phOptimal[0]} – ${selectedSeed.phOptimal[1]}`
                  : 'Unknown / Not specified'}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-[#DCE6D8]/70">
              <span className="text-[#66746B]">Rainfall Range</span>
              <span className="font-mono-tabular font-semibold text-[#152A21]">
                {selectedSeed.rainfallRangeMm[0]} – {selectedSeed.rainfallRangeMm[1]} mm
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#66746B]">Temperature Suitability</span>
              <span className="font-mono-tabular font-semibold text-[#152A21]">
                {selectedSeed.tempRangeC[0]}°C – {selectedSeed.tempRangeC[1]}°C
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#152A21]">
            04. Documented Stress Resistance
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              { label: 'Drought Resistance', val: selectedSeed.tolerance.drought },
              { label: 'Flood Resistance', val: selectedSeed.tolerance.flood },
              { label: 'Salinity Resistance', val: selectedSeed.tolerance.salinity },
              { label: 'Heat Tolerance', val: selectedSeed.tolerance.heat },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-3 space-y-1"
              >
                <span className="block text-[#66746B]">{item.label}</span>
                <span
                  className={`font-semibold ${
                    item.val.startsWith('Verified')
                      ? 'text-[#173B2B]'
                      : item.val === 'Unknown'
                        ? 'text-amber-700'
                        : 'text-[#66746B]'
                  }`}
                >
                  {item.val}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Scientific References & Data Confidence */}
      <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#152A21]">
            05. Supporting Research, Confidence & Missing Data
          </h2>
          <span className="text-xs font-semibold text-[#263C91]">
            Evidence Confidence: {selectedSeed.dataConfidence}
          </span>
        </div>

        <div className="space-y-2">
          {selectedSeed.researchReferences.map((ref) => (
            <div
              key={ref.title}
              className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-3.5 flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-sm font-medium text-[#152A21]">{ref.title}</p>
                <p className="text-xs text-[#66746B] mt-0.5">
                  {ref.source} · {ref.year}
                </p>
              </div>
              {ref.url && (
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-lg hover:bg-[#EAF2E5] text-[#173B2B] shrink-0"
                  aria-label="Open external reference"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          ))}
        </div>

        {selectedSeed.missingInformation.length > 0 && (
          <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
              <AlertTriangle className="w-4 h-4" />
              <span>Known Missing Information & Experimental Gaps</span>
            </div>
            <ul className="text-xs text-amber-900/90 list-disc pl-5 space-y-1">
              {selectedSeed.missingInformation.map((gap) => (
                <li key={gap}>{gap}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
};
