import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { SEED_VARIETIES } from '../data/seedSphereData';
import { SiaLanguage } from '../types/seedsphere';

export const SiaAssistant: React.FC = () => {
  const {
    isSiaOpen,
    setIsSiaOpen,
    siaLanguage,
    setSiaLanguage,
    siaDraftPrompt,
    setSiaDraftPrompt,
    selectedRegion,
    siaMessages,
    siaLoading,
    sendSiaMessage,
    clearSiaMessages,
    appendSiaNotice,
    openSeedProfile,
  } = useAppState();

  const [input, setInput] = useState('');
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
  }, [siaMessages, siaLoading, isSiaOpen]);

  const handleSubmit = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || siaLoading) return;
    if (!textOverride) setInput('');
    await sendSiaMessage(content);
  };

  const handleRetryLast = () => {
    const lastUser = [...siaMessages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      sendSiaMessage(lastUser.text);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      appendSiaNotice('Voice recognition is not supported in this browser. Please type your question.');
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
    rec.onerror = () => {
      setListening(false);
      appendSiaNotice('Microphone permission was blocked or timed out. Please type your query.');
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/[*#`]/g, ''));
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

      {isSiaOpen && (
        <div className="fixed bottom-20 right-4 left-4 sm:left-auto sm:w-[420px] z-50 rounded-3xl bg-[#F8FAF4] border border-[#DCE6D8] shadow-2xl overflow-hidden flex flex-col max-h-[78vh]">
          <div className="px-4 py-3 bg-[#173B2B] text-white flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-display text-sm font-bold flex items-center gap-2">
                <span>Sia · Agricultural AI</span>
              </div>
              <div className="text-[10px] text-white/75 truncate">
                Grounded in SeedSphere records · {selectedRegion.name}
              </div>
            </div>

            <div className="flex items-center gap-1">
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
                onClick={clearSiaMessages}
                title="Reset chat"
                aria-label="Reset chat"
                className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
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
            {siaMessages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#173B2B] text-white'
                      : m.isError
                        ? 'bg-amber-50 border border-amber-200 text-amber-950'
                        : 'bg-white border border-[#DCE6D8] text-[#152A21]'
                  }`}
                >
                  {m.isError && (
                    <div className="flex items-center gap-1.5 font-semibold text-amber-800 mb-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {m.errorCode === 'BILLING_OR_KEY_REQUIRED'
                          ? 'Gemini API Key / Billing Required'
                          : 'Assistant Notice'}
                      </span>
                    </div>
                  )}
                  {m.text}
                </div>

                {m.matchedSeedIds && m.matchedSeedIds.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.matchedSeedIds.map((sid) => {
                      const seed = SEED_VARIETIES.find((s) => s.id === sid);
                      if (!seed) return null;
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => {
                            openSeedProfile(sid);
                            setIsSiaOpen(false);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF2E5] hover:bg-[#DCE6D8] text-[10px] font-semibold text-[#173B2B] cursor-pointer"
                        >
                          <span>{seed.name}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      );
                    })}
                  </div>
                )}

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

                {m.isError && (
                  <button
                    type="button"
                    onClick={handleRetryLast}
                    className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 hover:text-amber-950 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Retry last prompt</span>
                  </button>
                )}
              </div>
            ))}
            {siaLoading && (
              <div className="text-xs text-[#66746B] italic">
                Retrieving verified regional records and generating response...
              </div>
            )}
          </div>

          <div className="px-3 py-1.5 border-t border-[#DCE6D8]/70 bg-white flex items-center gap-1.5 overflow-x-auto">
            {[
              `Best drought seeds for ${selectedRegion.name}?`,
              'Compare Swarna-Sub1 and Pokkali',
              'What soil suits millets?',
              'Which seeds are in stock in Marketplace?',
            ].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleSubmit(p)}
                className="px-2.5 py-1 rounded-full bg-[#EAF2E5] hover:bg-[#DCE6D8] text-[10px] font-medium text-[#173B2B] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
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
              className="flex-1 h-9 px-3 rounded-xl bg-[#F8FAF4] border border-[#DCE6D8] text-xs text-[#152A21] focus:outline-none focus:border-[#173B2B]"
            />
            <button
              type="submit"
              disabled={!input.trim() || siaLoading}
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
