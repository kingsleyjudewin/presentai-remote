# PresentAI Remote - Google Slides Integration

Connects your Google Slides presentation to your ESP32 PresentAI Remote so you can advance and rewind slides with claps 👏 and button presses 🔘.

---

## Why Pasting Code in the DevTools Console Failed

If you open Google Slides (`https://docs.google.com/...`) and paste script code directly into the browser console, Google Chrome blocks it because:
1. **Content Security Policy (CSP):** Google Docs enforces strict security rules that prohibit scripts on `docs.google.com` from establishing connections to external or local HTTP endpoints.
2. **Mixed Content:** Google Slides is `https://`, whereas the local server is `http://localhost:5000`. Browsers block insecure requests from HTTPS pages.

---

## ✅ Solution 1: Install the Chrome Extension (Recommended - 20 seconds)

Chrome extensions have elevated security privileges and run a background service worker that easily communicates with `localhost:5000` without CSP or Mixed Content restrictions.

### Steps:
1. Open Google Chrome and go to:
   ```text
   chrome://extensions
   ```
2. In the top-right corner, toggle **Developer mode** to **ON**.
3. In the top-left corner, click **Load unpacked**.
4. Select this directory:
   ```text
   /home/kingsley-judewin/clap detection system/google-slides-extension
   ```
5. Open your Google Slides presentation and reload the page (F5).
6. You will see a small badge in the bottom-right corner:
   `PresentAI Remote: Connected 🟢`
7. Click **Slideshow** (or present in edit mode). Every clap 👏 or button press 🔘 will now change slides!

---

## ⚡ Solution 2: Instant Console Paste via Bridge Popup (No Extension Required)

If you prefer pasting code into the Google Slides console without installing an extension, you can use our **Bridge Window** technique!

1. Open your Google Slides presentation in Chrome.
2. Press `Ctrl + Shift + J` (or `F12`) to open the **Console**.
3. Copy and paste the entire code from [`console-snippet.js`](./console-snippet.js) and press **Enter**:

```javascript
(function() {
  function triggerSlide(dir) {
    const isNext = dir === 'next';
    const nextBtns = ['.punch-viewer-navbar-next', '.punch-viewer-nav-next', '[aria-label*="Next"]', '[data-tooltip="Next"]'];
    const prevBtns = ['.punch-viewer-navbar-prev', '.punch-viewer-nav-prev', '[aria-label*="Previous"]', '[data-tooltip="Previous"]'];
    for (const sel of (isNext ? nextBtns : prevBtns)) {
      const b = document.querySelector(sel);
      if (b && typeof b.click === 'function') { b.click(); return; }
    }
    const ev = { key: isNext ? 'ArrowRight' : 'ArrowLeft', code: isNext ? 'ArrowRight' : 'ArrowLeft', keyCode: isNext ? 39 : 37, which: isNext ? 39 : 37, bubbles: true, cancelable: true, view: window };
    [document.activeElement, document.querySelector('.punch-viewer-container'), document.body, document, window].filter(Boolean).forEach(t => {
      try { t.dispatchEvent(new KeyboardEvent('keydown', ev)); t.dispatchEvent(new KeyboardEvent('keyup', ev)); } catch(e){}
    });
    try {
      const thumbs = Array.from(document.querySelectorAll('.punch-filmstrip-thumbnail, [role="option"][aria-label*="Slide"]'));
      const idx = thumbs.findIndex(e => e.getAttribute('aria-selected') === 'true' || e.classList.contains('punch-filmstrip-thumbnail-selected'));
      if (idx !== -1 && thumbs[isNext ? idx + 1 : idx - 1]) thumbs[isNext ? idx + 1 : idx - 1].click();
    } catch (e) {}
  }
  window.addEventListener('message', (e) => {
    if (e.data && e.data.presentai) {
      triggerSlide(e.data.action === 'next_slide' ? 'next' : 'prev');
    }
  });
  window.open('http://localhost:5000/bridge', 'PresentAIBridge', 'width=380,height=340');
  console.log('🎉 PresentAI Remote Bridge active!');
})();
```

4. If prompted by Chrome, allow popups for `docs.google.com`.
5. A tiny bridge window will pop up in the background (`🟢 Connected to Remote`).
6. Start your slideshow — your claps and buttons will now navigate slides!
