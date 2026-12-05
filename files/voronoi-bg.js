/*!
 * voronoi-bg.js
 * Site-wide, dependency-free drifting Voronoi background (hairline cell borders).
 * No d3, no libraries, no build step. Works in plain HTML, React, Next, Vue.
 *
 * - Seeds drift very slowly; only the cell borders are drawn (no fills, no gradients).
 * - The cursor is one extra seed, so cells reshape around it. The cursor's own cell
 *   is outlined in var(--accent).
 * - Colours come from your CSS variables: --text (lines) and --accent (cursor cell).
 * - Scroll gives a gentle parallax. Pauses when the tab is hidden.
 * - prefers-reduced-motion: draws one static frame, no animation, no pointer effect.
 */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- CONFIG */
  var CFG = {
    count: 45,            // seeds on desktop
    countMobile: 24,      // seeds under 768px
    margin: 140,          // seeds live this far outside the screen so cells never pop
    lineAlpha: 0.08,      // 0.06-0.10 on dark bgs, up to 0.12 on mid-tone bgs
    tintAlpha: 0.30,      // cursor cell outline strength (accent colour)
    dotAlpha: 0.12,       // tiny dot at each seed (set 0 to hide)
    lineWidth: 1,
    pointerLerp: 0.10,    // how softly the cursor seed trails the mouse
    parallax: 0.10,       // scroll parallax factor
    fps: 30,
    driftAmp: [50, 110],  // px, drift radius per seed
    driftSpeed: [0.05, 0.12], // rad/s, so one loop takes ~50-120s
    touchFadeMs: 2000,
    textVar: '--text',
    accentVar: '--accent'
  };

  /* ----------------------------------------------------------------- STATE */
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var canvas, ctx, dpr = 1, W = 0, H = 0;
  var n = 0;                         // number of drifting seeds (cursor seed is index n)
  var bx, by, ax, ay, sx, sy, ph1, ph2; // seed params
  var xs, ys;                        // current positions (n + 1)
  var px = 0, py = 0, tx = 0, ty = 0; // smoothed + target cursor
  var pa = 0, paTarget = 0;          // cursor tint alpha (smoothed + target)
  var touchTimer = null;
  var rafId = 0, last = 0, frameCount = 0;
  var running = false;
  var colText = '#ffffff', colAccent = '#ffffff';

  // Scratch buffers (reused every frame, no allocation in the loop)
  var bufA = new Float64Array(256);
  var bufB = new Float64Array(256);

  /* ---------------------------------------------------------------- HELPERS */
  function rand(a, b) { return a + Math.random() * (b - a); }

  function readColors() {
    var cs = getComputedStyle(root);
    colText = (cs.getPropertyValue(CFG.textVar) || '').trim() || '#ffffff';
    colAccent = (cs.getPropertyValue(CFG.accentVar) || '').trim() || colText;
  }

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

  // Jittered grid over the expanded box: evenly spread, never clumped.
  function buildSeeds() {
    var m = CFG.margin;
    var total = W < 768 ? CFG.countMobile : CFG.count;
    var bw = W + 2 * m, bh = H + 2 * m;
    var cell = Math.sqrt((bw * bh) / total);
    var cols = Math.max(1, Math.round(bw / cell));
    var rows = Math.max(1, Math.round(bh / cell));
    var cw = bw / cols, ch = bh / rows;

    n = cols * rows;
    bx = new Float32Array(n); by = new Float32Array(n);
    ax = new Float32Array(n); ay = new Float32Array(n);
    sx = new Float32Array(n); sy = new Float32Array(n);
    ph1 = new Float32Array(n); ph2 = new Float32Array(n);
    xs = new Float32Array(n + 1); ys = new Float32Array(n + 1);

    var k = 0;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        bx[k] = -m + (c + rand(0.2, 0.8)) * cw;
        by[k] = -m + (r + rand(0.2, 0.8)) * ch;
        ax[k] = rand(CFG.driftAmp[0], CFG.driftAmp[1]);
        ay[k] = rand(CFG.driftAmp[0], CFG.driftAmp[1]);
        sx[k] = rand(CFG.driftSpeed[0], CFG.driftSpeed[1]);
        sy[k] = rand(CFG.driftSpeed[0], CFG.driftSpeed[1]);
        ph1[k] = rand(0, Math.PI * 2);
        ph2[k] = rand(0, Math.PI * 2);
        k++;
      }
    }
    // cursor seed starts mid-screen and stays parked there until the mouse moves
    px = tx = W * 0.5; py = ty = H * 0.45;
  }

  function updateSeeds(t) {
    var m = CFG.margin;
    var BH = H + 2 * m;
    var off = (window.pageYOffset || root.scrollTop || 0) * CFG.parallax;
    for (var i = 0; i < n; i++) {
      var x = bx[i] + ax[i] * Math.sin(t * sx[i] + ph1[i]);
      var y = by[i] + ay[i] * Math.sin(t * sy[i] + ph2[i]) + m;
      // parallax: shift with scroll, wrap inside the expanded box (wrap happens off-screen)
      y = (((y + off) % BH) + BH) % BH - m;
      xs[i] = x;
      ys[i] = y;
    }
    xs[n] = px;
    ys[n] = py;
  }

  /* ---- Voronoi cell by half-plane clipping (Sutherland-Hodgman) ---------- */
  // Returns vertex count; the cell polygon is left in `src` (flat x,y pairs).
  function buildCell(i, boxL, boxT, boxR, boxB, count) {
    var src = bufA, dst = bufB, tmp;
    var len = 4;
    src[0] = boxL; src[1] = boxT;
    src[2] = boxR; src[3] = boxT;
    src[4] = boxR; src[5] = boxB;
    src[6] = boxL; src[7] = boxB;

    var xi = xs[i], yi = ys[i];
    var maxR2 = 1e12;

    for (var j = 0; j < count; j++) {
      if (j === i) continue;
      var dx = xs[j] - xi, dy = ys[j] - yi;
      var d2 = dx * dx + dy * dy;
      if (d2 > 4 * maxR2) continue; // this neighbour cannot touch the cell

      // keep points closer to seed i than to seed j: a*x + b*y <= c
      var a = 2 * dx, b = 2 * dy;
      var c = (xs[j] * xs[j] + ys[j] * ys[j]) - (xi * xi + yi * yi);

      var out = 0;
      var prevX = src[(len - 1) * 2], prevY = src[(len - 1) * 2 + 1];
      var prevF = a * prevX + b * prevY - c;
      for (var k = 0; k < len; k++) {
        var curX = src[k * 2], curY = src[k * 2 + 1];
        var curF = a * curX + b * curY - c;
        if ((curF <= 0) !== (prevF <= 0)) {
          var t = prevF / (prevF - curF);
          dst[out * 2] = prevX + (curX - prevX) * t;
          dst[out * 2 + 1] = prevY + (curY - prevY) * t;
          out++;
        }
        if (curF <= 0) {
          dst[out * 2] = curX;
          dst[out * 2 + 1] = curY;
          out++;
        }
        prevX = curX; prevY = curY; prevF = curF;
      }
      tmp = src; src = dst; dst = tmp;
      len = out;
      if (len < 3) return 0;

      // tighten the neighbour-skip radius
      var r2 = 0;
      for (var q = 0; q < len; q++) {
        var ex = src[q * 2] - xi, ey = src[q * 2 + 1] - yi;
        var e2 = ex * ex + ey * ey;
        if (e2 > r2) r2 = e2;
      }
      maxR2 = r2;
    }
    // make sure the final polygon is in bufA for the caller
    if (src !== bufA) { for (var z = 0; z < len * 2; z++) bufA[z] = src[z]; }
    return len;
  }

  /* ------------------------------------------------------------------ DRAW */
  function draw(t) {
    var m = CFG.margin;
    updateSeeds(t);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = CFG.lineWidth;

    var total = n + 1;
    var boxL = -m, boxT = -m, boxR = W + m, boxB = H + m;

    // 1) all cell borders in one path (one stroke = no doubled shared edges)
    ctx.strokeStyle = colText;
    ctx.globalAlpha = CFG.lineAlpha;
    ctx.beginPath();
    var cursorPoly = null, cursorLen = 0;

    for (var i = 0; i < total; i++) {
      var len = buildCell(i, boxL, boxT, boxR, boxB, total);
      if (len < 3) continue;
      if (i === n) {
        cursorLen = len;
        cursorPoly = new Float64Array(len * 2); // one small alloc per frame, only for the cursor cell
        for (var z = 0; z < len * 2; z++) cursorPoly[z] = bufA[z];
      }
      ctx.moveTo(bufA[0], bufA[1]);
      for (var k = 1; k < len; k++) ctx.lineTo(bufA[k * 2], bufA[k * 2 + 1]);
      ctx.closePath();
    }
    ctx.stroke();

    // 2) cursor cell outline in accent
    if (cursorPoly && pa > 0.01 && CFG.tintAlpha > 0) {
      ctx.strokeStyle = colAccent;
      ctx.globalAlpha = CFG.tintAlpha * pa;
      ctx.beginPath();
      ctx.moveTo(cursorPoly[0], cursorPoly[1]);
      for (var q = 1; q < cursorLen; q++) ctx.lineTo(cursorPoly[q * 2], cursorPoly[q * 2 + 1]);
      ctx.closePath();
      ctx.stroke();
    }

    // 3) tiny seed dots
    if (CFG.dotAlpha > 0) {
      ctx.fillStyle = colText;
      ctx.globalAlpha = CFG.dotAlpha;
      ctx.beginPath();
      for (var s = 0; s < n; s++) {
        if (xs[s] < -4 || xs[s] > W + 4 || ys[s] < -4 || ys[s] > H + 4) continue;
        ctx.moveTo(xs[s] + 1.5, ys[s]);
        ctx.arc(xs[s], ys[s], 1.5, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (now - last < 1000 / CFG.fps) return;
    last = now;
    frameCount++;
    if (frameCount % 90 === 1) readColors(); // pick up theme changes

    px += (tx - px) * CFG.pointerLerp;
    py += (ty - py) * CFG.pointerLerp;
    pa += (paTarget - pa) * 0.12;

    draw(now / 1000);
  }

  function start() {
    if (running || reduceMotion) return;
    running = true;
    last = 0;
    rafId = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  /* ---------------------------------------------------------------- EVENTS */
  function onPointerMove(e) {
    tx = e.clientX;
    ty = e.clientY;
    paTarget = 1;
    if (touchTimer) { clearTimeout(touchTimer); touchTimer = null; }
  }
  function onPointerUp(e) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      touchTimer = setTimeout(function () { paTarget = 0; }, CFG.touchFadeMs);
    }
  }
  function onLeave() { paTarget = 0; }

  var resizeTimer = null;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var oldW = W, oldH = H;
      setupCanvas();
      // Mobile browsers fire resize when the URL bar hides; don't rebuild for small height changes.
      if (W !== oldW || Math.abs(H - oldH) > 150) buildSeeds();
      if (reduceMotion) draw(0);
    }, 150);
  }

  function onVisibility() {
    if (document.hidden) stop(); else start();
  }

  /* ------------------------------------------------------------------ INIT */
  function init() {
    if (document.getElementById('sa-voronoi')) return;

    canvas = document.createElement('canvas');
    canvas.id = 'sa-voronoi';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:block;';
    document.body.insertBefore(canvas, document.body.firstChild);

    ctx = canvas.getContext('2d');
    if (!ctx) return;

    readColors();
    setupCanvas();
    buildSeeds();

    if (reduceMotion) {
      draw(0);
    } else {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      window.addEventListener('pointercancel', onPointerUp, { passive: true });
      document.documentElement.addEventListener('mouseleave', onLeave);
      document.addEventListener('visibilitychange', onVisibility);
      start();
    }
    window.addEventListener('resize', onResize);
  }

  function destroy() {
    stop();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    document.documentElement.removeEventListener('mouseleave', onLeave);
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = null;
  }

  window.SankalpVoronoi = { init: init, destroy: destroy, refreshColors: readColors, config: CFG };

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
 * 1) Load once, site-wide (end of <body> or defer in <head>):
 *      <script src="/voronoi-bg.js" defer></script>
 *    It creates its own fixed <canvas id="sa-voronoi"> behind everything. No markup needed.
 *
 * 2) Your CSS must define --text and --accent (the palette variables). Example:
 *      :root { --text:#ECE8DF; --accent:#D4622B; }
 *
 * 3) IMPORTANT: if the background is invisible, it is almost always because an
 *    element on top has an opaque background. Put the page colour on <html> or
 *    <body> only, and make wrappers (main, sections, #root, .hero) transparent.
 *    Also remove or mute the old hero grid; a rectangular grid and Voronoi cells fight.
 *
 * 4) React / Next: load it once in the root layout (e.g. next/script with
 *    strategy="afterInteractive"). It does not need to re-run on route changes.
 *
 * 5) Tuning at runtime (optional), e.g. in the console:
 *      SankalpVoronoi.config.lineAlpha = 0.12;
 *    Edit the CFG block at the top for permanent changes.
 *      lineAlpha   0.06-0.10 on near-dark backgrounds, 0.10-0.14 on the lighter
 *                  coloured backgrounds (Iron Oxide, Ink Cobalt, Oxford Wine...)
 *      count       fewer seeds = bigger, calmer cells
 *
 * 6) Debug checklist if nothing shows
 *      - DevTools > Elements: is <canvas id="sa-voronoi"> present and sized to the viewport?
 *      - Does any parent have a solid background-color or a z-index above -1 context?
 *      - Console error? Make sure the file is loaded as a normal script, not a module import.
 *      - Temporarily set lineAlpha to 0.5 to confirm it is drawing.
 * ========================================================================== */
