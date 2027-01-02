/* Long films lie here in pieces of six seconds (HLS), so a film starts at once and only what is watched is loaded.
 * Apple's browsers play such a film by themselves. The others get hls.js (Apache License 2.0, see hls.LICENSE.txt), fetched only when a film is opened. */
(function () {
  'use strict';
  var d = document, hls = null, here = d.currentScript.src.replace(/[^/]*$/, '');
  function lib() { return window.Hls ? Promise.resolve() : new Promise(function (ok, no) { var s = d.createElement('script'); s.src = here + 'hls.light.min.js?v=1.7.5'; s.onload = ok; s.onerror = no; d.head.appendChild(s); }); }
  function stop() { if (hls) { hls.destroy(); hls = null; } }
  function play(v, src) {
    stop(); var go = function () { v.play().catch(function () {}); }, own = function () { v.src = src; go(); };
    if (/apple/i.test(navigator.vendor) && v.canPlayType('application/vnd.apple.mpegurl')) { own(); return; }
    lib().then(function () {
      var box = v.closest('dialog'); if (box && !box.open) return; if (!window.Hls.isSupported()) { own(); return; }
      hls = new window.Hls({ maxBufferLength: 30, backBufferLength: 30 }); hls.on(window.Hls.Events.MANIFEST_PARSED, go); hls.loadSource(src); hls.attachMedia(v);
    }, own);
  }
  /* any button with data-hls opens the film box of its page */
  var box = d.querySelector('#film') || d.querySelector('dialog[aria-label="Film"]'), v = box && box.querySelector('video'), cap = box && box.querySelector('.lb-cap'), opener = null; if (!box || !box.showModal) return;
  d.addEventListener('click', function (e) { var b = e.target.closest('[data-hls]'); if (!b) return; opener = b; if (cap) cap.textContent = b.getAttribute('data-cap') || ''; v.poster = b.getAttribute('data-poster') || ''; box.showModal(); play(v, new URL(b.getAttribute('data-hls'), location.href).href); });
  box.addEventListener('close', function () { stop(); if (opener) { v.removeAttribute('poster'); opener.focus(); opener = null; } });
})();
