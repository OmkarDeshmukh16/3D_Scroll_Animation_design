// Contact / Enquiry Form Controller
// Reuses quote list storage key 'aarush_quote_ids_v1' from js/quote.js
import { formatPriceShort, escapeHtml } from './catalog-data.js';

const QUOTE_STORAGE_KEY = 'aarush_quote_ids_v1';

// Privacy-safe analytics helper: emits only event names, never personal field values
function trackEvent(eventName) {
  try {
    if (typeof window.__aarushTrack === 'function') {
      window.__aarushTrack(eventName);
    }
    window.dispatchEvent(new CustomEvent('aarush:analytics', { detail: { event: eventName } }));
  } catch {
    // Ignore analytics hook errors
  }
}

export function normalizeIndianMobile(raw) {
  const cleaned = String(raw ?? '').replace(/[\s\-().]/g, '');
  const match = cleaned.match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return match ? match[1] : null;
}

export function isValidEmail(raw) {
  if (!raw) return false;
  if (/[\r\n]/.test(raw)) return false;
  return /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/.test(raw) && raw.length <= 254;
}

export function initContactForm({ catalog, stageCtrl }) {
  const form = document.getElementById('enquiryForm');
  const formAlert = document.getElementById('formAlert');
  const submitBtn = document.getElementById('submitBtn');
  const copyInlineBtn = document.getElementById('copyInlineBtn');
  const successPanel = document.getElementById('successPanel');
  const successRef = document.getElementById('successRef');
  const successSummary = document.getElementById('successSummary');
  const newEnquiryBtn = document.getElementById('newEnquiryBtn');
  const toastEl = document.getElementById('toast');

  const fTitle = document.getElementById('fTitle');
  const fName = document.getElementById('fName');
  const fMobile = document.getElementById('fMobile');
  const fEmail = document.getElementById('fEmail');
  const fCompany = document.getElementById('fCompany');
  const fCity = document.getElementById('fCity');
  const fApp = document.getElementById('fApp');
  const fReq = document.getElementById('fReq');
  const fWebsite = document.getElementById('fWebsite');
  const reqCounter = document.getElementById('reqCounter');

  const errMobile = document.getElementById('errMobile');
  const errEmail = document.getElementById('errEmail');
  const errReq = document.getElementById('errReq');

  const selectedChipsEl = document.getElementById('selectedChips');
  const prodSearchEl = document.getElementById('prodSearch');
  const pickerToggleBtn = document.getElementById('pickerToggle');
  const pickerDropdownEl = document.getElementById('pickerDropdown');

  if (!form) return null;

  const formLoadedAt = Date.now();
  let formStartedEmitted = false;
  let isSubmitting = false;
  let toastTimer = null;

  // Map<productId, qtyString>
  const selected = new Map();

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2600);
  }

  function markStarted() {
    if (formStartedEmitted) return;
    formStartedEmitted = true;
    trackEvent('form_started');
  }
  form.addEventListener('input', markStarted, { once: true });

  // Pre-fill from localStorage 'aarush_quote_ids_v1'
  try {
    const raw = localStorage.getItem(QUOTE_STORAGE_KEY);
    if (raw) {
      const ids = JSON.parse(raw);
      if (Array.isArray(ids)) {
        ids.forEach(id => {
          const num = Number(id);
          if (catalog.prodMap.has(num)) selected.set(num, '');
        });
      }
    }
  } catch {
    // Ignore storage errors
  }

  // Pre-fill from ?product=<slug> and #<slug> / #product=<slug>
  const params = new URLSearchParams(location.search);
  const querySlug = params.get('product');
  const hashRaw = location.hash.replace(/^#/, '');
  const hashSlug = hashRaw.startsWith('product=') ? hashRaw.slice(8) : hashRaw;
  [querySlug, hashSlug].forEach(slug => {
    if (!slug) return;
    const prod = catalog.slugMap.get(slug);
    if (prod && !selected.has(prod.id)) {
      selected.set(prod.id, '');
    }
  });

  function syncStageFromSelection() {
    if (!stageCtrl) return;
    const ids = [...selected.keys()];
    if (ids.length) {
      const last = catalog.prodMap.get(ids[ids.length - 1]);
      if (last) stageCtrl.setProduct(last);
    } else {
      stageCtrl.setProduct(null);
    }
    let totalQty = 0;
    selected.forEach(q => {
      const n = parseInt(q, 10);
      if (Number.isFinite(n) && n > 0) totalQty += n;
    });
    stageCtrl.setQuantityTotal(totalQty);
  }

  function renderSelectedChips() {
    if (!selected.size) {
      selectedChipsEl.innerHTML = '';
      syncStageFromSelection();
      return;
    }
    selectedChipsEl.innerHTML = [...selected.entries()].map(([id, qty]) => {
      const p = catalog.prodMap.get(id);
      if (!p) return '';
      return `
        <div class="sel-chip" data-chip-id="${p.id}">
          <div>
            <span class="sel-chip-name">${escapeHtml(p.name)}</span>
            <span class="sel-chip-price">${escapeHtml(formatPriceShort(p))}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <input type="number" class="sel-qty" min="1" max="1000000" inputmode="numeric"
              value="${escapeHtml(qty)}" placeholder="Qty"
              aria-label="Quantity for ${escapeHtml(p.name)}" data-qty-id="${p.id}">
            <button type="button" class="sel-rm" data-rm-id="${p.id}" aria-label="Remove ${escapeHtml(p.name)}">×</button>
          </div>
        </div>
      `;
    }).join('');
    syncStageFromSelection();
  }

  function renderDropdown(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const groupsHtml = catalog.categories.map(cat => {
      const items = catalog.products.filter(p => {
        if (p.categoryId !== cat.id) return false;
        if (!q) return true;
        return `${p.name} ${cat.name} ${p.specs.map(s => s.join(' ')).join(' ')}`.toLowerCase().includes(q);
      });
      if (!items.length) return '';
      return `
        <div class="picker-group">
          <div class="picker-group-title">${escapeHtml(cat.name)}</div>
          ${items.map(p => {
            const on = selected.has(p.id);
            return `
              <button type="button" class="picker-opt ${on ? 'on' : ''}" role="option" aria-selected="${on}" data-pick-id="${p.id}">
                <span>${on ? '✓ ' : ''}${escapeHtml(p.name)}</span>
                <small>${escapeHtml(formatPriceShort(p))}</small>
              </button>
            `;
          }).join('')}
        </div>
      `;
    }).filter(Boolean).join('');

    pickerDropdownEl.innerHTML = groupsHtml || '<div style="padding:12px;font-size:13px;color:var(--muted)">No matching products found.</div>';
  }

  function setDropdownOpen(open) {
    pickerDropdownEl.hidden = !open;
    pickerToggleBtn.setAttribute('aria-expanded', String(open));
    pickerToggleBtn.textContent = open ? 'Done' : 'Browse all';
    if (open) renderDropdown(prodSearchEl.value);
  }

  pickerToggleBtn.addEventListener('click', () => {
    setDropdownOpen(pickerDropdownEl.hidden);
  });

  prodSearchEl.addEventListener('focus', () => {
    if (pickerDropdownEl.hidden) setDropdownOpen(true);
  });

  prodSearchEl.addEventListener('input', () => {
    if (pickerDropdownEl.hidden) setDropdownOpen(true);
    renderDropdown(prodSearchEl.value);
  });

  pickerDropdownEl.addEventListener('click', e => {
    const opt = e.target.closest('[data-pick-id]');
    if (!opt) return;
    const id = Number(opt.dataset.pickId);
    if (selected.has(id)) {
      selected.delete(id);
    } else {
      selected.set(id, '');
      trackEvent('product_added');
    }
    renderSelectedChips();
    renderDropdown(prodSearchEl.value);
  });

  selectedChipsEl.addEventListener('click', e => {
    const rm = e.target.closest('[data-rm-id]');
    if (!rm) return;
    selected.delete(Number(rm.dataset.rmId));
    renderSelectedChips();
    if (!pickerDropdownEl.hidden) renderDropdown(prodSearchEl.value);
  });

  selectedChipsEl.addEventListener('input', e => {
    const qtyInput = e.target.closest('[data-qty-id]');
    if (!qtyInput) return;
    const id = Number(qtyInput.dataset.qtyId);
    if (selected.has(id)) {
      selected.set(id, qtyInput.value);
      syncStageFromSelection();
    }
  });

  // Live requirement counter
  function updateCounter() {
    const len = fReq.value.length;
    reqCounter.textContent = `${len} / 1000`;
  }
  fReq.addEventListener('input', () => {
    updateCounter();
    if (fReq.getAttribute('aria-invalid') === 'true' && fReq.value.trim().length >= 10) {
      setFieldError(fReq, errReq, '');
    }
  });

  fMobile.addEventListener('input', () => {
    if (fMobile.getAttribute('aria-invalid') === 'true' && normalizeIndianMobile(fMobile.value)) {
      setFieldError(fMobile, errMobile, '');
    }
  });

  fEmail.addEventListener('input', () => {
    const v = fEmail.value.trim();
    if (fEmail.getAttribute('aria-invalid') === 'true' && (!v || isValidEmail(v))) {
      setFieldError(fEmail, errEmail, '');
    }
  });

  function setFieldError(inputEl, errEl, msg) {
    if (!inputEl || !errEl) return;
    if (msg) {
      inputEl.setAttribute('aria-invalid', 'true');
      errEl.textContent = msg;
    } else {
      inputEl.removeAttribute('aria-invalid');
      errEl.textContent = '';
    }
  }

  function clearErrors() {
    setFieldError(fMobile, errMobile, '');
    setFieldError(fEmail, errEmail, '');
    setFieldError(fReq, errReq, '');
    formAlert.hidden = true;
    formAlert.innerHTML = '';
  }

  function getTurnstileToken() {
    const input = form.querySelector('[name="cf-turnstile-response"]');
    return input ? input.value : '';
  }

  function buildPayload() {
    const pref = form.querySelector('input[name="preferredContact"]:checked')?.value || 'Call';
    const products = [...selected.entries()].map(([id, qty]) => {
      const n = parseInt(qty, 10);
      return { id, qty: Number.isFinite(n) && n > 0 ? n : null };
    });
    return {
      title: fTitle.value,
      name: fName.value.trim(),
      mobile: fMobile.value.trim(),
      email: fEmail.value.trim(),
      company: fCompany.value.trim(),
      city: fCity.value.trim(),
      application: fApp.value,
      preferredContact: pref,
      products,
      requirement: fReq.value.trim(),
      website: fWebsite.value,
      formLoadedAt,
      turnstileToken: getTurnstileToken(),
      pageUrl: location.href
    };
  }

  function formatPlainTextEnquiry() {
    const p = buildPayload();
    const who = [p.title, p.name].filter(Boolean).join(' ') || 'Visitor';
    const mobileNorm = normalizeIndianMobile(p.mobile) || p.mobile;
    const prodLines = p.products.length
      ? p.products.map(item => {
          const prod = catalog.prodMap.get(item.id);
          if (!prod) return '';
          const price = prod.price > 0 ? `approx. ₹${prod.price}/pc` : 'price on request';
          const qty = item.qty ? ` | Qty: ${item.qty}` : '';
          return `• ${prod.name} (${price})${qty}`;
        }).filter(Boolean).join('\n')
      : '• General enquiry (no specific product selected)';

    return [
      `Enquiry – ${catalog.meta.company}`,
      `Name: ${who}`,
      `Mobile: ${mobileNorm ? `+91 ${mobileNorm}` : 'Not provided'}`,
      p.email ? `Email: ${p.email}` : null,
      p.company ? `Company: ${p.company}` : null,
      p.city ? `City: ${p.city}` : null,
      `Preferred Contact: ${p.preferredContact}`,
      p.application ? `Application: ${p.application}` : null,
      '',
      'Products:',
      prodLines,
      '',
      `Requirement: ${p.requirement || '(not yet entered)'}`
    ].filter(line => line !== null).join('\n');
  }

  function copyEnquiryText() {
    const txt = formatPlainTextEnquiry();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(
        () => showToast('Enquiry details copied to clipboard.'),
        () => showToast('Copy failed — please call +91 8047635117.')
      );
    } else {
      showToast('Clipboard unavailable — please call +91 8047635117.');
    }
  }

  copyInlineBtn.addEventListener('click', copyEnquiryText);

  function showFallbackAlert(message, isPartialBackup = false) {
    formAlert.hidden = false;
    formAlert.className = `form-alert ${isPartialBackup ? 'partial' : 'error'}`;
    formAlert.innerHTML = `
      <div>${escapeHtml(message)}</div>
      <div class="fallback-actions">
        <a class="btn" href="tel:${escapeHtml(catalog.meta.phone)}">Call ${escapeHtml(catalog.meta.phoneDisplay)}</a>
        <button type="button" class="btn btn-ghost" id="alertCopyBtn">Copy my enquiry</button>
      </div>
    `;
    document.getElementById('alertCopyBtn')?.addEventListener('click', copyEnquiryText);
  }

  function validateClient() {
    clearErrors();
    let firstInvalid = null;

    const mobileOk = normalizeIndianMobile(fMobile.value);
    if (!mobileOk) {
      setFieldError(fMobile, errMobile, 'Enter a valid 10-digit Indian mobile number (optional +91).');
      firstInvalid = firstInvalid || fMobile;
    }

    const emailVal = fEmail.value.trim();
    if (emailVal && !isValidEmail(emailVal)) {
      setFieldError(fEmail, errEmail, 'Enter a valid email address or leave this field blank.');
      firstInvalid = firstInvalid || fEmail;
    }

    const reqLen = fReq.value.trim().length;
    if (reqLen < 10) {
      setFieldError(fReq, errReq, 'Please describe your requirement in at least 10 characters.');
      firstInvalid = firstInvalid || fReq;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!validateClient()) return;

    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');
    const origLabel = submitBtn.textContent;
    submitBtn.textContent = 'Sending…';

    try {
      const payload = buildPayload();
      const res = await fetch('./api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok && data.id) {
        trackEvent('form_submitted');
        if (stageCtrl?.playSubmitConfirmation) {
          await stageCtrl.playSubmitConfirmation();
        }
        form.hidden = true;
        formAlert.hidden = true;
        successRef.textContent = `Reference ID: ${data.id}`;
        successSummary.textContent = formatPlainTextEnquiry();
        successPanel.hidden = false;
        successPanel.focus();
        stageCtrl?.setPausedForSuccess(true);
        return;
      }

      if (data?.fieldErrors) {
        if (data.fieldErrors.mobile) setFieldError(fMobile, errMobile, data.fieldErrors.mobile);
        if (data.fieldErrors.email) setFieldError(fEmail, errEmail, data.fieldErrors.email);
        if (data.fieldErrors.requirement) setFieldError(fReq, errReq, data.fieldErrors.requirement);
      }

      const isBackup = Boolean(data?.backupSaved);
      showFallbackAlert(
        data?.error || 'Could not send enquiry right now. Please call +91 8047635117 or copy your enquiry.',
        isBackup
      );
    } catch {
      showFallbackAlert('Network error while sending enquiry. Please call +91 8047635117 or copy your enquiry.', false);
    } finally {
      isSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.removeAttribute('aria-busy');
      submitBtn.textContent = origLabel;
    }
  });

  newEnquiryBtn?.addEventListener('click', () => {
    successPanel.hidden = true;
    form.hidden = false;
    fReq.value = '';
    updateCounter();
    clearErrors();
    stageCtrl?.setPausedForSuccess(false);
    fMobile.focus();
  });

  renderSelectedChips();
  updateCounter();

  return {
    getSelectedCount: () => selected.size
  };
}
