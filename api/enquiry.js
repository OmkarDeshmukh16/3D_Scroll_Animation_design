// Vercel Serverless Function: POST /api/enquiry
// Validates, rate-limits (best-effort in-memory), checks origin/spam, and sends via Resend (+ optional backup sink).
// Privacy: never logs personal fields (names, phones, emails, messages) — only status codes & error codes.

const catalogData = require('../data/products.json');

const PRODUCT_BY_ID = new Map(catalogData.products.map(p => [p.id, p]));
const CATEGORY_BY_ID = new Map(catalogData.categories.map(c => [c.id, c]));

const ALLOWED_TITLES = new Set(['', 'Mr', 'Ms', 'Mrs', 'Dr']);
const ALLOWED_CONTACT = new Set(['Call', 'Email']);
const ALLOWED_APPLICATIONS = new Set([
  '',
  'Furniture',
  'Refrigerator',
  'CNC Machine',
  'Conveyor',
  'HVAC',
  'Pharma Equipment',
  'Packaging Machine',
  'Food Machinery',
  'Textile Machine',
  'Concrete Anchoring',
  'Other'
]);

const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_MAX_REQUESTS = 5;
const MIN_FORM_AGE_MS = 3000;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

// Best-effort per-instance rate-limit store (use Vercel KV / Upstash Redis + Turnstile for strict global limits)
const ipHits = new Map();

function stripHeaderControls(str) {
  return String(str ?? '').replace(/[\r\n\0-\x1F\x7F]+/g, ' ').trim();
}

function sanitizeText(str, maxLen = 500) {
  return String(str ?? '')
    .replace(/[\0-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const prev = (ipHits.get(ip) || []).filter(ts => now - ts < RATE_WINDOW_MS);
  if (prev.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, prev);
    const oldest = prev[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  prev.push(now);
  ipHits.set(ip, prev);
  if (ipHits.size > 2000) {
    for (const [key, list] of ipHits.entries()) {
      if (!list.some(ts => now - ts < RATE_WINDOW_MS)) ipHits.delete(key);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function isOriginAllowed(req) {
  const rawOrigin = req.headers.origin;
  const rawReferer = req.headers.referer;
  const checkUrl = rawOrigin || rawReferer;
  const allowedEnv = process.env.ALLOWED_ORIGINS;

  let candidateOrigin = '';
  if (checkUrl) {
    try {
      candidateOrigin = new URL(checkUrl).origin;
    } catch {
      return false;
    }
  }

  if (allowedEnv && allowedEnv.trim()) {
    const allowList = allowedEnv
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    if (!candidateOrigin) return false;
    return allowList.includes(candidateOrigin);
  }

  // Fallback when ALLOWED_ORIGINS is unset: if Origin/Referer is present, enforce same-host match
  if (candidateOrigin) {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (!host) return false;
    try {
      return new URL(candidateOrigin).host === host;
    } catch {
      return false;
    }
  }
  return true;
}

function normalizeIndianMobile(raw) {
  const cleaned = String(raw ?? '').replace(/[\s\-().]/g, '');
  const match = cleaned.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return match ? match[1] : null;
}

function isValidEmail(raw) {
  if (!raw) return false;
  if (/[\r\n]/.test(raw)) return false;
  return /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/.test(raw) && raw.length <= 254;
}

async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true, skipped: true };
  if (!token || typeof token !== 'string') return { ok: false };
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: ip });
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body
    });
    const data = await res.json();
    return { ok: Boolean(data?.success), skipped: false };
  } catch {
    return { ok: false };
  }
}

async function sendToBackupSink(payload) {
  const url = process.env.BACKUP_WEBHOOK_URL;
  if (!url) return { attempted: false, ok: false };
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (process.env.BACKUP_WEBHOOK_SECRET) {
      headers['X-Backup-Secret'] = process.env.BACKUP_WEBHOOK_SECRET;
    }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    return { attempted: true, ok: res.ok };
  } catch {
    return { attempted: true, ok: false };
  }
}

function sendJson(res, status, body, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 64 * 1024) throw new Error('PAYLOAD_TOO_LARGE');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' });
  }

  if (!isOriginAllowed(req)) {
    console.warn('[enquiry]', 403, 'FORBIDDEN_ORIGIN');
    return sendJson(res, 403, { ok: false, code: 'FORBIDDEN_ORIGIN', error: 'Origin not allowed.' });
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    console.warn('[enquiry]', 429, 'RATE_LIMITED');
    return sendJson(
      res,
      429,
      { ok: false, code: 'RATE_LIMITED', error: 'Too many enquiries sent recently. Please call +91 8047635117 or wait a few minutes.' },
      { 'Retry-After': String(rate.retryAfterSec) }
    );
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err?.message === 'PAYLOAD_TOO_LARGE' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON';
    console.warn('[enquiry]', 400, code);
    return sendJson(res, 400, { ok: false, code, error: 'Invalid request body.' });
  }

  // Honeypot spam check
  if (body.website && String(body.website).trim() !== '') {
    console.warn('[enquiry]', 400, 'HONEYPOT_TRIPPED');
    return sendJson(res, 400, { ok: false, code: 'INVALID_REQUEST', error: 'Unable to process enquiry.' });
  }

  // Weak timestamp signal (minimum 3s, maximum 24h)
  const loadedAt = Number(body.formLoadedAt);
  if (!Number.isFinite(loadedAt)) {
    console.warn('[enquiry]', 400, 'MISSING_TIMESTAMP');
    return sendJson(res, 400, { ok: false, code: 'FORM_TIMING', error: 'Please wait a moment and submit again.' });
  }
  const ageMs = Date.now() - loadedAt;
  if (ageMs < MIN_FORM_AGE_MS || ageMs > MAX_FORM_AGE_MS) {
    console.warn('[enquiry]', 400, 'FORM_TIMING');
    return sendJson(res, 400, { ok: false, code: 'FORM_TIMING', error: 'Please wait at least 3 seconds before submitting, or refresh the page if it has been open over 24 hours.' });
  }

  // Optional Turnstile check when TURNSTILE_SECRET_KEY is configured
  const turnstile = await verifyTurnstile(body.turnstileToken, ip);
  if (!turnstile.ok) {
    console.warn('[enquiry]', 403, 'TURNSTILE_FAILED');
    return sendJson(res, 403, { ok: false, code: 'TURNSTILE_FAILED', error: 'Verification failed. Please try again.' });
  }

  // Validate & sanitize fields
  const fieldErrors = {};
  const title = stripHeaderControls(body.title || '');
  if (!ALLOWED_TITLES.has(title)) {
    fieldErrors.title = 'Please choose a valid title.';
  }

  const name = stripHeaderControls(sanitizeText(body.name || '', 100));
  const mobileNormalized = normalizeIndianMobile(body.mobile);
  if (!mobileNormalized) {
    fieldErrors.mobile = 'Enter a valid 10-digit Indian mobile number (optional +91).';
  }

  const rawEmail = stripHeaderControls(sanitizeText(body.email || '', 254));
  const emailValid = rawEmail ? isValidEmail(rawEmail) : false;
  if (rawEmail && !emailValid) {
    fieldErrors.email = 'Enter a valid email address or leave this field blank.';
  }

  const company = stripHeaderControls(sanitizeText(body.company || '', 120));
  const city = stripHeaderControls(sanitizeText(body.city || '', 80));

  const application = stripHeaderControls(sanitizeText(body.application || '', 60));
  if (!ALLOWED_APPLICATIONS.has(application)) {
    fieldErrors.application = 'Please choose a valid application.';
  }

  const preferredContact = ALLOWED_CONTACT.has(body.preferredContact) ? body.preferredContact : 'Call';
  const requirement = sanitizeText(body.requirement || '', 1000);
  if (requirement.length < 10) {
    fieldErrors.requirement = 'Please describe your requirement in at least 10 characters.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    console.warn('[enquiry]', 400, 'VALIDATION_ERROR');
    return sendJson(res, 400, {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Please check the highlighted fields.',
      fieldErrors
    });
  }

  // Resolve selected products from authoritative catalog data
  const rawProducts = Array.isArray(body.products) ? body.products.slice(0, 30) : [];
  const selectedProducts = [];
  for (const item of rawProducts) {
    const pid = Number(item?.id);
    const prod = PRODUCT_BY_ID.get(pid);
    if (!prod) continue;
    const catName = CATEGORY_BY_ID.get(prod.categoryId)?.name || prod.categoryId;
    const qtyNum = Number(item?.qty);
    const qty = Number.isInteger(qtyNum) && qtyNum > 0 && qtyNum <= 1000000 ? qtyNum : null;
    selectedProducts.push({
      id: prod.id,
      name: prod.name,
      category: catName,
      price: prod.price,
      qty
    });
  }

  const pageUrl = stripHeaderControls(sanitizeText(body.pageUrl || '', 300));
  const fullName = [title, name].filter(Boolean).join(' ') || 'Website Visitor';
  const productLines = selectedProducts.length
    ? selectedProducts.map(p => {
        const priceTxt = p.price > 0 ? `approx. INR ${p.price}/pc` : 'price on request';
        const qtyTxt = p.qty ? ` | Qty: ${p.qty}` : '';
        return `- ${p.name} [${p.category}] (${priceTxt})${qtyTxt}`;
      }).join('\n')
    : '- None selected (general enquiry)';

  const plainText = [
    'New Enquiry — Aarush Enterprises',
    '==================================',
    `Contact: ${fullName}`,
    `Mobile: +91 ${mobileNormalized}`,
    `Email: ${emailValid ? rawEmail : 'Not provided'}`,
    `Company: ${company || 'Not provided'}`,
    `City: ${city || 'Not provided'}`,
    `Preferred Contact: ${preferredContact}`,
    `Application: ${application || 'Not specified'}`,
    '',
    'Selected Products:',
    productLines,
    '',
    'Requirement:',
    requirement,
    '',
    `Source Page: ${pageUrl || 'Not provided'}`,
    `Submitted At (UTC): ${new Date().toISOString()}`
  ].join('\n');

  const safeSubject = stripHeaderControls(
    `Enquiry: ${selectedProducts.length ? `${selectedProducts[0].name}${selectedProducts.length > 1 ? ` +${selectedProducts.length - 1} more` : ''}` : 'General'} — +91 ${mobileNormalized}`
  ).slice(0, 160);

  // Run backup sink if configured (non-blocking relative to Resend configuration check, awaited before response)
  const backupPromise = sendToBackupSink({
    submittedAt: new Date().toISOString(),
    title,
    name,
    mobile: `+91 ${mobileNormalized}`,
    email: emailValid ? rawEmail : '',
    company,
    city,
    preferredContact,
    application,
    products: selectedProducts,
    requirement,
    pageUrl
  });

  const apiKey = stripHeaderControls(process.env.RESEND_API_KEY || '');
  const toAddr = stripHeaderControls(process.env.ENQUIRY_TO || '');
  const fromAddr = stripHeaderControls(process.env.ENQUIRY_FROM || '');

  if (!apiKey || !isValidEmail(toAddr) || !fromAddr) {
    const backup = await backupPromise;
    console.error('[enquiry]', 503, backup.ok ? 'EMAIL_NOT_CONFIGURED_BACKUP_SAVED' : 'EMAIL_NOT_CONFIGURED');
    return sendJson(res, 503, {
      ok: false,
      backupSaved: backup.ok,
      code: backup.ok ? 'EMAIL_FAILED_BACKUP_SAVED' : 'EMAIL_NOT_CONFIGURED',
      error: backup.ok
        ? 'Your enquiry was received in our backup log, though email delivery is not configured yet. Please call +91 8047635117 to confirm.'
        : 'Online email delivery is temporarily unavailable. Please call +91 8047635117 or copy your enquiry below.'
    });
  }

  const resendPayload = {
    from: fromAddr,
    to: [toAddr],
    subject: safeSubject,
    text: plainText
  };
  if (emailValid) {
    resendPayload.reply_to = stripHeaderControls(rawEmail);
  }

  let resendOk = false;
  let resendId = null;
  try {
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(resendPayload)
    });
    const emailData = await emailRes.json().catch(() => ({}));
    if (emailRes.ok && emailData?.id) {
      resendOk = true;
      resendId = String(emailData.id);
    } else {
      console.error('[enquiry]', emailRes.status || 502, 'RESEND_REJECTED');
    }
  } catch {
    console.error('[enquiry]', 502, 'RESEND_NETWORK_ERROR');
  }

  const backup = await backupPromise;

  if (resendOk && resendId) {
    console.info('[enquiry]', 200, 'SENT');
    return sendJson(res, 200, {
      ok: true,
      id: resendId,
      backupSaved: backup.ok
    });
  }

  if (backup.ok) {
    console.warn('[enquiry]', 502, 'EMAIL_FAILED_BACKUP_SAVED');
    return sendJson(res, 502, {
      ok: false,
      backupSaved: true,
      code: 'EMAIL_FAILED_BACKUP_SAVED',
      error: 'Your enquiry was saved to our backup log, but email notification could not be sent. Please call +91 8047635117 to confirm.'
    });
  }

  return sendJson(res, 502, {
    ok: false,
    backupSaved: false,
    code: 'EMAIL_FAILED',
    error: 'Could not send your enquiry right now. Please call +91 8047635117 or use "Copy my enquiry" below.'
  });
}

handler._resetRateLimitForTests = () => ipHits.clear();
module.exports = handler;
