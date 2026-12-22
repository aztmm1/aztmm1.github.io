/* The front page of AZTMM Gaming Labs: a title screen with depth, a game-select screen and a shelf of posters that moves with the scroll. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---- sound: short square-wave blips, only after the player turns them on ---- */
  var ac = null, snd = $('.snd');
  function blip(f, t, to) { if (!ac) return; var o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = 'square'; o.frequency.setValueAtTime(f, n); if (to) o.frequency.linearRampToValueAtTime(to, n + t); g.gain.setValueAtTime(0.045, n); g.gain.exponentialRampToValueAtTime(0.0008, n + t); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + t); }
  snd.addEventListener('click', function () { if (ac) { ac.close(); ac = null; } else { ac = new (window.AudioContext || window.webkitAudioContext)(); blip(520, 0.08); setTimeout(function () { blip(780, 0.16); }, 80); } snd.textContent = ac ? 'Sound on' : 'Sound off'; snd.setAttribute('aria-pressed', !!ac); });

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

  /* ---- title screen: every layer has a depth; the pointer looks around, the scroll walks in ---- */
  var title = $('.title'), layers = $$('.set > [data-d]'), logo = $('.logo'), mx = 0, my = 0, sx = 0, sy = 0;
  addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  if (window.DeviceOrientationEvent && matchMedia('(pointer:coarse)').matches) addEventListener('deviceorientation', function (e) { if (e.gamma == null) return; mx = clamp(e.gamma / 28, -1, 1); my = clamp((e.beta - 45) / 40, -1, 1); });
  function drawTitle(T) {
    var p = clamp(scrollY / Math.max(1, title.offsetHeight - innerHeight), 0, 1), e = p * p;
    layers.forEach(function (l) {
      var d = +l.dataset.d, out = +(l.dataset.out || 0), bob = +(l.dataset.bob || 0);
      l.style.transform = 'translate3d(' + (-sx * d * 1.5 + out * e * 62).toFixed(3) + '%,' + (-sy * d * 0.7 + bob * Math.sin(T / 1100 + d)).toFixed(3) + '%,0) scale(' + (1 + e * d * 0.62).toFixed(4) + ')';
    });
    logo.style.transform = 'translateY(' + (-e * 46) + 'svh) scale(' + (1 + p * 0.12) + ')'; logo.style.opacity = clamp(1.5 - p * 2.1, 0, 1);
  }

  /* petals: square-cut, like everything here */
  var pc = $('.petals'), px = pc.getContext('2d'), P = [], TINT = ['#ff9ec7', '#ffc4dc', '#ff7ab4', '#ffffff'];
  function sizePetals() { var r = Math.min(devicePixelRatio || 1, 1.5); pc.width = innerWidth * r; pc.height = innerHeight * r; px.setTransform(r, 0, 0, r, 0, 0); }
  for (var i = 0; i < (innerWidth < 700 ? 34 : 80); i++) P.push({ x: Math.random(), y: Math.random(), z: 0.4 + Math.random() * 1.5, a: Math.random() * 6.3, v: 0.4 + Math.random(), c: TINT[i % 4] });
  sizePetals(); addEventListener('resize', sizePetals);
  function drawPetals(T, dt) {
    px.clearRect(0, 0, innerWidth, innerHeight);
    P.forEach(function (q) { q.y += dt * 0.045 * q.v * q.z; q.x += dt * (0.018 * q.z + Math.sin(T / 900 + q.a) * 0.012); if (q.y > 1.05) { q.y = -0.05; q.x = Math.random(); } if (q.x > 1.05) q.x = -0.05; var s = 7 * q.z, k = Math.cos(T / 420 * q.v + q.a); px.save(); px.translate(q.x * innerWidth - sx * 26 * q.z, q.y * innerHeight); px.rotate(q.a + T / 1600); px.scale(1, 0.25 + 0.75 * Math.abs(k)); px.fillStyle = q.c; px.fillRect(-s / 2, -s / 2, s, s * 0.72); px.restore(); });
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
    i = (i + GAMES.length) % GAMES.length; if (i === cur) return; var first = cur < 0; cur = i; blip(440 + i * 60, 0.07, 660 + i * 60);
    if (first) show(i); else wipe(GAMES[i].bg, function () { show(cur); });
    if (focus) { tabs[i].focus({ preventScroll: true }); } if (innerWidth <= 900 && !first) tabs[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }
  tabs.forEach(function (b, i) { b.addEventListener('click', function () { choose(i); }); });
  function inPick() { var r = pick.getBoundingClientRect(); return r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.6; }
  addEventListener('keydown', function (e) { if (!inPick() || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); choose(cur + 1, true); } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); choose(cur - 1, true); } });
  var x0 = null; $('.screen').addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true }); $('.screen').addEventListener('touchend', function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 46) choose(cur + (d < 0 ? 1 : -1)); });
  choose(0);
  $('.start').addEventListener('click', function (e) { e.preventDefault(); blip(660, 0.09); setTimeout(function () { blip(990, 0.22); }, 90); wipe('#ffc93c', function () { document.documentElement.style.scrollBehavior = 'auto'; pick.scrollIntoView(); document.documentElement.style.scrollBehavior = ''; tabs[cur].focus({ preventScroll: true }); }); });
  /* a gamepad works too: up, down, and the south button to play */
  var padWas = {}; function pads() { var g = navigator.getGamepads && Array.from(navigator.getGamepads()).find(Boolean); if (!g || !inPick()) return; var b = function (n) { return g.buttons[n] && g.buttons[n].pressed; }, now = { u: b(12) || g.axes[1] < -0.6, d: b(13) || g.axes[1] > 0.6, a: b(0) }; if (now.u && !padWas.u) choose(cur - 1, true); if (now.d && !padWas.d) choose(cur + 1, true); if (now.a && !padWas.a) $('.info .play').click(); padWas = now; }

  /* ---- the shelf ---- */
  var shelf = $('.shelf'), row = $('.row'), run = 0;
  function sizeShelf() { run = Math.max(0, row.scrollWidth - innerWidth); shelf.style.height = still ? 'auto' : (run + innerHeight) + 'px'; if (still) { row.parentNode.style.overflowX = 'auto'; } }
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
    if (scrollY < title.offsetHeight) { drawTitle(T); drawPetals(T, dt); }
    var r = pick.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { pick.style.setProperty('--mx', sx.toFixed(3)); pick.style.setProperty('--my', sy.toFixed(3)); pads(); }
    var s = shelf.getBoundingClientRect(); if (s.top < innerHeight && s.bottom > 0) row.style.transform = 'translate3d(' + (-clamp(-s.top, 0, run)) + 'px,0,0)';
    requestAnimationFrame(frame);
  }
  if (still) { drawTitle(0); drawPetals(0, 0); } else requestAnimationFrame(frame);
  /* the picture only plays while it can be seen */
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { var v = $('.crt video'); if (v && !still) { if (e.isIntersecting) v.play().catch(function () {}); else v.pause(); } }); }).observe(pick);
})();
