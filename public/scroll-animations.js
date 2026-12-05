/*!
 * scroll-animations.js
 * Dependency-free scroll animations for the SANKALP 2.0 site.
 * Works with plain HTML, React, Next, Vue... (see USAGE at the bottom).
 *
 * Features
 *  1. Reveal on scroll        data-reveal="up|down|left|right|fade|clip|line"
 *  2. Word-mask headline      data-split="words"
 *  3. Stagger children        data-stagger="90"   (ms between children)
 *  4. Parallax                data-parallax="0.12"
 *  5. Count-up numbers        data-count="30000" data-prefix="₹" data-suffix="*"
 *  6. Scroll progress line    automatic, 2px, uses var(--accent)
 *
 * Colours come from your CSS variables (--accent). Nothing is hardcoded to a palette.
 * Respects prefers-reduced-motion (everything simply appears, no movement).
 */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* ------------------------------------------------------------------ CSS */
  var css = `
:root{
  --sa-ease: cubic-bezier(.22,1,.36,1);
  --sa-dur: .9s;
  --sa-dist: 28px;
}

/* Only hide things once JS has confirmed it is running (no-JS users see content) */
.sa [data-reveal]{
  opacity:0;
  transition:
    opacity var(--sa-dur) var(--sa-ease),
    transform var(--sa-dur) var(--sa-ease),
    clip-path 1.1s var(--sa-ease);
  transition-delay: calc(var(--d, 0) * 1ms);
  will-change: opacity, transform;
}
.sa [data-reveal="up"]    { transform: translate3d(0, var(--sa-dist), 0); }
.sa [data-reveal="down"]  { transform: translate3d(0, calc(var(--sa-dist) * -1), 0); }
.sa [data-reveal="left"]  { transform: translate3d(calc(var(--sa-dist) * -1.4), 0, 0); }
.sa [data-reveal="right"] { transform: translate3d(calc(var(--sa-dist) * 1.4), 0, 0); }
.sa [data-reveal="fade"]  { transform: none; }
.sa [data-reveal="clip"]  { transform: none; clip-path: inset(0 0 100% 0); opacity:1; }
.sa [data-reveal="line"]  { transform: scaleX(0); transform-origin: left center; opacity:1; }

.sa [data-reveal].is-in{
  opacity:1;
  transform:none;
  clip-path: inset(0 0 0 0);
}

/* Word-mask headline reveal */
.sa-word{
  display:inline-block;
  overflow:hidden;
  vertical-align:top;
  padding: 0 .06em .14em;
  margin: 0 -.06em -.14em;
}
.sa-word > span{
  display:inline-block;
  transform: translate3d(0, 110%, 0);
  transition: transform 1s var(--sa-ease);
  transition-delay: calc(var(--i, 0) * 45ms + var(--base, 0) * 1ms);
  will-change: transform;
}
[data-split].is-in .sa-word > span{ transform: none; }
/* Before JS splits the text, avoid a flash */
.sa [data-split]:not(.sa-ready){ visibility:hidden; }

/* Scroll progress line */
.sa-progress{
  position:fixed; top:0; left:0; right:0; height:2px; z-index:9999;
  background: var(--accent, currentColor);
  transform-origin:left center; transform: scaleX(0);
  pointer-events:none;
}

@media (prefers-reduced-motion: reduce){
  .sa [data-reveal], .sa-word > span{
    transition:none !important; opacity:1 !important;
    transform:none !important; clip-path:none !important;
  }
  .sa [data-split]:not(.sa-ready){ visibility:visible; }
}
`;

  function injectCSS() {
    if (document.getElementById('sa-styles')) return;
    var s = document.createElement('style');
    s.id = 'sa-styles';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------ word splitting */
  // Splits text nodes only, so inline children like <em> keep working.
  function splitWords(el) {
    if (el.classList.contains('sa-ready')) return;
    var counter = { i: 0 };

    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(' '));
            } else {
              var outer = document.createElement('span');
              outer.className = 'sa-word';
              var inner = document.createElement('span');
              inner.textContent = part;
              inner.style.setProperty('--i', counter.i++);
              outer.appendChild(inner);
              frag.appendChild(outer);
            }
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && !child.classList.contains('sa-word')) {
          walk(child);
        }
      });
    })(el);

    el.style.setProperty('--base', parseInt(el.getAttribute('data-delay') || '0', 10));
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    el.classList.add('sa-ready');
  }

  /* ------------------------------------------------------------- counters */
  function formatNumber(n) {
    try { return Math.round(n).toLocaleString('en-IN'); }
    catch (e) { return String(Math.round(n)); }
  }

  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    var duration = parseInt(el.getAttribute('data-duration') || '1600', 10);

    if (reduceMotion) { el.textContent = prefix + formatNumber(target) + suffix; return; }

    var start = null;
    function easeOutExpo(t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }
    function tick(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      el.textContent = prefix + formatNumber(target * easeOutExpo(p)) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------ reveal observer */
  var io = null;

  function setupStagger() {
    document.querySelectorAll('[data-stagger]').forEach(function (parent) {
      var step = parseInt(parent.getAttribute('data-stagger') || '90', 10);
      var base = parseInt(parent.getAttribute('data-delay') || '0', 10);
      var kids = parent.querySelectorAll(':scope > [data-reveal]');
      kids.forEach(function (kid, i) {
        if (!kid.hasAttribute('data-delay')) kid.style.setProperty('--d', base + i * step);
      });
    });
  }

  function setupReveal() {
    var targets = document.querySelectorAll('[data-reveal], [data-split], [data-count]');

    targets.forEach(function (el) {
      if (el.hasAttribute('data-split')) splitWords(el);
      if (el.hasAttribute('data-delay') && el.hasAttribute('data-reveal')) {
        el.style.setProperty('--d', parseInt(el.getAttribute('data-delay'), 10));
      }
    });

    if (reduceMotion || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) {
        el.classList.add('is-in');
        if (el.hasAttribute('data-count')) runCounter(el);
      });
      return;
    }

    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        if (entry.isIntersecting) {
          el.classList.add('is-in');
          if (el.hasAttribute('data-count') && !el.__counted) {
            el.__counted = true;
            runCounter(el);
          }
          if (!el.hasAttribute('data-repeat')) io.unobserve(el);
        } else if (el.hasAttribute('data-repeat')) {
          el.classList.remove('is-in');
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

    targets.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------ parallax + progress */
  var parallaxEls = [];
  var progressEl = null;
  var ticking = false;

  function collectParallax() {
    parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  }

  function update() {
    ticking = false;
    var vh = window.innerHeight;
    var y = window.pageYOffset || root.scrollTop;
    var max = Math.max(root.scrollHeight - vh, 1);

    if (progressEl) progressEl.style.transform = 'scaleX(' + Math.min(y / max, 1) + ')';

    if (!reduceMotion) {
      for (var i = 0; i < parallaxEls.length; i++) {
        var el = parallaxEls[i];
        var rect = el.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > vh + 200) continue; // off-screen
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.1;
        var offset = (rect.top + rect.height / 2 - vh / 2) * -speed;
        el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
      }
    }
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  function setupScroll() {
    if (!document.querySelector('.sa-progress')) {
      progressEl = document.createElement('div');
      progressEl.className = 'sa-progress';
      progressEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(progressEl);
    } else {
      progressEl = document.querySelector('.sa-progress');
    }
    collectParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ----------------------------------------------------------------- API */
  function init() {
    root.classList.add('sa');
    injectCSS();
    setupStagger();
    setupReveal();
    setupScroll();
  }

  // Call SankalpScroll.refresh() after dynamically adding elements (React route change, etc.)
  function refresh() {
    if (io) io.disconnect();
    setupStagger();
    setupReveal();
    collectParallax();
    update();
  }

  window.SankalpScroll = { init: init, refresh: refresh };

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
 * 1) Load the file (end of <body>, or `defer` in <head>):
 *      <script src="/scroll-animations.js" defer></script>
 *
 *    To avoid a flash of content before JS runs, add this tiny inline script
 *    in <head> (optional but recommended):
 *      <script>document.documentElement.classList.add('sa')</script>
 *
 * 2) Mark up your sections:
 *
 *    <!-- Headline: words rise out of a mask. Works with <em> inside. -->
 *    <h2 data-split="words">Ready to make <em>something matter?</em></h2>
 *
 *    <!-- Small label fades up -->
 *    <p data-reveal="up">YOUR NEXT BUILD STARTS HERE</p>
 *
 *    <!-- Stagger a group (children animate 90ms apart) -->
 *    <ul data-stagger="90">
 *      <li data-reveal="up">Round 1</li>
 *      <li data-reveal="up">Round 2</li>
 *      <li data-reveal="up">Round 3</li>
 *    </ul>
 *
 *    <!-- Hairline divider draws itself left to right -->
 *    <hr data-reveal="line">
 *
 *    <!-- Image / card wipe -->
 *    <div data-reveal="clip">...</div>
 *
 *    <!-- Count-up number (Indian number formatting) -->
 *    <span data-count="30000" data-prefix="₹" data-suffix="*">₹30,000*</span>
 *
 *    <!-- Parallax: apply to a WRAPPER, not to an element that also has data-reveal -->
 *    <div data-parallax="0.12"><img src="..." alt=""></div>
 *
 * 3) Optional attributes
 *      data-delay="200"   extra delay in ms
 *      data-repeat        replay each time it re-enters the viewport
 *      data-duration="2000"  (counters) animation length in ms
 *
 * 4) React / Next: after route changes or conditional renders call
 *      window.SankalpScroll.refresh()
 *    inside a useEffect.
 *
 * Tuning (CSS variables, set on :root to override)
 *      --sa-dur   animation duration     (default .9s)
 *      --sa-dist  slide distance         (default 28px)
 *      --sa-ease  easing curve
 *
 * Rules of thumb for a premium feel
 *   - Animate each element once, not every time it scrolls past.
 *   - Use at most 2 reveal styles per page: "up" for text, "line"/"clip" for structure.
 *   - Keep parallax values between 0.05 and 0.15.
 * ========================================================================== */
