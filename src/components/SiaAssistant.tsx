import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Mic, MicOff, Send, Volume2, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { REGIONS, RESEARCH_RECORDS, SEED_VARIETIES } from '../data/seedSphereData';
import { SiaLanguage } from '../types/seedsphere';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

function buildRagContext(query: string, selectedStateId: string): string {
  const q = query.toLowerCase();
  const activeRegion = REGIONS.find((r) => r.id === selectedStateId);

  const matchedSeeds = SEED_VARIETIES.filter((s) => {
    const hay = `${s.name} ${s.localNames.join(' ')} ${s.cropCategory} ${s.origin} ${s.states.join(' ')} ${s.tolerance.drought} ${s.tolerance.flood} ${s.tolerance.salinity}`.toLowerCase();
    const tokens = q.split(/\s+/).filter((t) => t.length > 2);
    return (
      tokens.some((t) => hay.includes(t)) ||
      s.states.includes(selectedStateId)
    );
  }).slice(0, 6);

  const seedLines = matchedSeeds.map((s) => {
    const states = s.states.map((id) => REGIONS.find((r) => r.id === id)?.name ?? id).join(', ');
    return `SEED: ${s.name} (${s.botanicalName}, ${s.cropCategory}) | Local: ${s.localNames.join(', ')} | States: ${states} | Season: ${s.growingSeason} (${s.durationDays}) | Rain: ${s.rainfallRangeMm[0]}–${s.rainfallRangeMm[1]} mm | Temp: ${s.tempRangeC[0]}–${s.tempRangeC[1]}°C | Soils: ${s.soilRequirements.join(', ')} | Tolerances -> Drought: ${s.tolerance.drought}, Flood: ${s.tolerance.flood}, Salinity: ${s.tolerance.salinity}, Heat: ${s.tolerance.heat} | Missing: ${s.missingInformation.join('; ')} | Ref: ${s.researchReferences[0]?.source} (${s.researchReferences[0]?.year})`;
  });

  const regionLine = activeRegion
    ? `REGION: ${activeRegion.name} (${activeRegion.agroClimaticZone}) | Rain: ${activeRegion.avgRainfallMm} mm (${activeRegion.rainfallPeriod}) | Temp: ${activeRegion.avgTempC}°C | Major Soil: ${activeRegion.majorSoilType} (${activeRegion.soilOverview.phRange} pH) | Risks: Drought=${activeRegion.climateRisks.drought}, Flood=${activeRegion.climateRisks.flood}, Heat=${activeRegion.climateRisks.heatStress}, Salinity=${activeRegion.climateRisks.salinity}`
    : '';

  const researchLines = RESEARCH_RECORDS.slice(0, 3).map(
    (r) => `RESEARCH: ${r.title} — ${r.authorsOrOrg} (${r.year})`
  );

  return [regionLine, ...seedLines, ...researchLines].filter(Boolean).join('\n');
}

export const SiaAssistant: React.FC = () => {
  const {
    isSiaOpen,
    setIsSiaOpen,
    siaLanguage,
    setSiaLanguage,
    siaDraftPrompt,
    setSiaDraftPrompt,
    selectedRegion,
  } = useAppState();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello, I am Sia — SeedSphere’s agricultural biodiversity assistant. Ask me about traditional Indian seed varieties, drought/flood tolerances, soil compatibility, or regional climate insights.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (siaDraftPrompt && isSiaOpen) {
      setInput(siaDraftPrompt);
      setSiaDraftPrompt('');
    }
  }, [siaDraftPrompt, isSiaOpen, setSiaDraftPrompt]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: content };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const ragContext = buildRagContext(content, selectedRegion.id);
      const resp = await fetch('/api/sia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          language: siaLanguage,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          ragContext,
          activeLocation: selectedRegion.name,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        throw new Error(json.error || `HTTP ${resp.status}`);
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: json.reply },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach Sia AI service.';
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', text: msg, isError: true },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Voice recognition is not supported in this browser. Please type your question.',
          isError: true,
        },
      ]);
      return;
    }
    const rec = new SpeechRec();
    rec.lang =
      siaLanguage === 'te'
        ? 'te-IN'
        : siaLanguage === 'hi'
          ? 'hi-IN'
          : siaLanguage === 'ta'
            ? 'ta-IN'
            : 'en-IN';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) setInput(transcript);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang =
      siaLanguage === 'te'
        ? 'te-IN'
        : siaLanguage === 'hi'
          ? 'hi-IN'
          : siaLanguage === 'ta'
            ? 'ta-IN'
            : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  return (
    <>
      {/* Subtle Floating Assistant Button */}
      {!isSiaOpen && (
        <button
          type="button"
          onClick={() => setIsSiaOpen(true)}
          aria-label="Open Sia Agricultural AI Assistant"
          className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#173B2B] text-white shadow-lg border border-[#76B943]/40 hover:bg-[#1f4f3a] transition-transform hover:scale-[1.02] cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#76B943]" />
          <span className="text-xs font-semibold">Ask Sia</span>
        </button>
      )}

      {/* Assistant Conversational Panel */}
      {isSiaOpen && (
        <div className="fixed bottom-20 right-4 left-4 sm:left-auto sm:w-[410px] z-50 rounded-3xl bg-[#F8FAF4] border border-[#DCE6D8] shadow-2xl overflow-hidden flex flex-col max-h-[75vh]">
          <div className="px-4 py-3 bg-[#173B2B] text-white flex items-center justify-between gap-2">
            <div>
              <div className="font-display text-sm font-bold flex items-center gap-2">
                <span>Sia · Agricultural AI</span>
              </div>
              <div className="text-[10px] text-white/75">
                Grounded in SeedSphere verified records · {selectedRegion.name}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={siaLanguage}
                onChange={(e) => setSiaLanguage(e.target.value as SiaLanguage)}
                aria-label="Select Sia language"
                className="h-7 px-2 rounded-lg bg-white/15 text-white text-[11px] border border-white/20"
              >
                <option value="en" className="text-[#152A21]">EN</option>
                <option value="te" className="text-[#152A21]">తెలుగు</option>
                <option value="hi" className="text-[#152A21]">हिन्दी</option>
                <option value="ta" className="text-[#152A21]">தமிழ்</option>
              </select>
              <button
                type="button"
                onClick={() => setIsSiaOpen(false)}
                aria-label="Close Sia"
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#173B2B] text-white'
                      : m.isError
                        ? 'bg-amber-50 border border-amber-200 text-amber-900'
                        : 'bg-white border border-[#DCE6D8] text-[#152A21]'
                  }`}
                >
                  {m.text}
                </div>
                {m.role === 'assistant' && !m.isError && (
                  <button
                    type="button"
                    onClick={() => speakText(m.text)}
                    aria-label="Read response aloud"
                    className="mt-1 inline-flex items-center gap-1 text-[10px] text-[#66746B] hover:text-[#152A21] cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Listen</span>
                  </button>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-[#66746B] italic">
                Retrieving verified regional records and generating response...
              </div>
            )}
          </div>

          {/* Quick Suggested Prompts */}
          <div className="px-3 py-1.5 border-t border-[#DCE6D8]/70 bg-white flex items-center gap-1.5 overflow-x-auto">
            {[
              `Best drought seeds for ${selectedRegion.name}?`,
              'Compare Swarna-Sub1 and Pokkali',
              'What soil suits millets?',
            ].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                className="px-2.5 py-1 rounded-full bg-[#EAF2E5] text-[10px] font-medium text-[#173B2B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-white border-t border-[#DCE6D8] flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={handleVoiceInput}
              aria-label="Voice input"
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer ${
                listening
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-[#EAF2E5] text-[#173B2B] hover:bg-[#DCE6D8]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Sia about seeds, climate, or soil..."
              className="flex-1 h-9 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-xs text-[#152A21] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="w-9 h-9 rounded-xl bg-[#173B2B] text-white flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
