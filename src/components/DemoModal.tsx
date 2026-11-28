import React from 'react';
import { ArrowRight, Box, CloudSun, Compass, MessageSquare, Sprout, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';

export const DemoModal: React.FC = () => {
  const { isDemoOpen, setIsDemoOpen, navigate, setIsSiaOpen } = useAppState();

  if (!isDemoOpen) return null;

  const steps = [
    {
      step: '01',
      title: 'Geospatial Biodiversity Discovery',
      desc: 'Select any Indian state or district on the interactive MapLibre India map, toggle between cartographic and satellite views, and inspect documented traditional landraces.',
      icon: Compass,
      actionLabel: 'Open Interactive Map',
      onClick: () => {
        setIsDemoOpen(false);
        navigate('explore');
      },
    },
    {
      step: '02',
      title: 'Explainable AI Seed Matching',
      desc: 'Combine regional soil pH, rainfall envelopes, and climate risks to rank documented varieties with transparent SHAP-style factor attributions.',
      icon: Sprout,
      actionLabel: 'Run Seed AI',
      onClick: () => {
        setIsDemoOpen(false);
        navigate('recommendations');
      },
    },
    {
      step: '03',
      title: 'Climate Scenarios & 3D Digital Twin',
      desc: 'Simulate drought, monsoon flooding, or rising temperatures on an interactive Three.js terrain and soil cross-section.',
      icon: Box,
      actionLabel: 'Launch 3D Twin',
      onClick: () => {
        setIsDemoOpen(false);
        navigate('simulation-3d');
      },
    },
    {
      step: '04',
      title: 'Sia — Multilingual RAG Assistant',
      desc: 'Ask Sia in English, Telugu, Hindi, or Tamil with grounded citations from SeedSphere’s verified biodiversity records.',
      icon: MessageSquare,
      actionLabel: 'Ask Sia Now',
      onClick: () => {
        setIsDemoOpen(false);
        setIsSiaOpen(true);
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#152A21]/55 backdrop-blur-xs"
        onClick={() => setIsDemoOpen(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-label="SeedSphere Platform Walkthrough"
        className="relative z-10 w-full max-w-2xl rounded-3xl bg-[#F8FAF4] border border-[#DCE6D8] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#DCE6D8]">
          <div className="flex items-center gap-2.5">
            <CloudSun className="w-5 h-5 text-[#488D2B]" />
            <h2 className="font-display text-lg font-semibold text-[#152A21]">
              SeedSphere Interactive Platform Walkthrough
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsDemoOpen(false)}
            aria-label="Close walkthrough"
            className="w-9 h-9 rounded-xl hover:bg-[#EAF2E5] flex items-center justify-center text-[#152A21] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[75vh] overflow-y-auto">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.step}
                className="rounded-2xl bg-white border border-[#DCE6D8] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-xs font-semibold text-[#488D2B]">
                      {s.step}
                    </span>
                    <Icon className="w-4 h-4 text-[#173B2B]" />
                  </div>
                  <h3 className="font-display text-sm font-semibold text-[#152A21]">
                    {s.title}
                  </h3>
                  <p className="text-xs text-[#66746B] leading-relaxed">{s.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={s.onClick}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#173B2B] hover:text-[#488D2B] cursor-pointer"
                >
                  <span>{s.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
