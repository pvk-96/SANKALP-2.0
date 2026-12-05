/*!
 * register-form.js
 * Front-end guard for the registration form: validation, honeypot, "filled too fast" timer,
 * double-submit lock, accessible status messages, optional Cloudflare Turnstile.
 * Pairs with registration-backend.gs, but works with any endpoint that accepts JSON
 * and replies { ok: true|false, message, reg_id }.
 *
 * HTML:
 *   <form data-register-form data-endpoint="https://script.google.com/macros/s/XXXX/exec" novalidate>
 *     <label for="name">Full name</label>
 *     <input id="name" name="name" autocomplete="name" required>
 *
 *     <label for="email">Email</label>
 *     <input id="email" name="email" type="email" autocomplete="email" required>
 *
 *     <label for="phone">Mobile number</label>
 *     <input id="phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" required>
 *
 *     <label for="college">College</label>
 *     <input id="college" name="college" required>
 *
 *     <label><input type="checkbox" name="consent" required>
 *       I agree my details are used only to run SANKALP 2.0. (link your privacy note)</label>
 *
 *     <!-- optional: <div class="cf-turnstile" data-sitekey="YOUR_SITE_KEY"></div>
 *          plus <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script> -->
 *
 *     <button type="submit">Register now</button>
 *     <p data-register-status role="status" aria-live="polite"></p>
 *   </form>
 */
(function () {
  'use strict';

  function init(form) {
    var endpoint = form.getAttribute('data-endpoint');
    var statusEl = form.querySelector('[data-register-status]');
    var btn = form.querySelector('[type="submit"]');
    var started = Date.now();
    var busy = false;

    // Honeypot: invisible to people, tempting to bots
    var hp = document.createElement('input');
    hp.type = 'text'; hp.name = 'website'; hp.tabIndex = -1; hp.autocomplete = 'off';
    hp.setAttribute('aria-hidden', 'true');
    hp.style.cssText = 'position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;opacity:0;';
    form.appendChild(hp);

    function say(msg, kind) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.setAttribute('data-state', kind || '');
    }

    function validate() {
      var first = null;
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el === hp) return;
        el.removeAttribute('aria-invalid');
        if (el.checkValidity && !el.checkValidity()) {
          el.setAttribute('aria-invalid', 'true');
          if (!first) first = el;
        }
      });
      return first;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;

      var bad = validate();
      if (bad) {
        say('Please check the highlighted field: ' + (bad.labels && bad.labels[0] ? bad.labels[0].textContent.trim() : bad.name) + '.', 'error');
        bad.focus();
        return;
      }
      if (!endpoint) { say('Registration is not connected yet.', 'error'); return; }

      busy = true;
      if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
      say('Submitting\u2026', 'pending');

      var payload = {};
      new FormData(form).forEach(function (v, k) { payload[k] = typeof v === 'string' ? v : ''; });
      payload.elapsed_ms = Date.now() - started;

      // text/plain avoids a CORS preflight, which Google Apps Script cannot answer
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && res.ok) {
            say('You\u2019re registered' + (res.reg_id && res.reg_id !== 'SNK-0000' ? ' (ID ' + res.reg_id + ')' : '') +
                '. A confirmation email is on its way. Check spam if you don\u2019t see it.', 'success');
            form.reset();
            started = Date.now();
            if (window.turnstile) try { window.turnstile.reset(); } catch (err) {}
            if (window.SankalpTrack) window.SankalpTrack.track('Registration Submit', {});
          } else {
            say((res && res.message) || 'Could not register. Please try again.', 'error');
            if (res && res.field && form.elements[res.field]) form.elements[res.field].focus();
          }
        })
        .catch(function () {
          say('Network problem. Your registration was not saved. Please try again.', 'error');
        })
        .then(function () {
          busy = false;
          if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
        });
    });
  }

  function boot() {
    document.querySelectorAll('form[data-register-form]').forEach(init);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
