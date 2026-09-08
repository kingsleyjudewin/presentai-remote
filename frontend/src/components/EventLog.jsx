import React, { useState } from 'react';
import { 
  ListOrdered, 
  Trash2, 
  ChevronRight, 
  ChevronLeft, 
  MousePointerClick, 
  Mic, 
  Laptop, 
  Filter, 
  Clock 
} from 'lucide-react';

export default function EventLog({ events, onClearLogs }) {
  const [filterSource, setFilterSource] = useState('ALL');

  const filteredEvents = events.filter(evt => {
    if (filterSource === 'ALL') return true;
    return evt.source.toUpperCase() === filterSource;
  });

  return (
    <div className="bg-[#111624] border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
            <ListOrdered className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              Event Log
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                {events.length} {events.length === 1 ? 'event' : 'events'}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Live chronological stream of hardware and presenter actions
            </p>
          </div>
        </div>

        {/* Filters & Actions */}
        <div className="flex items-center gap-2.5 self-stretch sm:self-auto justify-between sm:justify-end">
          {/* Filter Pills */}
          <div className="flex items-center bg-slate-900/80 p-1 rounded-xl border border-slate-800 text-xs font-medium">
            <button
              onClick={() => setFilterSource('ALL')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                filterSource === 'ALL' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterSource('BUTTON')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                filterSource === 'BUTTON' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Button
            </button>
            <button
              onClick={() => setFilterSource('CLAP')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                filterSource === 'CLAP' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Clap
            </button>
          </div>

          {/* Clear Logs Button */}
          {events.length > 0 && (
            <button
              onClick={onClearLogs}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 hover:text-rose-400 hover:border-rose-500/30 text-xs font-medium text-slate-400 border border-slate-800 transition-all"
              title="Clear Event History"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Event Type</th>
              <th className="py-3 px-4">Source</th>
              <th className="py-3 px-4 text-right">Slide Progression</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-sans text-sm">
            {filteredEvents.length === 0 ? (
              <tr>
                <td colSpan="4" className="py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Clock className="w-8 h-8 text-slate-600 mb-1 animate-pulse" />
                    <p className="font-medium text-slate-400">No events recorded yet</p>
                    <p className="text-xs text-slate-600 max-w-sm">
                      Press the ESP32 button, clap near the microphone, or use the virtual remote controls to start sending events.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredEvents.map((evt, idx) => {
                const isNext = evt.action === 'next_slide';
                const isClap = evt.source.toLowerCase().includes('clap');
                const isButton = evt.source.toLowerCase().includes('button');

                return (
                  <tr 
                    key={evt.id || idx}
                    className="hover:bg-slate-800/30 transition-colors group"
                  >
                    {/* Column 1: Timestamp */}
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {evt.timestamp}
                    </td>

                    {/* Column 2: Event Type */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        isNext 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                          : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                      }`}>
                        {isNext ? (
                          <ChevronRight className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronLeft className="w-3.5 h-3.5" />
                        )}
                        {evt.eventType}
                      </span>
                    </td>

                    {/* Column 3: Source */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        isClap
                          ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                          : isButton
                          ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                          : 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'
                      }`}>
                        {isClap && <Mic className="w-3.5 h-3.5" />}
                        {isButton && <MousePointerClick className="w-3.5 h-3.5" />}
                        {!isClap && !isButton && <Laptop className="w-3.5 h-3.5" />}
                        {evt.source}
                      </span>
                    </td>

                    {/* Column 4: Slide Progression */}
                    <td className="py-3.5 px-4 text-right">
                      {evt.fromSlide !== undefined && evt.toSlide !== undefined ? (
                        <div className="font-mono text-xs text-slate-400">
                          Slide <span className="text-slate-300 font-semibold">{evt.fromSlide}</span>
                          <span className="mx-1 text-slate-600">➔</span>
                          <span className="text-indigo-400 font-bold">{evt.toSlide}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">Updated</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
