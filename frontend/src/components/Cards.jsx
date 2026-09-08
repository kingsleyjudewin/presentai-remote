import React, { useState } from 'react';
import { 
  Wifi, 
  Layers, 
  Clock, 
  Activity, 
  Play, 
  Pause, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  Mic, 
  MousePointerClick, 
  Copy, 
  Check, 
  Sparkles,
  Server
} from 'lucide-react';
import { soundEffects } from '../utils/audioFeedback';

export default function Cards({
  isConnected,
  hardware,
  currentSlide,
  timer,
  lastAction,
  serverIps,
  serverPort,
  onSlideChange,
  onTimerStart,
  onTimerStop,
  onTimerReset
}) {
  const [copiedIp, setCopiedIp] = useState(false);
  const [jumpSlide, setJumpSlide] = useState('');

  // Primary server address for ESP32
  const primaryIp = (serverIps && serverIps.length > 0) ? serverIps[0].address : 'localhost';
  const esp32TargetUrl = `http://${primaryIp}:${serverPort || 5000}/event`;

  const handleCopy = () => {
    navigator.clipboard.writeText(esp32TargetUrl);
    setCopiedIp(true);
    setTimeout(() => setCopiedIp(false), 2000);
  };

  const handleManualSlide = (action) => {
    if (action === 'next') {
      soundEffects.playClick();
      onSlideChange('next_slide');
    } else {
      soundEffects.playClick();
      onSlideChange('previous_slide');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
      
      {/* ========================================================= */}
      {/* CARD 1: Connection Status                                */}
      {/* ========================================================= */}
      <div className="bg-[#111624] border border-slate-800 hover:border-slate-700/80 rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all group">
        <div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Connection Status
            </span>
            <div className={`p-2 rounded-xl ${isConnected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
              <Wifi className="w-5 h-5" />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
              <span className="text-xs text-slate-400">Web Dashboard</span>
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${
                isConnected ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`}></span>
                {isConnected ? 'Connected' : 'Offline'}
              </span>
            </div>

            <div className="flex items-center justify-between py-1 border-b border-slate-800/60">
              <span className="text-xs text-slate-400">ESP32 Hardware</span>
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${
                hardware?.connected ? 'bg-indigo-500/15 text-indigo-400' : 'bg-slate-800 text-slate-400'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${hardware?.connected ? 'bg-indigo-400 animate-ping' : 'bg-slate-500'}`}></span>
                {hardware?.connected ? 'Active / Receiving' : 'Standby / Listening'}
              </span>
            </div>
          </div>
        </div>

        {/* ESP32 Server Endpoint Info */}
        <div className="mt-4 pt-3 border-t border-slate-800/70">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
            <span className="flex items-center gap-1">
              <Server className="w-3 h-3 text-indigo-400" />
              ESP32 SERVER_URL
            </span>
            <button
              onClick={handleCopy}
              className="text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
            >
              {copiedIp ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedIp ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <div className="bg-slate-900/90 rounded-lg p-2 font-mono text-[11px] text-indigo-300 truncate border border-slate-800 select-all">
            {esp32TargetUrl}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* CARD 2: Current Slide                                    */}
      {/* ========================================================= */}
      <div className="bg-[#111624] border border-slate-800 hover:border-slate-700/80 rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all group">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Current Slide
            </span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <Layers className="w-5 h-5" />
            </div>
          </div>

          <div className="flex items-baseline gap-3 my-2">
            <span className="text-5xl font-extrabold text-white tracking-tight">
              {currentSlide}
            </span>
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Slide Active
            </span>
          </div>
        </div>

        {/* Manual Slide Navigation Controls */}
        <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center gap-2">
          <button
            onClick={() => handleManualSlide('prev')}
            disabled={currentSlide <= 1}
            className="flex-1 flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800 text-xs font-medium text-slate-200 border border-slate-700/60 transition-all active:scale-95"
            title="Previous Slide"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>
          <button
            onClick={() => handleManualSlide('next')}
            className="flex-1 flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white shadow-md shadow-indigo-600/25 transition-all active:scale-95"
            title="Next Slide"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* CARD 3: Presentation Timer                               */}
      {/* ========================================================= */}
      <div className="bg-[#111624] border border-slate-800 hover:border-slate-700/80 rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all group">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Presentation Timer
            </span>
            <div className={`p-2 rounded-xl ${timer.running ? 'bg-amber-500/10 text-amber-400' : 'bg-slate-800 text-slate-400'}`}>
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="my-1">
            <div className="font-mono text-4xl font-bold tracking-wider text-white">
              {timer.formattedTime || '00:00:00'}
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className={`w-2 h-2 rounded-full ${
                timer.running ? 'bg-emerald-400 animate-pulse' : timer.elapsedSeconds > 0 ? 'bg-amber-400' : 'bg-slate-600'
              }`}></span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {timer.running ? 'Timer Running' : timer.elapsedSeconds > 0 ? 'Paused' : 'Stopped'}
              </span>
            </div>
          </div>
        </div>

        {/* Timer Control Buttons */}
        <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center gap-2">
          {!timer.running ? (
            <button
              onClick={onTimerStart}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shadow-md shadow-emerald-600/25 transition-all active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Start</span>
            </button>
          ) : (
            <button
              onClick={onTimerStop}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white shadow-md shadow-amber-600/25 transition-all active:scale-95"
            >
              <Pause className="w-3.5 h-3.5 fill-white" />
              <span>Stop</span>
            </button>
          )}

          <button
            onClick={onTimerReset}
            className="flex items-center justify-center p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-all active:scale-95"
            title="Reset Timer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* CARD 4: Last Action                                      */}
      {/* ========================================================= */}
      <div className="bg-[#111624] border border-slate-800 hover:border-slate-700/80 rounded-2xl p-5 shadow-lg flex flex-col justify-between transition-all group">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Last Action
            </span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Activity className="w-5 h-5" />
            </div>
          </div>

          <div className="my-2">
            <div className="text-xl font-bold text-white flex items-center gap-2">
              {lastAction.action || 'No Action Yet'}
            </div>

            <div className="flex items-center gap-2 mt-2">
              {/* Source Badge */}
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                lastAction.source === 'Clap'
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : lastAction.source === 'Button'
                  ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}>
                {lastAction.source === 'Clap' && <Mic className="w-3 h-3" />}
                {lastAction.source === 'Button' && <MousePointerClick className="w-3 h-3" />}
                <span>{lastAction.source || 'System'}</span>
              </span>

              {/* Timestamp */}
              <span className="text-xs text-slate-400 font-mono">
                {lastAction.timestamp !== '--:--:--' ? lastAction.timestamp : 'Waiting...'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Detail Note */}
        <div className="mt-4 pt-3 border-t border-slate-800/70 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Trigger status</span>
          <span className="text-emerald-400 font-medium flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Synchronized
          </span>
        </div>
      </div>

    </div>
  );
}
