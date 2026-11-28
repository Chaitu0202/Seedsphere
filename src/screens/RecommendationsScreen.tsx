import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Download,
  GitCompare,
  HelpCircle,
  MapPin,
  MessageSquare,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { computeRecommendations, REGIONS } from '../data/seedSphereData';
import { XaiRecommendation } from '../types/seedsphere';

export const RecommendationsScreen: React.FC = () => {
  const {
    selectedRegion,
    setSelectedStateId,
    selectedDistrictId,
    setSelectedDistrictId,
    userLocation,
    requestUserLocation,
    openSeedProfile,
    toggleCompareSeed,
    compareSeedIds,
    toggleSaveSeed,
    savedSeedIds,
    openSiaWithPrompt,
    navigate,
  } = useAppState();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [cropPref, setCropPref] = useState<string>('All');
  const [seasonPref, setSeasonPref] = useState<string>('Any');
  const [waterPref, setWaterPref] = useState<'Rainfed' | 'Limited Irrigation' | 'Full Irrigation'>(
    'Limited Irrigation'
  );
  const [xaiModalRec, setXaiModalRec] = useState<XaiRecommendation | null>(null);

  const activeDistrict = useMemo(
    () => selectedRegion.districts.find((d) => d.id === selectedDistrictId) ?? null,
    [selectedRegion, selectedDistrictId]
  );

  const results = useMemo(() => {
    return computeRecommendations({
      region: selectedRegion,
      rainfallMm: activeDistrict?.avgRainfallMm ?? selectedRegion.avgRainfallMm,
      tempC: activeDistrict?.avgTempC ?? selectedRegion.avgTempC,
      soilType: activeDistrict?.soilType ?? selectedRegion.majorSoilType,
      cropFilter: cropPref,
      seasonFilter: seasonPref,
      waterAvailability: waterPref,
    });
  }, [selectedRegion, activeDistrict, cropPref, seasonPref, waterPref]);

  const downloadReport = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      disclaimer:
        'Scores are deterministic multi-criteria model estimates, not experimentally verified yield trials.',
      region: selectedRegion.name,
      district: activeDistrict?.name ?? 'State Overview',
      preferences: { cropPref, seasonPref, waterPref },
      recommendations: results.slice(0, 6).map((r) => ({
        name: r.seed.name,
        cropCategory: r.seed.cropCategory,
        suitabilityScore: r.suitabilityScore,
        tolerances: r.seed.tolerance,
        dataConfidence: r.seed.dataConfidence,
        positiveFactors: r.positiveFactors,
        negativeFactors: r.negativeFactors,
        missingInformation: r.seed.missingInformation,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seedsphere-recommendations-${selectedRegion.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
            Explainable Seed Recommendations
          </h1>
          <p className="text-xs sm:text-sm text-[#66746B] mt-1">
            Transparent multi-criteria matching separating verified traits, model estimates, and missing data.
          </p>
        </div>
        {step === 3 && (
          <button
            type="button"
            onClick={downloadReport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#DCE6D8] text-xs font-semibold text-[#152A21] hover:bg-[#EAF2E5] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Report (JSON)</span>
          </button>
        )}
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { num: 1, title: '01. Location & Context' },
          { num: 2, title: '02. Preferences (Optional)' },
          { num: 3, title: '03. XAI Ranked Results' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num as 1 | 2 | 3)}
            className={`px-3 py-2.5 rounded-2xl text-xs font-semibold border text-left transition-colors cursor-pointer ${
              step === s.num
                ? 'bg-[#173B2B] text-white border-[#173B2B]'
                : 'bg-white text-[#66746B] border-[#DCE6D8] hover:text-[#152A21]'
            }`}
          >
            {s.title}
          </button>
        ))}
      </div>

      {step === 1 && (
        <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#152A21]">
                Select Region & Retrieve Environmental Profile
              </h2>
              <p className="text-xs text-[#66746B]">
                Choose a state/district manually or detect your browser GPS coordinates.
              </p>
            </div>
            <button
              type="button"
              onClick={requestUserLocation}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EAF2E5] border border-[#DCE6D8] text-xs font-semibold text-[#173B2B] hover:bg-[#DCE6D8] cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-[#263C91]" />
              <span>
                {userLocation.status === 'granted' && userLocation.label
                  ? `Detected: ${userLocation.label}`
                  : 'Use My Current Location'}
              </span>
            </button>
          </div>

          {userLocation.errorMessage && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              {userLocation.errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#66746B] mb-1">State</label>
              <select
                value={selectedRegion.id}
                onChange={(e) => setSelectedStateId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-sm text-[#152A21]"
              >
                {REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#66746B] mb-1">District</label>
              <select
                value={selectedDistrictId ?? ''}
                onChange={(e) => setSelectedDistrictId(e.target.value || null)}
                className="w-full h-11 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-sm text-[#152A21]"
              >
                <option value="">Statewide Environmental Baseline</option>
                {selectedRegion.districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Environmental Snapshot */}
          <div className="rounded-2xl bg-[#F8FAF4] border border-[#DCE6D8] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-[#66746B] block">Major Soil</span>
              <strong className="text-[#152A21]">
                {activeDistrict?.soilType ?? selectedRegion.majorSoilType}
              </strong>
            </div>
            <div>
              <span className="text-[#66746B] block">Avg. Rainfall</span>
              <strong className="font-mono-tabular text-[#152A21]">
                {activeDistrict?.avgRainfallMm ?? selectedRegion.avgRainfallMm} mm
              </strong>
            </div>
            <div>
              <span className="text-[#66746B] block">Avg. Temp</span>
              <strong className="font-mono-tabular text-[#152A21]">
                {activeDistrict?.avgTempC ?? selectedRegion.avgTempC}°C
              </strong>
            </div>
            <div>
              <span className="text-[#66746B] block">Key Climate Risks</span>
              <strong className="text-[#152A21]">
                Drought: {selectedRegion.climateRisks.drought} · Flood: {selectedRegion.climateRisks.flood}
              </strong>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="px-4 py-2.5 rounded-xl border border-[#DCE6D8] text-xs font-semibold text-[#66746B] hover:text-[#152A21] cursor-pointer"
            >
              Skip Preferences & Rank Now
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
            >
              <span>Next: Agricultural Preferences</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="rounded-3xl bg-white border border-[#DCE6D8] p-5 sm:p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#152A21]">
            Agricultural Preferences (Skippable)
          </h2>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#152A21]">Crop Category</label>
            <div className="flex flex-wrap gap-2">
              {['All', 'Rice', 'Millets', 'Wheat', 'Pulses', 'Oilseeds'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCropPref(c)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                    cropPref === c
                      ? 'bg-[#173B2B] text-white border-[#173B2B]'
                      : 'bg-[#F8FAF4] text-[#152A21] border-[#DCE6D8]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#152A21]">Growing Season</label>
              <div className="flex flex-wrap gap-2">
                {['Any', 'Kharif', 'Rabi'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSeasonPref(s)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                      seasonPref === s
                        ? 'bg-[#173B2B] text-white border-[#173B2B]'
                        : 'bg-[#F8FAF4] text-[#152A21] border-[#DCE6D8]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#152A21]">
                Irrigation & Water Availability
              </label>
              <div className="flex flex-wrap gap-2">
                {(['Rainfed', 'Limited Irrigation', 'Full Irrigation'] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWaterPref(w)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                      waterPref === w
                        ? 'bg-[#263C91] text-white border-[#263C91]'
                        : 'bg-[#F8FAF4] text-[#152A21] border-[#DCE6D8]'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2.5 rounded-xl border border-[#DCE6D8] text-xs font-semibold text-[#152A21] cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold hover:bg-[#1f4f3a] cursor-pointer"
            >
              <span>Compute Suitability Ranking</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="space-y-4">
          <div className="rounded-2xl bg-[#EAF2E5] border border-[#DCE6D8] p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#173B2B]">
            <span>
              Deterministic suitability scoring for{' '}
              <strong>{activeDistrict ? `${activeDistrict.name}, ` : ''}{selectedRegion.name}</strong> ·{' '}
              {waterPref} · {cropPref} crops ({results.length} evaluated)
            </span>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="font-semibold underline cursor-pointer"
            >
              Adjust Preferences
            </button>
          </div>

          {results.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#DCE6D8] p-8 text-center space-y-2">
              <p className="font-semibold text-[#152A21]">No varieties match those exact filters</p>
              <button
                type="button"
                onClick={() => {
                  setCropPref('All');
                  setSeasonPref('Any');
                }}
                className="px-4 py-2 rounded-xl bg-[#173B2B] text-white text-xs font-semibold cursor-pointer"
              >
                Reset Crop & Season Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.map((rec, idx) => {
                const isSaved = savedSeedIds.includes(rec.seed.id);
                const isCompared = compareSeedIds.includes(rec.seed.id);

                return (
                  <div
                    key={rec.seed.id}
                    className="rounded-3xl bg-white border border-[#DCE6D8] p-5 flex flex-col justify-between gap-4 shadow-xs"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-xs text-[#66746B]">
                            #{idx + 1} · {rec.seed.cropCategory} · {rec.seed.growingSeason} · Confidence: {rec.seed.dataConfidence}
                          </span>
                          <h3 className="font-display text-lg font-bold text-[#152A21]">
                            {rec.seed.name}
                          </h3>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono-tabular text-lg font-bold text-[#173B2B]">
                            {rec.suitabilityScore}%
                          </span>
                          <span className="block text-[10px] text-[#66746B]">Model Fit</span>
                        </div>
                      </div>

                      <p className="text-xs text-[#66746B]">{rec.explanation}</p>

                      {/* Sub-metrics */}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] px-3 py-2">
                          <span className="text-[#66746B] block text-[11px]">Soil & Rain Fit</span>
                          <span className="font-mono-tabular font-semibold text-[#152A21]">
                            {rec.soilCompatibilityPct}% / {rec.rainfallCompatibilityPct}%
                          </span>
                        </div>
                        <div className="rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] px-3 py-2">
                          <span className="text-[#66746B] block text-[11px]">Documented Traits</span>
                          <span className="font-medium text-[#152A21]">
                            Drought: {rec.seed.tolerance.drought}
                          </span>
                        </div>
                      </div>

                      <div className="text-[11px] text-[#66746B]">
                        Flood: <strong className="text-[#152A21]">{rec.seed.tolerance.flood}</strong> · Salinity:{' '}
                        <strong className="text-[#152A21]">{rec.seed.tolerance.salinity}</strong>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#DCE6D8]/70 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setXaiModalRec(rec)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF2E5] text-[#173B2B] text-xs font-semibold hover:bg-[#DCE6D8] cursor-pointer"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Why Recommended</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleCompareSeed(rec.seed.id)}
                          className={`p-2 rounded-xl border text-xs cursor-pointer ${
                            isCompared
                              ? 'bg-[#263C91] text-white border-[#263C91]'
                              : 'bg-white text-[#152A21] border-[#DCE6D8]'
                          }`}
                          title="Compare"
                        >
                          <GitCompare className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaveSeed(rec.seed.id)}
                          className={`p-2 rounded-xl border text-xs cursor-pointer ${
                            isSaved
                              ? 'bg-[#EAF2E5] text-[#173B2B] border-[#76B943]'
                              : 'bg-white text-[#152A21] border-[#DCE6D8]'
                          }`}
                          title="Save"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openSeedProfile(rec.seed.id)}
                          className="px-3 py-1.5 rounded-xl bg-[#173B2B] text-white text-xs font-semibold cursor-pointer"
                        >
                          Profile →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {compareSeedIds.length >= 2 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => navigate('comparison')}
                className="px-5 py-2.5 rounded-full bg-[#263C91] text-white text-xs font-semibold shadow-sm cursor-pointer"
              >
                Compare {compareSeedIds.length} Selected Varieties Side-by-Side →
              </button>
            </div>
          )}
        </section>
      )}

      {/* Explainable AI Modal */}
      {xaiModalRec && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#152A21]/55 backdrop-blur-xs"
            onClick={() => setXaiModalRec(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Explainable AI Attribution Breakdown"
            className="relative z-10 w-full max-w-xl rounded-3xl bg-[#F8FAF4] border border-[#DCE6D8] shadow-2xl overflow-hidden max-h-[85vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#DCE6D8]">
              <div>
                <h3 className="font-display text-base font-bold text-[#152A21]">
                  Why Recommended: {xaiModalRec.seed.name}
                </h3>
                <p className="text-xs text-[#66746B]">
                  Multi-criteria factor attribution · Estimated fit: {xaiModalRec.suitabilityScore}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setXaiModalRec(null)}
                className="w-9 h-9 rounded-xl hover:bg-[#EAF2E5] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="space-y-2">
                <h4 className="font-semibold text-[#173B2B] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#488D2B]" />
                  <span>Positive Compatibility Factors</span>
                </h4>
                {xaiModalRec.positiveFactors.length === 0 ? (
                  <p className="text-[#66746B]">No strong positive alignments detected.</p>
                ) : (
                  xaiModalRec.positiveFactors.map((pf) => (
                    <div
                      key={pf.factor}
                      className="rounded-xl bg-white border border-[#DCE6D8] p-3 flex items-start justify-between gap-2"
                    >
                      <div>
                        <strong className="text-[#152A21] block">{pf.factor}</strong>
                        <span className="text-[#66746B]">{pf.detail}</span>
                      </div>
                      <span className="font-mono-tabular font-bold text-[#488D2B] shrink-0">
                        +{pf.contribution}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {xaiModalRec.negativeFactors.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-amber-900 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-700" />
                    <span>Negative / Risk Factors</span>
                  </h4>
                  {xaiModalRec.negativeFactors.map((nf) => (
                    <div
                      key={nf.factor}
                      className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 flex items-start justify-between gap-2"
                    >
                      <div>
                        <strong className="text-amber-950 block">{nf.factor}</strong>
                        <span className="text-amber-900/90">{nf.detail}</span>
                      </div>
                      <span className="font-mono-tabular font-bold text-amber-800 shrink-0">
                        {nf.contribution}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1.5">
                <h4 className="font-semibold text-[#152A21]">Supporting Research</h4>
                {xaiModalRec.seed.researchReferences.map((ref) => (
                  <div key={ref.title} className="text-[#66746B]">
                    • {ref.title} ({ref.source}, {ref.year})
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-white border border-[#DCE6D8] p-3 space-y-1">
                <strong className="text-[#152A21] block">Missing Data & Model Limitations</strong>
                <ul className="list-disc pl-4 text-[#66746B] space-y-1">
                  {xaiModalRec.limitations.map((lim) => (
                    <li key={lim}>{lim}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 bg-white border-t border-[#DCE6D8] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const name = xaiModalRec.seed.name;
                  setXaiModalRec(null);
                  openSiaWithPrompt(
                    `Explain why ${name} was recommended for ${selectedRegion.name} and what missing data exists.`
                  );
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#263C91] text-white text-xs font-semibold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Ask Sia About This Match</span>
              </button>
              <button
                type="button"
                onClick={() => setXaiModalRec(null)}
                className="px-4 py-2 rounded-xl border border-[#DCE6D8] text-xs font-semibold text-[#152A21] cursor-pointer"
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
