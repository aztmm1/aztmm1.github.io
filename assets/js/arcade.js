/* Front page: the simple game menu (used where the 3D hall cannot run), the shelf of posters and the films. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

    var mx = 0, my = 0, sx = 0, sy = 0;
  addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  /* ---- pixel wipe ---- */
  var wc = $('.wipe'), wx = wc.getContext('2d'), wiping = false;
  function wipe(color, mid) {
    if (still || wiping) { mid(); return; }
    wiping = true; var C = innerWidth < 700 ? 36 : 56, W = wc.width = innerWidth, H = wc.height = innerHeight, cols = Math.ceil(W / C), rows = Math.ceil(H / C), t0 = performance.now(), done = false, seed = [];
    for (var i = 0; i < cols * rows; i++) seed.push(Math.random() * 0.35 + (i % cols) / cols * 0.65);
    (function frame(now) {
      var t = (now - t0) / 330; wx.clearRect(0, 0, W, H); wx.fillStyle = color;
      if (t >= 1 && !done) { done = true; mid(); }
      for (var i = 0; i < seed.length; i++) { var k = t < 1 ? clamp((t - seed[i] * 0.6) / 0.4, 0, 1) : 1 - clamp((t - 1 - seed[i] * 0.6) / 0.4, 0, 1); if (k <= 0) continue; var s = Math.ceil(C * k) + 1, x = (i % cols) * C + (C - s) / 2, y = Math.floor(i / cols) * C + (C - s) / 2; wx.fillRect(Math.floor(x), Math.floor(y), s, s); }
      if (t < 2) requestAnimationFrame(frame); else { wx.clearRect(0, 0, W, H); wiping = false; }
    })(t0);
  }

  /* ---- choose your game ---- */
  var GAMES = JSON.parse($('#games-data').textContent), pick = $('.pick'), tabs = $$('.roster button'), pic = $('.crt .pic'), cur = -1;
  function show(i) {
    var g = GAMES[i]; pick.style.setProperty('--bg', g.bg); pick.style.setProperty('--fg', g.fg); pick.style.setProperty('--ac', g.ac);
    pic.innerHTML = ''; var m;
    if (g.video) { m = document.createElement('video'); m.muted = true; m.loop = true; m.playsInline = true; m.poster = g.pic; m.src = g.video; if (!still) m.play().catch(function () {}); } else { m = new Image(); m.src = g.pic; m.className = 'pan'; }
    m.setAttribute('aria-label', g.alt); if (!g.video) m.alt = g.alt; pic.appendChild(m);
    $('.info .kind').textContent = g.kind; $('.info .line').textContent = g.line;
    var play = $('.info .play'), more = $('.info .more'); play.href = g.play; play.textContent = g.cta; more.href = g.more;
    tabs.forEach(function (b, k) { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; }); pick.classList.remove('swap'); void pick.offsetWidth; pick.classList.add('swap');
  }
  function choose(i, focus) {
    i = (i + GAMES.length) % GAMES.length; if (i === cur) return; var first = cur < 0; cur = i;
    if (first) show(i); else wipe(GAMES[i].bg, function () { show(cur); });
    if (focus) { tabs[i].focus({ preventScroll: true }); } if (innerWidth <= 900 && !first) tabs[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }
  tabs.forEach(function (b, i) { b.addEventListener('click', function () { choose(i); }); });
  function inPick() { var r = pick.getBoundingClientRect(); return r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.6; }
  addEventListener('keydown', function (e) { if (!inPick() || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); choose(cur + 1, true); } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); choose(cur - 1, true); } });
  var x0 = null; $('.screen').addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true }); $('.screen').addEventListener('touchend', function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 46) choose(cur + (d < 0 ? 1 : -1)); });
  choose(0);
  $('.start').addEventListener('click', function (e) { if (document.documentElement.classList.contains('arcade')) return; e.preventDefault(); pick.scrollIntoView(); });
  /* a gamepad works too: up, down, and the south button to play */
  var padWas = {}; function pads() { var g = navigator.getGamepads && Array.from(navigator.getGamepads()).find(Boolean); if (!g || !inPick()) return; var b = function (n) { return g.buttons[n] && g.buttons[n].pressed; }, now = { u: b(12) || g.axes[1] < -0.6, d: b(13) || g.axes[1] > 0.6, a: b(0) }; if (now.u && !padWas.u) choose(cur - 1, true); if (now.d && !padWas.d) choose(cur + 1, true); if (now.a && !padWas.a) $('.info .play').click(); padWas = now; }

  /* ---- the shelf ---- */
  var shelf = $('.shelf'), row = $('.row'), run = 0;
  function sizeShelf() { if (!row || !shelf) return; run = Math.max(0, row.scrollWidth - innerWidth); shelf.style.height = still ? 'auto' : (run + innerHeight) + 'px'; if (still) { row.parentNode.style.overflowX = 'auto'; } }
  sizeShelf(); addEventListener('resize', sizeShelf); addEventListener('load', sizeShelf);
  $$('.poster').forEach(function (c) {
    c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; c.style.setProperty('--ry', x * 13 + 'deg'); c.style.setProperty('--rx', -y * 9 + 'deg'); c.style.setProperty('--tx', -x * 5); c.style.setProperty('--ty', -y * 4); });
    c.addEventListener('pointerleave', function () { ['--ry', '--rx', '--tx', '--ty'].forEach(function (k) { c.style.removeProperty(k); }); });
    $('a', c).addEventListener('focus', function () { if (!still) scrollTo({ top: shelf.offsetTop + clamp(c.offsetLeft - innerWidth / 2 + c.offsetWidth / 2, 0, run) }); });
  });

  /* ---- films ---- */
  var d = $('dialog'), dv = $('video', d); $$('[data-film]').forEach(function (b) { b.addEventListener('click', function () { dv.src = b.dataset.film; d.showModal(); dv.play().catch(function () {}); }); });
  function shut() { dv.pause(); dv.removeAttribute('src'); dv.load(); } d.addEventListener('close', shut); $('.shut').addEventListener('click', function () { d.close(); }); d.addEventListener('click', function (e) { if (e.target === d) d.close(); });

  /* ---- one loop ---- */
  var last = performance.now(), bar = $('.bar'), ly = 0;
  addEventListener('scroll', function () { var y = scrollY; bar.classList.toggle('away', y > ly && y > innerHeight * 1.05); ly = y; }, { passive: true });
  function frame(T) {
    var dt = Math.min(0.05, (T - last) / 1000); last = T; sx += (mx - sx) * Math.min(1, dt * 5); sy += (my - sy) * Math.min(1, dt * 5);
    var r = pick.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { pick.style.setProperty('--mx', sx.toFixed(3)); pick.style.setProperty('--my', sy.toFixed(3)); pads(); }
    var s = shelf ? shelf.getBoundingClientRect() : {top: 1e9, bottom: -1}; if (s.top < innerHeight && s.bottom > 0) row.style.transform = 'translate3d(' + (-clamp(-s.top, 0, run)) + 'px,0,0)';
    requestAnimationFrame(frame);
  }
  if (!still) requestAnimationFrame(frame);
  /* the picture only plays while it can be seen */
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { var v = $('.crt video'); if (v && !still) { if (e.isIntersecting) v.play().catch(function () {}); else v.pause(); } }); }).observe(pick);
})();
