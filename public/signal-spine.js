/*!
 * signal-spine.js
 * Dependency-free. Two layers that work together:
 *
 *  1. AMBIENT: a few very faint, slowly shifting wave lines behind the page.
 *     The cursor gently pulls nearby lines toward it. As you scroll, the waves
 *     grow slightly in amplitude, so the page "evolves" toward the footer.
 *
 *  2. SPINE: one thin vertical line at the screen edge that draws itself in
 *     var(--accent) as you scroll. Each section gets a small node on it with
 *     a short branch tick. A playhead shows progress as hours of the event
 *     ("07/24"), reaching 24/24 at the very bottom. The active node shows its
 *     label. Nodes are clickable and scroll to their section.
 *     This REPLACES any existing side dots / section indicator.
 *
 * Colours come from your CSS variables: --text, --accent (and optionally --muted).
 * Respects prefers-reduced-motion. No libraries, no build step.
 *
 * Exposes: window.SankalpSpine = { init, destroy, refresh, progress, config }
 * and sets the CSS variable --sa-progress (0..1) on <html>, plus fires a
 * "sankalp:progress" CustomEvent, so other scroll code can stay in sync.
 */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- CONFIG */
  var CFG = {
    // ambient waves
    lines: 6,
    linesMobile: 4,
    lineAlpha: 0.07,        // 0.06-0.10 on dark bgs, 0.10-0.14 on lighter coloured bgs
    accentLineIndex: 2,     // one line drawn in accent (set -1 to disable)
    accentLineAlpha: 0.12,
    pointerLerp: 0.08,
    pointerRadius: 190,     // px of cursor influence
    pointerPull: 0.22,      // 0..0.4, how far lines lean toward the cursor
    growth: 0.8,            // extra amplitude at the bottom of the page (0 = none)
    fps: 30,
    maxDrawMs: 3,           // performance guard: if the average draw exceeds this, the waves simplify themselves
    // spine
    side: 'right',          // 'right' | 'left'
    inset: 24,              // px from the screen edge
    padTop: 96,             // px of empty space above the spine
    padBottom: 72,          // px of empty space below the spine
    totalHours: 24,
    sectionSelector: '[data-spine]',      // preferred: mark sections with data-spine="Title"
    fallbackSelector: 'section[id]',      // used only if nothing is marked
    activeOffset: 0.35,     // a section is "active" when its top passes 35% of the viewport
    // CSS variable names
    textVar: '--text',
    accentVar: '--accent'
  };

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------------- STATE */
  var canvas, ctx, dpr = 1, W = 0, H = 0;
  var waves = [];
  var px = 0, py = 0, tx = 0, ty = 0, pa = 0, paTarget = 0;
  var progress = 0, shownProgress = 0;
  var rafId = 0, last = 0, frameCount = 0, running = false;
  var perfAccum = 0, perfFrames = 0, perfLevel = 0;
  var colText = '#ffffff', colAccent = '#ffffff';

  var spineEl, fillEl, headEl, readEl;
  var nodes = [];           // { el, section, p, top, label }
  var maxScroll = 1;
  var scrollTicking = false;
  var touchTimer = null;

  /* ---------------------------------------------------------------- HELPERS */
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function readColors() {
    var cs = getComputedStyle(root);
    colText = (cs.getPropertyValue(CFG.textVar) || '').trim() || '#ffffff';
    colAccent = (cs.getPropertyValue(CFG.accentVar) || '').trim() || colText;
  }

  /* ======================================================================
   * 1) AMBIENT WAVES
   * ==================================================================== */
  function setupCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function buildWaves() {
    var count = W < 768 ? CFG.linesMobile : CFG.lines;
    waves = [];
    for (var i = 0; i < count; i++) {
      var k = count === 1 ? 0.5 : i / (count - 1);
      waves.push({
        base: 0.16 + 0.68 * k,                 // vertical position as a fraction of height
        a1: rand(26, 46), a2: rand(9, 18),
        f1: (Math.PI * 2) / rand(700, 1100),
        f2: (Math.PI * 2) / rand(260, 380),
        s1: rand(0.10, 0.18), s2: rand(0.14, 0.24),
        p1: rand(0, 6.283), p2: rand(0, 6.283)
      });
    }
    px = tx = W * 0.6;
    py = ty = H * 0.5;
  }

  function drawWaves(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    var amp = 1 + CFG.growth * shownProgress;
    var scrollPhase = (window.pageYOffset || root.scrollTop || 0) * 0.0018;
    var sigma2 = 2 * CFG.pointerRadius * CFG.pointerRadius;
    var step = W < 768 ? 12 : 8;

    for (var i = 0; i < waves.length; i++) {
      var w = waves[i];
      var isAccent = i === CFG.accentLineIndex;
      ctx.strokeStyle = isAccent ? colAccent : colText;
      ctx.globalAlpha = isAccent ? CFG.accentLineAlpha : CFG.lineAlpha;
      ctx.beginPath();
      var baseY = w.base * H;
      for (var x = -12; x <= W + 12; x += step) {
        var y = baseY +
          w.a1 * amp * Math.sin(x * w.f1 + t * w.s1 + w.p1 + scrollPhase) +
          w.a2 * amp * Math.sin(x * w.f2 - t * w.s2 + w.p2 - scrollPhase * 0.6);
        if (pa > 0.01) {
          var dx = x - px, dy = py - y;
          var weight = Math.exp(-(dx * dx + dy * dy) / sigma2);
          y += dy * CFG.pointerPull * weight * pa;
        }
        if (x === -12) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (now - last < 1000 / CFG.fps) return;
    last = now;
    frameCount++;
    if (frameCount % 90 === 1) readColors();

    px += (tx - px) * CFG.pointerLerp;
    py += (ty - py) * CFG.pointerLerp;
    pa += (paTarget - pa) * 0.1;
    shownProgress += (progress - shownProgress) * 0.12;

    var t0 = performance.now();
    drawWaves(now / 1000);

    // Performance guard: measure the draw cost over 60 frames; if too slow, simplify (never visibly jarring).
    perfAccum += performance.now() - t0;
    if (++perfFrames >= 60) {
      var avg = perfAccum / perfFrames;
      perfAccum = 0; perfFrames = 0;
      if (avg > CFG.maxDrawMs && perfLevel < 2) {
        perfLevel++;
        if (perfLevel === 1 && waves.length > 3) waves.length = 3;   // fewer lines
        if (perfLevel === 2) CFG.fps = 20;                            // lower frame rate
      }
    }
  }

  function start() {
    if (running || reduceMotion) return;
    running = true; last = 0;
    rafId = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(rafId); }

  /* ======================================================================
   * 2) SPINE
   * ==================================================================== */
  var STYLE_ID = 'sa-spine-styles';
  var css = `
.sa-spine{
  position:fixed; top:0; bottom:0; width:0; z-index:50;
  pointer-events:none;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  --sa-p: 0;
}
.sa-spine[data-side="right"]{ right: var(--sa-inset, 24px); }
.sa-spine[data-side="left"]{ left: var(--sa-inset, 24px); }

.sa-spine__track{
  position:absolute; left:0; width:1px;
  top: var(--sa-pt, 96px); bottom: var(--sa-pb, 72px);
}
.sa-spine__base{
  position:absolute; inset:0; background: var(--text, #fff); opacity:.16;
}
.sa-spine__fill{
  position:absolute; left:0; top:0; width:1px; height:100%;
  background: var(--accent, currentColor);
  transform-origin: top center;
  transform: scaleY(var(--sa-p));
  transition: transform .25s ease-out;
}

/* playhead */
.sa-spine__head{
  position:absolute; left:0; top: calc(var(--sa-p) * 100%);
  width:0; height:0;
  transition: top .25s ease-out;
}
.sa-spine__head::before{
  content:""; position:absolute; left:-4px; top:-4px; width:9px; height:9px; border-radius:50%;
  background: var(--accent, currentColor);
}
.sa-spine__read{
  position:absolute; top:-7px; white-space:nowrap;
  font-size:10px; letter-spacing:.12em; line-height:14px;
  color: var(--muted, var(--text, #fff));
  transition: color .3s ease;
}
.sa-spine[data-side="right"] .sa-spine__read{ right:14px; text-align:right; }
.sa-spine[data-side="left"]  .sa-spine__read{ left:14px; }
.sa-spine.is-done .sa-spine__read{ color: var(--accent, currentColor); }

/* nodes */
.sa-node{
  position:absolute; left:0; width:0; height:0; pointer-events:auto;
  background:none; border:0; padding:0; cursor:pointer;
}
.sa-node::after{ /* generous hit area */
  content:""; position:absolute; left:-14px; top:-12px; width:28px; height:24px;
}
.sa-node__dot{
  position:absolute; left:-3px; top:-3px; width:7px; height:7px; border-radius:50%;
  background: var(--bg, #000);
  border:1px solid var(--text, #fff);
  opacity:.45;
  transition: opacity .3s ease, background .3s ease, border-color .3s ease, transform .3s ease;
}
.sa-node__tick{
  position:absolute; top:0; height:1px; width:18px; background: var(--text, #fff);
  opacity:.25; transform:scaleX(.56); transition: transform .35s ease, opacity .3s ease, background .3s ease;
}
.sa-spine[data-side="right"] .sa-node__tick{ right:4px; transform-origin:right center; }
.sa-spine[data-side="left"]  .sa-node__tick{ left:4px;  transform-origin:left center; }

.sa-node__label{
  position:absolute; top:0;
  font-size:10px; letter-spacing:.14em; text-transform:uppercase; white-space:nowrap;
  color: var(--muted, var(--text, #fff));
  writing-mode: vertical-rl;
  opacity:0; transition: opacity .35s ease, color .3s ease;
}
.sa-spine[data-side="right"] .sa-node__label{ right:22px; transform: translateY(-50%) rotate(180deg); }
.sa-spine[data-side="left"]  .sa-node__label{ left:22px;  transform: translateY(-50%); }

.sa-node.is-passed .sa-node__dot{ opacity:1; border-color: var(--accent, currentColor); }
.sa-node.is-passed .sa-node__tick{ background: var(--accent, currentColor); opacity:.6; }
.sa-node.is-active .sa-node__dot{ opacity:1; background: var(--accent, currentColor); border-color: var(--accent, currentColor); transform:scale(1.25); }
.sa-node.is-active .sa-node__tick{ transform:scaleX(1); background: var(--accent, currentColor); opacity:.9; }
.sa-node.is-active .sa-node__label{ opacity:1; color: var(--text, #fff); }
.sa-node:hover .sa-node__label, .sa-node:focus-visible .sa-node__label{ opacity:1; }
.sa-node:focus-visible .sa-node__dot{ outline:1px solid var(--accent, currentColor); outline-offset:3px; }

@media (max-width: 767px){
  .sa-spine{ --sa-inset: 10px; }
  .sa-spine__read, .sa-node__label{ display:none; }
}
@media (prefers-reduced-motion: reduce){
  .sa-spine__fill, .sa-spine__head, .sa-node__dot, .sa-node__tick, .sa-node__label, .sa-spine__read{ transition:none !important; }
}
`;

  function injectCSS() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = css;
    document.head.appendChild(s);
  }

  function buildSpine() {
    spineEl = document.createElement('div');
    spineEl.className = 'sa-spine';
    spineEl.setAttribute('data-side', CFG.side === 'left' ? 'left' : 'right');
    spineEl.style.setProperty('--sa-inset', CFG.inset + 'px');
    spineEl.style.setProperty('--sa-pt', CFG.padTop + 'px');
    spineEl.style.setProperty('--sa-pb', CFG.padBottom + 'px');

    var track = document.createElement('div');
    track.className = 'sa-spine__track';

    var base = document.createElement('div'); base.className = 'sa-spine__base';
    fillEl = document.createElement('div'); fillEl.className = 'sa-spine__fill';
    headEl = document.createElement('div'); headEl.className = 'sa-spine__head';
    readEl = document.createElement('span'); readEl.className = 'sa-spine__read';
    readEl.textContent = '00/' + pad2(CFG.totalHours);
    headEl.appendChild(readEl);

    track.appendChild(base);
    track.appendChild(fillEl);
    track.appendChild(headEl);
    spineEl.appendChild(track);
    document.body.appendChild(spineEl);
  }

  function labelFor(section, i) {
    var t = section.getAttribute('data-spine');
    if (!t || !t.trim()) t = section.getAttribute('aria-label') || section.id || ('Section ' + (i + 1));
    return t.trim();
  }

  function buildNodes() {
    // clear old nodes
    nodes.forEach(function (n) { if (n.el.parentNode) n.el.parentNode.removeChild(n.el); });
    nodes = [];

    var sections = Array.prototype.slice.call(document.querySelectorAll(CFG.sectionSelector));
    if (!sections.length) sections = Array.prototype.slice.call(document.querySelectorAll(CFG.fallbackSelector));
    if (!sections.length) return;

    var track = spineEl.querySelector('.sa-spine__track');
    sections.forEach(function (sec, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sa-node';
      var label = labelFor(sec, i);
      btn.setAttribute('aria-label', 'Go to ' + label);

      var tick = document.createElement('span'); tick.className = 'sa-node__tick';
      var dot = document.createElement('span'); dot.className = 'sa-node__dot';
      var lab = document.createElement('span'); lab.className = 'sa-node__label';
      btn.appendChild(tick); btn.appendChild(dot); btn.appendChild(lab);
      track.appendChild(btn);

      btn.addEventListener('click', function () {
        var top = sec.getBoundingClientRect().top + (window.pageYOffset || root.scrollTop);
        window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      });

      nodes.push({ el: btn, section: sec, label: label, labEl: lab, p: 0, top: 0 });
    });
    measure();
  }

  // Compute where each node sits along the track (as a fraction of scrollable height).
  function measure() {
    var vh = window.innerHeight;
    maxScroll = Math.max(root.scrollHeight - vh, 1);
    var scrollY = window.pageYOffset || root.scrollTop || 0;

    var prev = -1;
    nodes.forEach(function (n) {
      n.top = n.section.getBoundingClientRect().top + scrollY;
      n.p = clamp(n.top / maxScroll, 0, 1);
    });
    // keep nodes from stacking: minimum gap, then rescale if we overflow past 1
    var gap = 0.05;
    for (var i = 0; i < nodes.length; i++) {
      if (i > 0) nodes[i].p = Math.max(nodes[i].p, nodes[i - 1].p + gap);
    }
    var lastP = nodes.length ? nodes[nodes.length - 1].p : 1;
    if (lastP > 1) nodes.forEach(function (n) { n.p = n.p / lastP; });

    nodes.forEach(function (n) {
      n.el.style.top = (n.p * 100) + '%';
      var hour = Math.round(n.p * CFG.totalHours);
      n.labEl.textContent = pad2(hour) + 'H · ' + n.label;
    });
    updateScroll();
  }

  function updateScroll() {
    scrollTicking = false;
    var vh = window.innerHeight;
    var y = window.pageYOffset || root.scrollTop || 0;
    progress = clamp(y / maxScroll, 0, 1);

    spineEl.style.setProperty('--sa-p', progress.toFixed(4));
    root.style.setProperty('--sa-progress', progress.toFixed(4));
    readEl.textContent = pad2(Math.round(progress * CFG.totalHours)) + '/' + pad2(CFG.totalHours);
    spineEl.classList.toggle('is-done', progress > 0.995);

    var activeIdx = -1;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].top <= y + vh * CFG.activeOffset) activeIdx = i;
    }
    for (var j = 0; j < nodes.length; j++) {
      var el = nodes[j].el;
      el.classList.toggle('is-active', j === activeIdx);
      el.classList.toggle('is-passed', j < activeIdx);
    }

    try {
      window.dispatchEvent(new CustomEvent('sankalp:progress', { detail: { progress: progress } }));
    } catch (e) { /* old browsers */ }

    if (reduceMotion) { shownProgress = progress; drawWaves(0); }
  }

  function onScroll() {
    if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(updateScroll); }
  }

  /* ---------------------------------------------------------------- EVENTS */
  function onPointerMove(e) {
    tx = e.clientX; ty = e.clientY; paTarget = 1;
    if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; }
  }
  function onPointerUp(e) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      touchTimer = setTimeout(function () { paTarget = 0; }, 2000);
    }
  }
  function onLeave() { paTarget = 0; }
  function onVisibility() { if (document.hidden) stop(); else start(); }

  var resizeTimer = null;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var oldW = W;
      setupCanvas();
      if (W !== oldW) buildWaves();
      measure();
      if (reduceMotion) drawWaves(0);
    }, 150);
  }

  var ro = null, roTimer = null;
  function watchHeight() {
    if (!('ResizeObserver' in window)) return;
    var lastH = root.scrollHeight;
    ro = new ResizeObserver(function () {
      clearTimeout(roTimer);
      roTimer = setTimeout(function () {
        if (Math.abs(root.scrollHeight - lastH) > 4) { lastH = root.scrollHeight; measure(); }
      }, 200);
    });
    ro.observe(document.body);
  }

  /* ------------------------------------------------------------------ INIT */
  function init() {
    if (document.getElementById('sa-waves')) return;

    injectCSS();
    readColors();

    canvas = document.createElement('canvas');
    canvas.id = 'sa-waves';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block;';
    document.body.insertBefore(canvas, document.body.firstChild);
    ctx = canvas.getContext('2d');

    if (ctx) { setupCanvas(); buildWaves(); }

    buildSpine();
    buildNodes();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('load', function () { measure(); });
    watchHeight();

    if (ctx) {
      if (reduceMotion) {
        drawWaves(0);
      } else {
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('pointerup', onPointerUp, { passive: true });
        window.addEventListener('pointercancel', onPointerUp, { passive: true });
        document.documentElement.addEventListener('mouseleave', onLeave);
        document.addEventListener('visibilitychange', onVisibility);
        start();
      }
    }
    updateScroll();
  }

  function refresh() {
    readColors();
    buildNodes();
  }

  function destroy() {
    stop();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    document.removeEventListener('visibilitychange', onVisibility);
    document.documentElement.removeEventListener('mouseleave', onLeave);
    if (ro) ro.disconnect();
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    if (spineEl && spineEl.parentNode) spineEl.parentNode.removeChild(spineEl);
    var s = document.getElementById(STYLE_ID);
    if (s) s.parentNode.removeChild(s);
    canvas = spineEl = null;
  }

  window.SankalpSpine = {
    init: init, destroy: destroy, refresh: refresh, config: CFG,
    get progress() { return progress; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ============================================================================
 * USAGE
 * ============================================================================
 *
 * 1) Load once, site-wide (defer, or end of <body>). In React/Next load it once in
 *    the root layout (e.g. next/script strategy="afterInteractive").
 *      <script src="/signal-spine.js" defer></script>
 *
 * 2) Mark your sections. The attribute value becomes the spine label:
 *      <section id="hero"      data-spine="Start">...</section>
 *      <section id="about"     data-spine="About">...</section>
 *      <section id="details"   data-spine="Details">...</section>
 *      <section id="countdown" data-spine="Countdown">...</section>
 *      <section id="faq"       data-spine="FAQ">...</section>
 *      <section id="register"  data-spine="Register">...</section>
 *    (If nothing is marked, it falls back to every <section id="...">.)
 *    In React/Next, call window.SankalpSpine.refresh() after the sections mount.
 *
 * 3) CSS variables it reads (define these in :root):
 *      --text    line / label colour
 *      --accent  fill line, playhead, active node, one wave line
 *      --muted   (optional) readout and label colour
 *      --bg      (optional) hollow-node fill; set to the page background colour
 *      --font-mono (optional) point this at the site's mono font
 *
 * 4) Page backgrounds: put the page colour on <html>/<body> only and keep wrappers
 *    transparent, or the canvas (z-index -1) is hidden behind them.
 *
 * 5) Tuning: edit CFG at the top, or live in the console:
 *      SankalpSpine.config.lineAlpha = 0.12;   // (waves redraw next frame)
 *    Set CFG.side = 'left' to move the spine; padTop/padBottom set its length.
 *
 * 6) Staying in sync with scroll-animations.js (optional)
 *      CSS:  var(--sa-progress)  is 0..1 on <html>
 *      JS:   window.addEventListener('sankalp:progress', e => e.detail.progress)
 *
 * 7) Debug checklist
 *      - Elements panel: <canvas id="sa-waves"> and <div class="sa-spine"> present?
 *      - Nodes missing? Sections need data-spine or an id, and must exist before init
 *        (call SankalpSpine.refresh()).
 *      - Waves invisible? An ancestor has an opaque background, or lineAlpha too low.
 *        Temporarily set SankalpSpine.config.lineAlpha = 0.5 to verify.
 *      - Spine overlapping content? Increase CFG.inset or move to side:'left'.
 * ========================================================================== */
