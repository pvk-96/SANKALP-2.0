/*!
 * analytics-events.js
 * Privacy-friendly event tracking for SANKALP 2.0. Works with Umami, Plausible or
 * Vercel Web Analytics (auto-detected), no cookies, no personal data.
 *
 * Tracks:
 *   - "Section View"   a section was on screen for 1.5s+      { section }
 *   - "Scroll Depth"   25 / 50 / 75 / 100 %                    { depth }
 *   - "CTA Click"      any element with data-track="..."       { cta, location }
 *   - "Spine Nav"      clicks on the signal-spine nodes        { to }
 *   - "Outbound Click" links leaving your site                 { host }
 *
 * Mark call-to-action elements in HTML:
 *   <a href="#register" data-track="register" data-track-location="hero">Register now</a>
 *   <a href="#register" data-track="register" data-track-location="footer">Register</a>
 * That tells you which Register button people actually click.
 *
 * Manual events (e.g. from your form code):
 *   window.SankalpTrack.track('Registration Submit', { source: 'footer' });
 */
(function () {
  'use strict';

  var CFG = {
    sectionSelector: '[data-spine], section[id]',
    dwellMs: 1500,
    depths: [25, 50, 75, 100],
    respectDoNotTrack: true,
    debug: false
  };

  if (CFG.respectDoNotTrack && (navigator.doNotTrack === '1' || window.doNotTrack === '1')) return;

  var queue = [];

  function trySend(name, props) {
    try {
      if (typeof window.plausible === 'function') { window.plausible(name, { props: props }); return true; }
      if (window.umami && typeof window.umami.track === 'function') { window.umami.track(name, props); return true; }
      if (typeof window.va === 'function') { window.va('event', { name: name, data: props }); return true; }
    } catch (e) { /* never break the page for analytics */ }
    return false;
  }

  function track(name, props) {
    props = props || {};
    if (CFG.debug) console.log('[analytics]', name, props);
    if (!trySend(name, props)) {
      if (queue.length < 50) queue.push([name, props]);
    }
  }

  // Flush events that fired before the analytics script finished loading.
  var tries = 0;
  var flushTimer = setInterval(function () {
    tries++;
    if (queue.length) {
      var rest = [];
      queue.forEach(function (q) { if (!trySend(q[0], q[1])) rest.push(q); });
      queue = rest;
    }
    if (tries > 15 || (!queue.length && tries > 3)) clearInterval(flushTimer);
  }, 1000);

  /* ------------------------------------------------------ section views */
  function labelOf(el) {
    var t = el.getAttribute('data-spine');
    return (t && t.trim()) || el.id || el.getAttribute('aria-label') || 'section';
  }

  function watchSections() {
    if (!('IntersectionObserver' in window)) return;
    var timers = new WeakMap();
    var seen = new WeakSet();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var el = e.target;
        if (e.isIntersecting && !seen.has(el)) {
          timers.set(el, setTimeout(function () {
            seen.add(el);
            track('Section View', { section: labelOf(el) });
            io.unobserve(el);
          }, CFG.dwellMs));
        } else if (!e.isIntersecting && timers.has(el)) {
          clearTimeout(timers.get(el));
          timers.delete(el);
        }
      });
    }, { threshold: 0.5 });
    document.querySelectorAll(CFG.sectionSelector).forEach(function (el) { io.observe(el); });
  }

  /* -------------------------------------------------------- scroll depth */
  var fired = {};
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var root = document.documentElement;
      var max = Math.max(root.scrollHeight - window.innerHeight, 1);
      var pct = ((window.pageYOffset || root.scrollTop) / max) * 100;
      CFG.depths.forEach(function (d) {
        if (pct >= d - 1 && !fired[d]) { fired[d] = true; track('Scroll Depth', { depth: String(d) }); }
      });
    });
  }

  /* ---------------------------------------------------------------- clicks */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var cta = t.closest('[data-track]');
    if (cta) {
      track('CTA Click', {
        cta: cta.getAttribute('data-track'),
        location: cta.getAttribute('data-track-location') || 'unspecified'
      });
    }

    var node = t.closest('.sa-node');
    if (node) track('Spine Nav', { to: (node.getAttribute('aria-label') || '').replace(/^Go to /, '') });

    var a = t.closest('a[href]');
    if (a && /^https?:/i.test(a.getAttribute('href'))) {
      try {
        var u = new URL(a.href, location.href);
        if (u.host !== location.host) track('Outbound Click', { host: u.host });
      } catch (err) { /* ignore */ }
    }
  }, true);

  window.addEventListener('scroll', onScroll, { passive: true });

  function start() { watchSections(); onScroll(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.SankalpTrack = { track: track, config: CFG };
})();
