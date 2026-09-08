(function () {
  function go(dir) {
    var isNext = (dir === 'next');
    var q = isNext ? 'Next' : 'Prev';
    var btn = document.querySelector('[aria-label*="' + q + '"]');
    if (btn && btn.click) {
      btn.click();
      return;
    }
    var keyName = isNext ? 'ArrowRight' : 'ArrowLeft';
    var code = isNext ? 39 : 37;
    var ev = {
      key: keyName,
      code: keyName,
      keyCode: code,
      which: code,
      bubbles: true,
      cancelable: true
    };
    document.dispatchEvent(new KeyboardEvent('keydown', ev));
    document.dispatchEvent(new KeyboardEvent('keyup', ev));
  }

  window.addEventListener('message', function (e) {
    if (e.data && e.data.presentai) {
      var act = (e.data.action === 'next_slide') ? 'next' : 'prev';
      go(act);
    }
  });

  window.open('http://localhost:5000/bridge', 'PresentAIBridge', 'width=350,height=350');
  console.log('PresentAI Remote Bridge connected!');
})();
