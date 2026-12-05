/**
 * SANKALP 2.0: registration backend (Google Apps Script + Google Sheets)
 * Gives you: server-side validation, duplicate blocking, spam protection,
 * a confirmation email, and one-click CSV export (File > Download in the Sheet).
 *
 * SETUP (10 minutes)
 * 1. Create a Google Sheet. Extensions > Apps Script. Paste this file.
 * 2. Edit CONFIG below (fields, deadline, reply-to email).
 * 3. Run setup() once and approve the permissions. It creates the header row.
 * 4. OPTIONAL spam shield (recommended): create a free Cloudflare Turnstile widget,
 *    then Project Settings > Script properties > add TURNSTILE_SECRET = <secret key>.
 * 5. Deploy > New deployment > type "Web app" > Execute as: Me > Who has access: Anyone.
 *    Copy the Web app URL into your form's data-endpoint attribute.
 * 6. After ANY code change: Deploy > Manage deployments > edit > New version.
 *
 * LIMITS: free Gmail accounts can send ~100 emails/day through MailApp (Workspace: ~1500).
 * If you expect more registrations in a day, use a Workspace account or send emails in batches.
 */

const CONFIG = {
  SHEET_NAME: 'Registrations',
  EVENT_NAME: 'SANKALP 2.0',
  FROM_NAME: 'SANKALP 2.0 | MVGR',
  REPLY_TO: 'your-club-email@example.com',      // CHANGE ME
  CONTACT_LINE: 'Questions? Reply to this email.',
  EVENT_DETAILS: '8–9 January 2027, MVGR College of Engineering (Autonomous), Vizianagaram',
  DEADLINE: '2026-12-15T23:59:59+05:30',        // registrations close
  CAPACITY: 0,                                   // 0 = unlimited
  MAX_PER_MINUTE: 40,                            // global soft throttle against floods
  MIN_FILL_MS: 3000,                             // forms filled faster than this are treated as bots
  // Order = column order in the sheet. Keep names in sync with your form's input name="..." attributes.
  FIELDS: ['name', 'email', 'phone', 'college', 'year', 'branch', 'team_name', 'team_size'],
  REQUIRED: ['name', 'email', 'phone', 'college']
};

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.insertSheet(CONFIG.SHEET_NAME);
  const header = ['registered_at', 'reg_id'].concat(CONFIG.FIELDS, ['email_status']);
  sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
  sh.setFrozenRows(1);
}

function doGet() { return json_({ ok: true, service: CONFIG.EVENT_NAME + ' registration' }); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(15000)) return json_({ ok: false, code: 'busy', message: 'Server is busy. Please try again in a moment.' });

    let data;
    try { data = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, code: 'bad_request', message: 'Invalid request.' }); }

    // 1) Bot checks. Respond "ok" silently so bots learn nothing.
    if (data.website) return json_({ ok: true, reg_id: 'SNK-0000' });                      // honeypot
    if (Number(data.elapsed_ms) < CONFIG.MIN_FILL_MS) return json_({ ok: true, reg_id: 'SNK-0000' }); // too fast
    if (!throttleOk_()) return json_({ ok: false, code: 'busy', message: 'Too many requests right now. Please retry in a minute.' });
    if (!turnstileOk_(data['cf-turnstile-response'])) return json_({ ok: false, code: 'captcha', message: 'Please complete the verification and try again.' });

    // 2) Deadline
    if (new Date() > new Date(CONFIG.DEADLINE)) return json_({ ok: false, code: 'closed', message: 'Registrations are closed.' });

    // 3) Validate + sanitise
    const clean = {};
    for (const f of CONFIG.FIELDS) clean[f] = sanitise_(data[f]);
    for (const f of CONFIG.REQUIRED) {
      if (!clean[f]) return json_({ ok: false, code: 'invalid', field: f, message: 'Please fill in: ' + f.replace('_', ' ') + '.' });
    }
    clean.email = clean.email.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean.email)) return json_({ ok: false, code: 'invalid', field: 'email', message: 'Please enter a valid email address.' });
    if ('phone' in clean) {
      const digits = String(clean.phone).replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
      if (!/^[6-9]\d{9}$/.test(digits)) return json_({ ok: false, code: 'invalid', field: 'phone', message: 'Please enter a valid 10-digit mobile number.' });
      clean.phone = digits;
    }

    // 4) Duplicates + capacity
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_NAME);
    if (!sh) return json_({ ok: false, code: 'server', message: 'Server not set up. Run setup() first.' });
    const last = sh.getLastRow();
    if (CONFIG.CAPACITY > 0 && last - 1 >= CONFIG.CAPACITY) return json_({ ok: false, code: 'full', message: 'Registrations are full.' });
    if (last > 1) {
      const emailCol = 2 + CONFIG.FIELDS.indexOf('email') + 1;
      const emails = sh.getRange(2, emailCol, last - 1, 1).getValues().flat().map(String);
      if (emails.indexOf(clean.email) !== -1) return json_({ ok: false, code: 'duplicate', message: 'This email is already registered. Check your inbox for the confirmation.' });
    }

    // 5) Save
    const regId = 'SNK-' + String(last).padStart(4, '0');
    const row = [new Date(), regId].concat(CONFIG.FIELDS.map(f => clean[f]), ['pending']);
    sh.appendRow(row);
    const rowIdx = sh.getLastRow();

    // 6) Confirmation email (a mail failure must never lose the registration)
    let status = 'sent';
    try { sendConfirmation_(clean, regId); } catch (err) { status = 'failed: ' + err.message; }
    sh.getRange(rowIdx, row.length).setValue(status);

    return json_({ ok: true, reg_id: regId });
  } catch (err) {
    return json_({ ok: false, code: 'server', message: 'Something went wrong. Please try again.' });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

/* ------------------------------------------------------------ helpers */
function sanitise_(v) {
  let s = (v == null ? '' : String(v)).trim().replace(/[\u0000-\u001F\u007F]/g, ' ').slice(0, 200);
  // Block spreadsheet formula injection (cells starting with = + - @ would execute in Sheets/Excel)
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function throttleOk_() {
  const cache = CacheService.getScriptCache();
  const key = 'rate_' + Math.floor(Date.now() / 60000);
  const n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 90);
  return n <= CONFIG.MAX_PER_MINUTE;
}

function turnstileOk_(token) {
  const secret = PropertiesService.getScriptProperties().getProperty('TURNSTILE_SECRET');
  if (!secret) return true;           // Turnstile not configured: skip
  if (!token) return false;
  try {
    const res = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'post', payload: { secret: secret, response: token }, muteHttpExceptions: true
    });
    return JSON.parse(res.getContentText()).success === true;
  } catch (e) { return false; }
}

function sendConfirmation_(c, regId) {
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const html =
    '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1a1a1a">' +
    '<h2 style="margin:0 0 8px">You\u2019re in, ' + esc(c.name) + '.</h2>' +
    '<p>Your registration for <b>' + esc(CONFIG.EVENT_NAME) + '</b> is confirmed.</p>' +
    '<p style="background:#f4f4f4;padding:12px 14px;border-radius:8px"><b>Registration ID:</b> ' + esc(regId) +
    '<br><b>When &amp; where:</b> ' + esc(CONFIG.EVENT_DETAILS) + '</p>' +
    '<p>' + esc(CONFIG.CONTACT_LINE) + '</p></div>';
  MailApp.sendEmail({
    to: c.email,
    subject: 'Registration confirmed: ' + CONFIG.EVENT_NAME + ' (' + regId + ')',
    htmlBody: html,
    name: CONFIG.FROM_NAME,
    replyTo: CONFIG.REPLY_TO
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
