// PresentAI Remote - Google Slides Integration Content Script
(function () {
  const isTopFrame = (window.top === window);
  console.log('[PresentAI] Content script loaded on Google Slides. Frame:', isTopFrame ? 'TOP' : 'IFRAME/SLIDESHOW');

  // Prevent duplicate injections in the same window/frame
  if (window.__presentai_loaded) {
    return;
  }
  window.__presentai_loaded = true;

  // Create floating HUD element only on top frame
  let hud = null;
  if (isTopFrame) {
    hud = document.getElementById('presentai-hud');
    if (!hud) {
      hud = document.createElement('div');
      hud.id = 'presentai-hud';
      hud.innerHTML = `
        <div id="presentai-dot" class="disconnected"></div>
        <span id="presentai-text">PresentAI Remote: Connecting...</span>
      `;
      document.body.appendChild(hud);
    }
  }

  // Create toast notification element
  let toast = document.getElementById('presentai-toast');
  if (!toast && isTopFrame) {
    toast = document.createElement('div');
    toast.id = 'presentai-toast';
    document.body.appendChild(toast);
  }

  let toastTimeout = null;
  function showToast(message, color = '#38bdf8') {
    if (!toast) return;
    toast.textContent = message;
    toast.style.borderColor = color;
    toast.classList.add('show');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, 1800);
  }

  function setStatus(connected, text) {
    const dot = document.getElementById('presentai-dot');
    const label = document.getElementById('presentai-text');
    if (dot && label) {
      if (connected) {
        dot.className = '';
        label.textContent = text || 'PresentAI Remote: Connected 🟢';
      } else {
        dot.className = 'disconnected';
        label.textContent = text || 'PresentAI: Disconnected';
      }
    }
  }

  // Comprehensive slide navigation for Presentation Mode, Slideshow Iframes & Edit Mode
  function triggerSlideNavigation(direction) {
    const isNext = direction === 'next';

    // 1. Try finding and clicking native presentation UI buttons.
    // NOTE: deliberately no `[aria-label*="Next"]`/`[data-tooltip*="Next"]`
    // wildcard selectors here - on the real Slides editor page (which is still
    // present in the DOM behind a fullscreen slideshow iframe) those match
    // completely unrelated controls, e.g. the "Next edit (Ctrl+Alt+K)" version
    // history button. That decoy would get click()'d as a silent no-op and we'd
    // return before ever reaching the keyboard dispatch below that actually works.
    const nextBtnSelectors = [
      '.punch-viewer-navbar-next',
      '.punch-viewer-nav-next',
      '.punch-viewer-speakernotes-page-next',
      '[aria-label="Next"]',
      '[aria-label="Next slide"]',
      '[data-tooltip="Next"]'
    ];
    const prevBtnSelectors = [
      '.punch-viewer-navbar-prev',
      '.punch-viewer-navbar-previous',
      '.punch-viewer-nav-prev',
      '.punch-viewer-speakernotes-page-prev',
      '[aria-label="Previous"]',
      '[aria-label="Previous slide"]',
      '[data-tooltip="Previous"]'
    ];

    // Defense in depth: even an exact-match selector could someday collide with
    // an unrelated hidden/disabled control, so only accept a visible, enabled one.
    function isUsableButton(el) {
      if (!el || typeof el.click !== 'function') return false;
      if (el.offsetParent === null) return false; // not visible/rendered
      if (el.disabled) return false;
      if (el.getAttribute('aria-disabled') === 'true') return false;
      if (el.classList && el.classList.contains('goog-toolbar-button-disabled')) return false;
      return true;
    }

    // Take exactly ONE navigation action - Slides binds arrow keys, PageUp/Down,
    // Space, native buttons, and viewer clicks all to the same "advance" command,
    // so firing more than one of these per call used to multiply a single clap
    // into several slide jumps.
    const selectors = isNext ? nextBtnSelectors : prevBtnSelectors;
    for (const sel of selectors) {
      const btn = document.querySelector(sel);
      if (isUsableButton(btn)) {
        btn.click();
        pulseIndicator();
        return;
      }
    }

    // 2. No native nav chrome visible (e.g. fullscreen slideshow) - dispatch a
    // single Arrow key, but once PER DISTINCT DOCUMENT rather than once overall.
    // The real listener can live in the top document OR inside a same-origin
    // iframe (.punch-present-iframe / .docs-texteventtarget-iframe), and those
    // are separate DOM trees - an event dispatched on the outer document never
    // crosses into an iframe's own document, so we have to reach each one
    // directly. Within a single document we still fire only ONCE (picking the
    // most specific element) so we don't re-trigger the same listener via bubbling.
    const keyName = isNext ? 'ArrowRight' : 'ArrowLeft';
    const keyCode = isNext ? 39 : 37;

    function dispatchKeyOnce(doc, el) {
      if (!doc || !el) return;
      const eventInit = {
        key: keyName,
        code: keyName,
        keyCode: keyCode,
        which: keyCode,
        bubbles: true,
        cancelable: true,
        composed: true,
        view: doc.defaultView || window
      };
      try {
        el.dispatchEvent(new KeyboardEvent('keydown', eventInit));
        el.dispatchEvent(new KeyboardEvent('keyup', eventInit));
      } catch (e) {}
    }

    const viewerEl = document.querySelector('.punch-viewer-content') || document.querySelector('.punch-viewer-container');
    const inPresentationMode = !!(viewerEl || document.querySelector('iframe.punch-present-iframe'));

    if (inPresentationMode) {
      // Top document: one dispatch on the most specific element available.
      const topTarget = viewerEl || (document.activeElement !== document.body ? document.activeElement : document.body);
      dispatchKeyOnce(document, topTarget);

      // Presentation iframe, if the slideshow actually renders inside one - a
      // separate document that the top-level dispatch above cannot reach.
      let presentDoc = null;
      try {
        presentDoc = document.querySelector('iframe.punch-present-iframe')?.contentDocument || null;
      } catch (e) {} // cross-origin iframe - can't touch it, skip
      if (presentDoc) {
        dispatchKeyOnce(presentDoc, presentDoc.body);
      }

      // Docs' hidden key-capture iframe (used for IME/raw keystrokes) - also a
      // separate document from the top one.
      let textEventDoc = null;
      try {
        textEventDoc = document.querySelector('.docs-texteventtarget-iframe')?.contentDocument || null;
      } catch (e) {}
      if (textEventDoc) {
        dispatchKeyOnce(textEventDoc, textEventDoc.body);
      }

      pulseIndicator();
      return;
    }

    // 3. Edit Mode fallback: advance the filmstrip thumbnail selection once.
    try {
      const thumbnails = Array.from(document.querySelectorAll('.punch-filmstrip-thumbnail, [role="option"][aria-label*="Slide"]'));
      if (thumbnails.length > 0) {
        const activeIdx = thumbnails.findIndex(el =>
          el.getAttribute('aria-selected') === 'true' ||
          el.classList.contains('punch-filmstrip-thumbnail-selected')
        );

        if (activeIdx !== -1) {
          const targetIdx = isNext ? activeIdx + 1 : activeIdx - 1;
          if (targetIdx >= 0 && targetIdx < thumbnails.length) {
            const targetEl = thumbnails[targetIdx];
            targetEl.click();
            targetEl.focus();
          }
        }
      }
    } catch (e) {}

    pulseIndicator();
  }

  function pulseIndicator() {
    const dot = document.getElementById('presentai-dot');
    if (dot) {
      dot.classList.add('pulsing');
      setTimeout(() => dot.classList.remove('pulsing'), 300);
    }
  }

  function handleAction(action, source, icon) {
    if (action === 'next_slide') {
      triggerSlideNavigation('next');
      if (isTopFrame) {
        showToast(`${icon || '👉'} ${source}: Next Slide ➔`, '#22c55e');
      }
    } else if (action === 'previous_slide') {
      triggerSlideNavigation('prev');
      if (isTopFrame) {
        showToast(`${icon || '👈'} ${source}: Previous Slide ⬅`, '#38bdf8');
      }
    }
  }

  // Listen for messages from Chrome Extension Background Service Worker
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === 'status') {
        setStatus(message.connected, message.text);
      } else if (message.type === 'action') {
        handleAction(message.action, message.source, message.icon);
      }
    });

    // Request initial connection status
    chrome.runtime.sendMessage({ type: 'get_status' }, (response) => {
      if (chrome.runtime.lastError) return;
      if (response) {
        setStatus(response.connected, response.text);
      }
    });
  }

  // Also support postMessage from bridge if needed
  window.addEventListener('message', (event) => {
    if (event.data && event.data.presentai) {
      const { action, source } = event.data;
      const icon = source && source.toLowerCase().includes('clap') ? '👏' : '🔘';
      setStatus(true, 'PresentAI Remote: Connected 🟢');
      handleAction(action, source || 'Hardware', icon);
    }
  });

  window.presentaiNext = () => triggerSlideNavigation('next');
  window.presentaiPrev = () => triggerSlideNavigation('prev');
})();
