const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const os = require('os');

const app = express();
const server = http.createServer(app);

// Enable CORS for all routes and origins
app.use(cors());
app.use(express.json());

// Set up Socket.IO with permissive CORS
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;

// Helper: Format seconds to HH:MM:SS
function formatTime(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map(v => String(v).padStart(2, '0')).join(':');
}

// Helper: Get local IP addresses for easy ESP32 configuration
function getLocalIPAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      // Skip over non-IPv4 and internal (i.e. 127.0.0.1) addresses
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push({ interface: name, address: net.address });
      }
    }
  }
  return addresses;
}

// Helper: Current timestamp format (HH:MM:SS)
function getFormattedTimestamp() {
  const now = new Date();
  return now.toTimeString().split(' ')[0]; // returns "10:21:01"
}

// In-Memory State
const state = {
  currentSlide: 1,
  timer: {
    running: false,
    elapsedSeconds: 0,
    formattedTime: '00:00:00',
    startedAt: null
  },
  lastAction: {
    action: 'None',
    source: 'None',
    rawAction: 'none',
    timestamp: '--:--:--'
  },
  events: [],
  hardware: {
    lastSeen: null,
    connected: false
  }
};

// Periodic Timer Interval (1 second ticks when running)
let timerInterval = null;

function startTimerInterval() {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    if (state.timer.running) {
      state.timer.elapsedSeconds += 1;
      state.timer.formattedTime = formatTime(state.timer.elapsedSeconds);
      io.emit('timer_tick', {
        timer: state.timer
      });
    }
  }, 1000);
}

function stopTimerInterval() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

// Check hardware connectivity (mark disconnected if no ping/event for 45 seconds)
setInterval(() => {
  if (state.hardware.lastSeen) {
    const elapsed = Date.now() - state.hardware.lastSeen;
    if (elapsed > 45000 && state.hardware.connected) {
      state.hardware.connected = false;
      io.emit('hardware_status', state.hardware);
      io.emit('state_update', getPublicState());
    }
  }
}, 5000);

function getPublicState() {
  return {
    currentSlide: state.currentSlide,
    timer: state.timer,
    lastAction: state.lastAction,
    events: state.events.slice(0, 50),
    hardware: state.hardware,
    serverIps: getLocalIPAddresses(),
    serverPort: PORT
  };
}

// Broadcast complete state update
function broadcastState() {
  io.emit('state_update', getPublicState());
}

// ==========================================
// SERVER-SENT EVENTS (SSE) FOR BROWSER INTEGRATIONS (Google Slides, etc.)
// ==========================================
const sseClients = new Set();

function broadcastSSE(data) {
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch (err) {
      sseClients.delete(client);
    }
  }
}

// Keep-alive heartbeat every 20 seconds
setInterval(() => {
  for (const client of sseClients) {
    try {
      client.write(': keepalive\n\n');
    } catch (err) {
      sseClients.delete(client);
    }
  }
}, 20000);

// ==========================================
// REST API ROUTES
// ==========================================

// GET /events/stream - Lightweight SSE stream for Google Slides / browser extensions
app.get('/events/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ type: 'connected', currentSlide: state.currentSlide })}\n\n`);
  sseClients.add(res);

  req.on('close', () => {
    sseClients.delete(res);
  });
});

// GET /bridge - Pop-up bridge window for controlling Google Slides without Chrome Extension
app.get('/bridge', (req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>PresentAI Remote Bridge</title>
  <style>
    body {
      background: #0f172a;
      color: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 85vh;
      text-align: center;
      user-select: none;
    }
    .card {
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      padding: 20px;
      max-width: 320px;
      width: 100%;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(34, 197, 94, 0.15);
      color: #4ade80;
      border: 1px solid rgba(34, 197, 94, 0.3);
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 14px;
    }
    .badge .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #22c55e;
      box-shadow: 0 0 8px #22c55e;
    }
    .badge.disconnected {
      background: rgba(239, 68, 68, 0.15);
      color: #f87171;
      border-color: rgba(239, 68, 68, 0.3);
    }
    .badge.disconnected .dot {
      background: #ef4444;
      box-shadow: 0 0 8px #ef4444;
    }
    h2 {
      margin: 0 0 6px 0;
      font-size: 18px;
      color: #f1f5f9;
    }
    p {
      color: #94a3b8;
      font-size: 13px;
      margin: 0 0 16px 0;
    }
    .last-action {
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      padding: 10px;
      font-size: 14px;
      font-weight: 600;
      color: #38bdf8;
      min-height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .btn-group {
      display: flex;
      gap: 8px;
      margin-top: 14px;
    }
    button {
      flex: 1;
      background: #334155;
      color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    button:hover {
      background: #475569;
    }
    .hint {
      margin-top: 14px;
      font-size: 11px;
      color: #64748b;
      line-height: 1.4;
    }
  </style>
</head>
<body>
  <div class="card">
    <div id="statusBadge" class="badge">
      <span class="dot"></span>
      <span id="statusText">Connected to Remote</span>
    </div>
    <h2>PresentAI Bridge</h2>
    <p>Forwarding claps & button presses directly to your Google Slides tab.</p>
    <div id="lastActionBox" class="last-action">
      <span>Ready & Listening...</span>
    </div>
    <div class="btn-group">
      <button onclick="simulate('previous_slide')">⬅ Prev</button>
      <button onclick="simulate('next_slide')">Next ➔</button>
    </div>
    <div class="hint">
      Keep this tiny window open in the background while presenting.
    </div>
  </div>

  <script>
    const statusBadge = document.getElementById('statusBadge');
    const statusText = document.getElementById('statusText');
    const lastActionBox = document.getElementById('lastActionBox');

    function sendToSlides(action, source = 'Hardware') {
      const icon = source.toLowerCase().includes('clap') ? '👏' : '🔘';
      lastActionBox.innerHTML = '<span>' + icon + ' ' + source + ': ' + (action === 'next_slide' ? 'Next Slide ➔' : 'Previous Slide ⬅') + '</span>';
      
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({
          presentai: true,
          action: action,
          source: source
        }, '*');
      }
    }

    function simulate(action) {
      sendToSlides(action, 'Bridge Button');
    }

    const es = new EventSource('/events/stream');
    es.onopen = () => {
      statusBadge.className = 'badge';
      statusText.textContent = 'Connected to Remote';
    };
    es.onerror = () => {
      statusBadge.className = 'badge disconnected';
      statusText.textContent = 'Reconnecting...';
    };
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.action === 'next_slide' || data.action === 'previous_slide') {
          sendToSlides(data.action, data.source || 'Hardware');
        }
      } catch (err) {}
    };
  </script>
</body>
</html>`);
});

// GET /status - Overall system status
app.get('/status', (req, res) => {
  res.json({
    status: 'ok',
    isConnected: true,
    ...getPublicState()
  });
});

// GET /slides - Current slide number
app.get('/slides', (req, res) => {
  res.json({
    currentSlide: state.currentSlide
  });
});

// POST /slides/set - Direct slide jump
app.post('/slides/set', (req, res) => {
  const { slide } = req.body;
  const slideNum = parseInt(slide, 10);
  if (!isNaN(slideNum) && slideNum >= 1) {
    state.currentSlide = slideNum;
    state.lastAction = {
      action: `Jump to Slide ${slideNum}`,
      source: 'Dashboard',
      rawAction: 'set_slide',
      timestamp: getFormattedTimestamp()
    };
    broadcastState();
    broadcastSSE({
      action: 'set_slide',
      source: 'Dashboard',
      currentSlide: state.currentSlide,
      timestamp: state.lastAction.timestamp
    });
    return res.json({ success: true, currentSlide: state.currentSlide });
  }
  res.status(400).json({ error: 'Invalid slide number. Must be >= 1.' });
});

// POST /event - Handle button & clap events from ESP32 or Web
app.post('/event', (req, res) => {
  const { source, action } = req.body;

  if (!action) {
    return res.status(400).json({ error: 'Missing action parameter in request body' });
  }

  const normalizedAction = String(action).toLowerCase().trim();
  const normalizedSource = source ? String(source).toLowerCase().trim() : 'unknown';

  let eventTypeLabel = '';
  let previousSlide = state.currentSlide;

  if (normalizedAction === 'next_slide') {
    state.currentSlide += 1;
    eventTypeLabel = 'Next Slide';
  } else if (normalizedAction === 'previous_slide') {
    state.currentSlide = Math.max(1, state.currentSlide - 1);
    eventTypeLabel = 'Previous Slide';
  } else {
    return res.status(400).json({
      error: `Unknown action: "${action}". Supported actions: "next_slide", "previous_slide".`
    });
  }

  // Determine friendly source label
  let sourceLabel = 'Button';
  if (normalizedSource === 'clap') {
    sourceLabel = 'Clap';
  } else if (normalizedSource === 'button') {
    sourceLabel = 'Button';
  } else if (normalizedSource === 'web' || normalizedSource === 'simulator') {
    sourceLabel = 'Simulator';
  } else {
    sourceLabel = normalizedSource.charAt(0).toUpperCase() + normalizedSource.slice(1);
  }

  // Update hardware last seen if it came from ESP32 (button or clap)
  if (normalizedSource === 'button' || normalizedSource === 'clap') {
    state.hardware.connected = true;
    state.hardware.lastSeen = Date.now();
  }

  const timestamp = getFormattedTimestamp();

  // Update last action
  state.lastAction = {
    action: eventTypeLabel,
    source: sourceLabel,
    rawAction: normalizedAction,
    timestamp
  };

  // Create event record
  const newEvent = {
    id: Date.now() + '-' + Math.random().toString(36).substr(2, 5),
    timestamp,
    eventType: eventTypeLabel,
    action: normalizedAction,
    source: sourceLabel,
    fromSlide: previousSlide,
    toSlide: state.currentSlide
  };

  // Prepend to event log (keep last 200 events)
  state.events.unshift(newEvent);
  if (state.events.length > 200) {
    state.events.pop();
  }

  // Emit WebSocket events
  io.emit('event_received', newEvent);
  io.emit('slide_change', {
    currentSlide: state.currentSlide,
    previousSlide,
    action: normalizedAction,
    source: sourceLabel,
    timestamp
  });
  broadcastState();
  broadcastSSE({
    action: normalizedAction,
    source: sourceLabel,
    currentSlide: state.currentSlide,
    previousSlide,
    timestamp
  });

  console.log(`[EVENT] ${timestamp} | ${eventTypeLabel} via ${sourceLabel} | Slide: ${previousSlide} -> ${state.currentSlide}`);

  res.json({
    success: true,
    message: `Processed ${eventTypeLabel} from ${sourceLabel}`,
    currentSlide: state.currentSlide,
    event: newEvent
  });
});

// POST /timer/start - Start or resume presentation timer
app.post('/timer/start', (req, res) => {
  if (!state.timer.running) {
    state.timer.running = true;
    state.timer.startedAt = Date.now();
    startTimerInterval();
    console.log(`[TIMER] Started at ${getFormattedTimestamp()}`);
    io.emit('timer_status', state.timer);
    broadcastState();
  }
  res.json({
    success: true,
    message: 'Presentation timer started',
    timer: state.timer
  });
});

// POST /timer/stop - Pause presentation timer
app.post('/timer/stop', (req, res) => {
  if (state.timer.running) {
    state.timer.running = false;
    stopTimerInterval();
    console.log(`[TIMER] Stopped at ${getFormattedTimestamp()} (${state.timer.formattedTime})`);
    io.emit('timer_status', state.timer);
    broadcastState();
  }
  res.json({
    success: true,
    message: 'Presentation timer stopped',
    timer: state.timer
  });
});

// POST /timer/reset - Reset presentation timer to 0
app.post('/timer/reset', (req, res) => {
  state.timer.running = false;
  stopTimerInterval();
  state.timer.elapsedSeconds = 0;
  state.timer.formattedTime = '00:00:00';
  state.timer.startedAt = null;
  console.log(`[TIMER] Reset to 00:00:00`);
  io.emit('timer_status', state.timer);
  broadcastState();

  res.json({
    success: true,
    message: 'Presentation timer reset',
    timer: state.timer
  });
});

// DELETE /events - Clear event logs
app.delete('/events', (req, res) => {
  state.events = [];
  broadcastState();
  res.json({ success: true, message: 'Event logs cleared' });
});

// GET /network - Helper to inspect server network configuration
app.get('/network', (req, res) => {
  res.json({
    port: PORT,
    interfaces: getLocalIPAddresses(),
    hint: 'Use one of these IP addresses in your ESP32 SERVER_URL: http://<IP>:' + PORT + '/event'
  });
});

// ==========================================
// SOCKET.IO EVENT HANDLING
// ==========================================
io.on('connection', (socket) => {
  console.log(`[SOCKET] Client connected: ${socket.id}`);

  // Send current state immediately on connection
  socket.emit('initial_state', getPublicState());

  // Allow clients to trigger actions via Socket if preferred
  socket.on('send_event', (payload) => {
    // Route through event handler logic
    const { source, action } = payload || {};
    if (action === 'next_slide' || action === 'previous_slide') {
      let previousSlide = state.currentSlide;
      let eventTypeLabel = '';

      if (action === 'next_slide') {
        state.currentSlide += 1;
        eventTypeLabel = 'Next Slide';
      } else {
        state.currentSlide = Math.max(1, state.currentSlide - 1);
        eventTypeLabel = 'Previous Slide';
      }

      const timestamp = getFormattedTimestamp();
      const sourceLabel = source === 'clap' ? 'Clap' : source === 'button' ? 'Button' : 'Simulator';

      if (source === 'button' || source === 'clap') {
        state.hardware.connected = true;
        state.hardware.lastSeen = Date.now();
      }

      state.lastAction = {
        action: eventTypeLabel,
        source: sourceLabel,
        rawAction: action,
        timestamp
      };

      const newEvent = {
        id: Date.now() + '-' + Math.random().toString(36).substr(2, 5),
        timestamp,
        eventType: eventTypeLabel,
        action,
        source: sourceLabel,
        fromSlide: previousSlide,
        toSlide: state.currentSlide
      };

      state.events.unshift(newEvent);
      if (state.events.length > 200) state.events.pop();

      io.emit('event_received', newEvent);
      io.emit('slide_change', {
        currentSlide: state.currentSlide,
        previousSlide,
        action,
        source: sourceLabel,
        timestamp
      });
      broadcastState();
    }
  });

  socket.on('timer_action', (action) => {
    if (action === 'start' && !state.timer.running) {
      state.timer.running = true;
      state.timer.startedAt = Date.now();
      startTimerInterval();
      io.emit('timer_status', state.timer);
      broadcastState();
    } else if (action === 'stop' && state.timer.running) {
      state.timer.running = false;
      stopTimerInterval();
      io.emit('timer_status', state.timer);
      broadcastState();
    } else if (action === 'reset') {
      state.timer.running = false;
      stopTimerInterval();
      state.timer.elapsedSeconds = 0;
      state.timer.formattedTime = '00:00:00';
      state.timer.startedAt = null;
      io.emit('timer_status', state.timer);
      broadcastState();
    }
  });

  socket.on('disconnect', () => {
    console.log(`[SOCKET] Client disconnected: ${socket.id}`);
  });
});

// Start server
server.listen(PORT, '0.0.0.0', () => {
  console.log('====================================================');
  console.log(` PresentAI Remote Backend running on port ${PORT}`);
  console.log(' Available IP addresses for ESP32 SERVER_URL:');
  const ips = getLocalIPAddresses();
  if (ips.length === 0) {
    console.log(`   http://localhost:${PORT}/event`);
  } else {
    ips.forEach(ip => {
      console.log(`   http://${ip.address}:${PORT}/event (${ip.interface})`);
    });
  }
  console.log('====================================================');
});
