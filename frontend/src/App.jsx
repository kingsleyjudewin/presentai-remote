import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import Header from './components/Header';
import Cards from './components/Cards';
import EventLog from './components/EventLog';
import SimulatorPanel from './components/SimulatorPanel';
import WiringModal from './components/WiringModal';
import { soundEffects } from './utils/audioFeedback';

// Derive backend URL
const BACKEND_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000'
  : `http://${window.location.hostname}:5000`;

export default function App() {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(1);
  const [timer, setTimer] = useState({
    running: false,
    elapsedSeconds: 0,
    formattedTime: '00:00:00'
  });
  const [lastAction, setLastAction] = useState({
    action: 'None',
    source: 'None',
    timestamp: '--:--:--'
  });
  const [events, setEvents] = useState([]);
  const [hardware, setHardware] = useState({ connected: false, lastSeen: null });
  const [serverIps, setServerIps] = useState([]);
  const [serverPort, setServerPort] = useState(5000);

  // UI state
  const [showSimulator, setShowSimulator] = useState(true);
  const [showWiringGuide, setShowWiringGuide] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Initialize Socket.IO connection
  useEffect(() => {
    const s = io(BACKEND_URL, {
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      transports: ['websocket', 'polling']
    });

    s.on('connect', () => {
      console.log('[SOCKET] Connected to backend');
      setIsConnected(true);
    });

    s.on('disconnect', () => {
      console.log('[SOCKET] Disconnected from backend');
      setIsConnected(false);
    });

    s.on('initial_state', (data) => {
      if (data) {
        if (data.currentSlide !== undefined) setCurrentSlide(data.currentSlide);
        if (data.timer) setTimer(data.timer);
        if (data.lastAction) setLastAction(data.lastAction);
        if (data.events) setEvents(data.events);
        if (data.hardware) setHardware(data.hardware);
        if (data.serverIps) setServerIps(data.serverIps);
        if (data.serverPort) setServerPort(data.serverPort);
      }
    });

    s.on('state_update', (data) => {
      if (data) {
        if (data.currentSlide !== undefined) setCurrentSlide(data.currentSlide);
        if (data.timer) setTimer(data.timer);
        if (data.lastAction) setLastAction(data.lastAction);
        if (data.events) setEvents(data.events);
        if (data.hardware) setHardware(data.hardware);
        if (data.serverIps) setServerIps(data.serverIps);
      }
    });

    s.on('timer_tick', (data) => {
      if (data && data.timer) {
        setTimer(data.timer);
      }
    });

    s.on('timer_status', (data) => {
      if (data) {
        setTimer(data);
      }
    });

    s.on('event_received', (newEvent) => {
      if (newEvent) {
        setEvents((prev) => [newEvent, ...prev.filter(e => e.id !== newEvent.id)].slice(0, 50));
        
        // Audio feedback on incoming remote hardware event
        if (newEvent.source.toLowerCase().includes('clap')) {
          soundEffects.playClap();
        } else if (newEvent.source.toLowerCase().includes('button')) {
          soundEffects.playClick();
        }
      }
    });

    s.on('slide_change', (data) => {
      if (data && data.currentSlide !== undefined) {
        setCurrentSlide(data.currentSlide);
      }
    });

    s.on('hardware_status', (hw) => {
      if (hw) setHardware(hw);
    });

    setSocket(s);

    // Initial fetch of /status fallback
    fetch(`${BACKEND_URL}/status`)
      .then(res => res.json())
      .then(data => {
        if (data) {
          if (data.currentSlide !== undefined) setCurrentSlide(data.currentSlide);
          if (data.timer) setTimer(data.timer);
          if (data.lastAction) setLastAction(data.lastAction);
          if (data.events) setEvents(data.events);
          if (data.hardware) setHardware(data.hardware);
          if (data.serverIps) setServerIps(data.serverIps);
        }
      })
      .catch(err => console.error('Error fetching initial status:', err));

    return () => {
      s.disconnect();
    };
  }, []);

  // REST Action Handlers
  const handleTriggerEvent = async (source, action) => {
    try {
      const res = await fetch(`${BACKEND_URL}/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source, action })
      });
      const data = await res.json();
      if (data.currentSlide !== undefined) {
        setCurrentSlide(data.currentSlide);
      }
    } catch (err) {
      console.error('Failed to trigger event:', err);
    }
  };

  const handleTimerStart = async () => {
    try {
      await fetch(`${BACKEND_URL}/timer/start`, { method: 'POST' });
    } catch (err) {
      console.error('Failed to start timer:', err);
    }
  };

  const handleTimerStop = async () => {
    try {
      await fetch(`${BACKEND_URL}/timer/stop`, { method: 'POST' });
    } catch (err) {
      console.error('Failed to stop timer:', err);
    }
  };

  const handleTimerReset = async () => {
    try {
      await fetch(`${BACKEND_URL}/timer/reset`, { method: 'POST' });
    } catch (err) {
      console.error('Failed to reset timer:', err);
    }
  };

  const handleClearLogs = async () => {
    try {
      await fetch(`${BACKEND_URL}/events`, { method: 'DELETE' });
      setEvents([]);
    } catch (err) {
      console.error('Failed to clear logs:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* Top Navigation Header */}
      <Header 
        isConnected={isConnected}
        hardware={hardware}
        onOpenGuide={() => setShowWiringGuide(true)}
        showSimulator={showSimulator}
        setShowSimulator={setShowSimulator}
        soundEnabled={soundEnabled}
        setSoundEnabled={setSoundEnabled}
      />

      {/* Main Dashboard Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
        
        {/* Optional Virtual Remote Simulator */}
        {showSimulator && (
          <SimulatorPanel 
            onTriggerEvent={handleTriggerEvent}
            onClose={() => setShowSimulator(false)}
          />
        )}

        {/* 4 Core Requirement Cards */}
        <Cards 
          isConnected={isConnected}
          hardware={hardware}
          currentSlide={currentSlide}
          timer={timer}
          lastAction={lastAction}
          serverIps={serverIps}
          serverPort={serverPort}
          onSlideChange={(action) => handleTriggerEvent('web', action)}
          onTimerStart={handleTimerStart}
          onTimerStop={handleTimerStop}
          onTimerReset={handleTimerReset}
        />

        {/* Event Log Table */}
        <EventLog 
          events={events}
          onClearLogs={handleClearLogs}
        />

      </main>

      {/* Wiring & Hardware Setup Modal */}
      <WiringModal 
        isOpen={showWiringGuide}
        onClose={() => setShowWiringGuide(false)}
        serverIps={serverIps}
        serverPort={serverPort}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-4 px-6 text-center text-xs text-slate-500">
        <p>PresentAI Remote &copy; 2026 &bull; Real-Time ESP32 Clap Detection &amp; Slide Navigation System</p>
      </footer>
    </div>
  );
}
