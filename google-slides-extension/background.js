// PresentAI Remote - Background Service Worker (Manifest V3)
// Connects to local PresentAI Backend and routes slide events to Google Slides tabs

let isConnected = false;
let abortController = null;
let retryTimeout = null;

async function connectStream() {
  if (abortController) {
    try { abortController.abort(); } catch (e) {}
  }
  abortController = new AbortController();

  try {
    console.log('[PresentAI Background] Connecting to http://localhost:5000/events/stream...');
    const response = await fetch('http://localhost:5000/events/stream', {
      signal: abortController.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }

    isConnected = true;
    console.log('[PresentAI Background] Connected to event stream');
    broadcastToTabs({
      type: 'status',
      connected: true,
      text: 'PresentAI Remote: Connected 🟢'
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || ''; // Keep trailing incomplete line in buffer

      for (const chunk of chunks) {
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const rawData = line.slice(6).trim();
            if (!rawData) continue;
            try {
              const data = JSON.parse(rawData);
              handleIncomingEvent(data);
            } catch (err) {
              console.warn('[PresentAI Background] Failed to parse SSE message:', err);
            }
          }
        }
      }
    }
  } catch (err) {
    if (err.name !== 'AbortError') {
      console.warn('[PresentAI Background] Connection error:', err.message);
    }
  } finally {
    isConnected = false;
    broadcastToTabs({
      type: 'status',
      connected: false,
      text: 'PresentAI: Reconnecting...'
    });

    if (retryTimeout) clearTimeout(retryTimeout);
    retryTimeout = setTimeout(connectStream, 2500);
  }
}

function handleIncomingEvent(data) {
  if (data.type === 'connected') {
    isConnected = true;
    broadcastToTabs({
      type: 'status',
      connected: true,
      text: 'PresentAI Remote: Connected 🟢'
    });
    return;
  }

  const action = data.action;
  if (action === 'next_slide' || action === 'previous_slide') {
    const source = data.source || 'Hardware';
    const icon = source.toLowerCase().includes('clap') ? '👏' : '🔘';

    console.log(`[PresentAI Background] Dispatching ${action} from ${source}`);
    broadcastToTabs({
      type: 'action',
      action,
      source,
      icon,
      timestamp: data.timestamp
    });
  }
}

function broadcastToTabs(message) {
  chrome.tabs.query({ url: '*://docs.google.com/presentation/*' }, (tabs) => {
    if (!tabs || !tabs.length) return;
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, message, () => {
        // Explicitly consume runtime.lastError to avoid console warnings
        if (chrome.runtime.lastError) {
          // Tab does not have content script yet or is reloading
        }
      });
    }
  });
}

// Listen for status inquiries from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'get_status') {
    sendResponse({
      connected: isConnected,
      text: isConnected ? 'PresentAI Remote: Connected 🟢' : 'PresentAI: Connecting...'
    });
  }
  return true;
});

// Start connection
connectStream();
