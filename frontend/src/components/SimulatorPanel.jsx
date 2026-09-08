import React, { useState } from 'react';
import { 
  MousePointerClick, 
  Mic, 
  Sparkles, 
  X, 
  Radio, 
  Info,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { soundEffects } from '../utils/audioFeedback';

export default function SimulatorPanel({ onTriggerEvent, onClose }) {
  const [activeButton, setActiveButton] = useState(null);

  const handleSimulate = (source, action, key) => {
    setActiveButton(key);

    if (source === 'clap') {
      soundEffects.playClap();
    } else {
      soundEffects.playClick();
    }

    onTriggerEvent(source, action);

    setTimeout(() => {
      setActiveButton(null);
    }, 400);
  };

  return (
    <div className="mb-8 p-5 bg-gradient-to-r from-indigo-950/40 via-slate-900 to-purple-950/40 border border-indigo-500/30 rounded-2xl shadow-xl relative animate-in fade-in slide-in-from-top-4 duration-300">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-indigo-500/20">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-indigo-600/30 text-indigo-400">
            <Radio className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              Virtual Hardware Remote
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
                TEST SIMULATOR
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Test hardware logic directly in browser or simulate ESP32 signals
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          title="Close Simulator"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Buttons Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        
        {/* 1. Single Button Press */}
        <button
          onClick={() => handleSimulate('button', 'next_slide', 'btn_single')}
          className={`flex flex-col p-4 rounded-xl text-left border transition-all ${
            activeButton === 'btn_single'
              ? 'bg-indigo-600 border-indigo-400 scale-[0.98] shadow-lg shadow-indigo-500/40'
              : 'bg-slate-900/90 border-slate-800 hover:border-indigo-500/60 hover:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-300">
              <MousePointerClick className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
              Next <ChevronRight className="w-3 h-3" />
            </span>
          </div>
          <span className="text-xs font-semibold text-white">Single Button Press</span>
          <span className="text-[11px] text-slate-400 mt-1">Advances to next slide</span>
        </button>

        {/* 2. Double Button Press */}
        <button
          onClick={() => handleSimulate('button', 'previous_slide', 'btn_double')}
          className={`flex flex-col p-4 rounded-xl text-left border transition-all ${
            activeButton === 'btn_double'
              ? 'bg-purple-600 border-purple-400 scale-[0.98] shadow-lg shadow-purple-500/40'
              : 'bg-slate-900/90 border-slate-800 hover:border-purple-500/60 hover:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 rounded-lg bg-purple-500/20 text-purple-300">
              <MousePointerClick className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-mono text-purple-400 flex items-center gap-1">
              <ChevronLeft className="w-3 h-3" /> Prev
            </span>
          </div>
          <span className="text-xs font-semibold text-white">Double Button Press</span>
          <span className="text-[11px] text-slate-400 mt-1">Returns to previous slide</span>
        </button>

        {/* 3. Single Clap */}
        <button
          onClick={() => handleSimulate('clap', 'next_slide', 'clap_single')}
          className={`flex flex-col p-4 rounded-xl text-left border transition-all ${
            activeButton === 'clap_single'
              ? 'bg-amber-600 border-amber-400 scale-[0.98] shadow-lg shadow-amber-500/40'
              : 'bg-slate-900/90 border-slate-800 hover:border-amber-500/60 hover:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300">
              <Mic className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
              Next <ChevronRight className="w-3 h-3" />
            </span>
          </div>
          <span className="text-xs font-semibold text-white">Single Clap 👏</span>
          <span className="text-[11px] text-slate-400 mt-1">Advances to next slide</span>
        </button>

        {/* 4. Double Clap */}
        <button
          onClick={() => handleSimulate('clap', 'previous_slide', 'clap_double')}
          className={`flex flex-col p-4 rounded-xl text-left border transition-all ${
            activeButton === 'clap_double'
              ? 'bg-cyan-600 border-cyan-400 scale-[0.98] shadow-lg shadow-cyan-500/40'
              : 'bg-slate-900/90 border-slate-800 hover:border-cyan-500/60 hover:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-300">
              <Mic className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-mono text-cyan-400 flex items-center gap-1">
              <ChevronLeft className="w-3 h-3" /> Prev
            </span>
          </div>
          <span className="text-xs font-semibold text-white">Double Clap 👏 👏</span>
          <span className="text-[11px] text-slate-400 mt-1">Returns to previous slide</span>
        </button>

      </div>

      <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
        <Info className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
        <span>
          These actions execute the exact same <code className="text-indigo-300 bg-slate-800/80 px-1 py-0.5 rounded font-mono">POST /event</code> endpoints called by the ESP32 microcontroller over WiFi.
        </span>
      </div>
    </div>
  );
}
