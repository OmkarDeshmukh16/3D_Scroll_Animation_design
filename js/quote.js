// Shared Quote List persisted in localStorage

const STORAGE_KEY = 'aarush_quote_ids_v1';

export function createQuoteStore(catalog) {
  const listeners = new Set();
  const basket = new Set(loadSavedIds());

  const qb = document.getElementById('qb');
  const qn = document.getElementById('qn');
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function loadSavedIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter(id => catalog.prodMap.has(Number(id))).map(Number)
        : [];
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...basket]));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2400);
  }

  function syncUI() {
    if (qn) qn.textContent = String(basket.size);
    if (qb) qb.classList.toggle('has', basket.size > 0);
  }

  function toggle(productId) {
    const id = Number(productId);
    if (!catalog.prodMap.has(id)) return false;
    const added = !basket.has(id);
    if (added) basket.add(id);
    else basket.delete(id);
    save();
    syncUI();
    listeners.forEach(fn => fn(basket));
    const p = catalog.prodMap.get(id);
    showToast(added ? `Added "${p.name}" to quote list` : `Removed "${p.name}" from quote list`);
    return added;
  }

  function sendQuote() {
    if (!basket.size) return;
    const lines = [...basket].map(id => {
      const p = catalog.prodMap.get(id);
      if (!p) return '';
      return `• ${p.name}${p.price > 0 ? ` (approx. ₹${p.price}/pc)` : ' (price on request)'}`;
    }).filter(Boolean);

    const txt = `Enquiry – ${catalog.meta.company}\n${lines.join('\n')}\n\nQuantity / requirement: `;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(
        () => showToast('Quote list copied. Paste it into the enquiry form.'),
        () => showToast('Opening enquiry form…')
      );
    } else {
      showToast('Opening enquiry form…');
    }
    if (catalog.meta.enquiryUrl.startsWith('http')) {
      window.open(catalog.meta.enquiryUrl, '_blank', 'noopener');
    } else {
      window.location.href = catalog.meta.enquiryUrl;
    }
  }

  function reload() {
    basket.clear();
    loadSavedIds().forEach(id => basket.add(id));
    syncUI();
    listeners.forEach(fn => fn(basket));
  }

  if (qb) {
    qb.addEventListener('click', sendQuote);
  }

  syncUI();

  return {
    has: id => basket.has(Number(id)),
    size: () => basket.size,
    getIds: () => [...basket],
    toggle,
    reload,
    sendQuote,
    showToast,
    subscribe: fn => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
}
