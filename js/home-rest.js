// Below-the-hero Homepage Featured Selection (6 curated products + detail modal + shared quote sync)
import { loadCatalog, escapeHtml, formatPriceHtml } from './catalog-data.js';
import { createQuoteStore } from './quote.js';
import { mountReviewsMarquee } from './reviews-data.js';

const QUOTE_KEY = 'aarush_quote_ids_v1';
const FEATURED_IDS = [1, 3, 6, 14, 18, 26];

const PLACEHOLDER_SVG = `
  <div class="ph">
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 3v9m-3-7h6m-3 7l-5 3.5h10L12 12zM4 18.5h16a1.5 1.5 0 010 3H4a1.5 1.5 0 010-3z"
        stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </div>`;

async function initHomeRest() {
  const catalog = await loadCatalog({ skipSEO: true });
  const quoteStore = createQuoteStore(catalog);
  const { catMap, prodMap } = catalog;

  const featuredProducts = FEATURED_IDS.map(id => prodMap.get(id)).filter(Boolean);

  const gridEl = document.getElementById('grid');
  const mdEl = document.getElementById('md');
  const mboxEl = document.getElementById('mbox');
  const mxEl = document.getElementById('mx');
  const stageEl = document.getElementById('stage');

  let currentModalId = null;
  let lastFocusBeforeModal = null;

  function imgTag(p) {
    if (!p.image) return PLACEHOLDER_SVG;
    return `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" referrerpolicy="no-referrer" data-fallback="1">`;
  }

  document.addEventListener('error', e => {
    const img = e.target;
    if (img?.tagName === 'IMG' && img.dataset.fallback === '1') {
      const parent = img.parentElement;
      if (parent) parent.innerHTML = PLACEHOLDER_SVG;
    }
  }, true);

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  function observeReveals() {
    document.querySelectorAll('#rest .rv:not(.in)').forEach(el => io.observe(el));
  }

  function renderGrid() {
    if (!gridEl) return;
    gridEl.innerHTML = featuredProducts.map((p, idx) => {
      const inQuote = quoteStore.has(p.id);
      return `
        <article class="card rv" style="--d:${Math.min(idx, 6) * 0.05}s" data-id="${p.id}" tabindex="0">
          <div class="pimg">${imgTag(p)}</div>
          <div class="cbody">
            <div class="ccat">${escapeHtml(p.categoryName)}</div>
            <div class="cname">${escapeHtml(p.name)}</div>
            <div class="crow">
              <span class="price">${formatPriceHtml(p)}</span>
              <button type="button" class="add ${inQuote ? 'on' : ''}" data-add="${p.id}" aria-label="${inQuote ? 'Remove from' : 'Add to'} quote list: ${escapeHtml(p.name)}">${inQuote ? '✓' : '+'}</button>
            </div>
          </div>
        </article>`;
    }).join('');
    observeReveals();
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (gridEl && !reducedMotion) {
    gridEl.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const card = e.target.closest('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.transitionDelay = '0s';
      card.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 14}deg) translateZ(14px)`;
      card.style.setProperty('--mx', `${x * 100}%`);
      card.style.setProperty('--my', `${y * 100}%`);
    });

    gridEl.addEventListener('pointerout', e => {
      const card = e.target.closest('.card');
      if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
    });
  }

  function toggleQuoteWithNotify(id) {
    quoteStore.toggle(id);
    window.dispatchEvent(new CustomEvent('aarush:quote-change', {
      detail: { source: 'rest', ids: quoteStore.getIds() }
    }));
  }

  if (gridEl) {
    gridEl.addEventListener('click', e => {
      const addBtn = e.target.closest('[data-add]');
      if (addBtn) {
        e.stopPropagation();
        toggleQuoteWithNotify(Number(addBtn.dataset.add));
        return;
      }
      const card = e.target.closest('.card');
      if (card) openModal(Number(card.dataset.id));
    });

    gridEl.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('.card');
        if (card && e.target === card) {
          e.preventDefault();
          openModal(Number(card.dataset.id));
        }
      }
    });
  }

  function openModal(productId, keepScroll = false) {
    const p = prodMap.get(productId);
    if (!p || !mdEl || !mboxEl) return;
    if (!keepScroll) lastFocusBeforeModal = document.activeElement;
    currentModalId = productId;

    const specsHtml = p.specs.length
      ? p.specs.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v || 'On request')}</td></tr>`).join('')
      : '<tr><td>Specifications</td><td>Specs on request</td></tr>';

    const gallery = p.gallery?.length ? p.gallery : (p.image ? [p.image] : []);
    const thumbsHtml = gallery.length > 1
      ? `<div class="mthumbs">${gallery.map((src, i) => `
          <button type="button" class="mthumb ${i === 0 ? 'on' : ''}" data-thumb="${escapeHtml(src)}" aria-label="View image ${i + 1}">
            <img src="${escapeHtml(src)}" alt="" referrerpolicy="no-referrer" data-fallback="1">
          </button>
        `).join('')}</div>`
      : '';

    const inQuote = quoteStore.has(p.id);
    mboxEl.innerHTML = `
      <div class="mimg-wrap">
        <div class="mimg" id="mi">${imgTag(p)}</div>
        ${thumbsHtml}
      </div>
      <div class="minfo">
        <div class="ccat">${escapeHtml(catMap.get(p.categoryId)?.name || p.categoryId)}</div>
        <h3 id="mdTitle">${escapeHtml(p.name)}</h3>
        <div class="price" style="font-size:24px;margin-bottom:14px">${formatPriceHtml(p)}</div>
        <p>${escapeHtml(p.description)}</p>
        <table class="tbl">${specsHtml}</table>
        <div class="actions">
          <button type="button" class="btn" data-add="${p.id}">${inQuote ? '✓ In quote list' : 'Add to quote list'}</button>
          <a class="btn btn-ghost" href="tel:08047635117">Call +91 8047635117</a>
          <a class="btn btn-ghost" href="./all-products.html#product=${escapeHtml(p.slug)}">Full Specs &amp; 3D</a>
        </div>
      </div>`;

    mdEl.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (!keepScroll && mxEl) mxEl.focus();
  }

  function closeModal() {
    if (!mdEl || !mdEl.classList.contains('open')) return;
    mdEl.classList.remove('open');
    document.body.style.overflow = '';
    currentModalId = null;
    lastFocusBeforeModal?.focus();
  }

  if (mxEl) mxEl.addEventListener('click', closeModal);
  if (mdEl) {
    mdEl.addEventListener('click', e => {
      if (e.target === mdEl) {
        closeModal();
        return;
      }
      const thumb = e.target.closest('.mthumb');
      if (thumb) {
        const mi = document.getElementById('mi');
        const p = prodMap.get(currentModalId);
        if (mi && p) {
          mi.innerHTML = `<img src="${escapeHtml(thumb.dataset.thumb)}" alt="${escapeHtml(p.name)}" referrerpolicy="no-referrer" data-fallback="1">`;
          mboxEl.querySelectorAll('.mthumb').forEach(t => t.classList.toggle('on', t === thumb));
        }
        return;
      }
      const addBtn = e.target.closest('[data-add]');
      if (addBtn) toggleQuoteWithNotify(Number(addBtn.dataset.add));
    });

    if (!reducedMotion) {
      mdEl.addEventListener('pointermove', e => {
        const img = e.target.closest('#mi img');
        if (!img || e.pointerType === 'touch') return;
        const r = img.getBoundingClientRect();
        img.style.transform = `perspective(700px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 22}deg) rotateX(${(0.5 - (e.clientY - r.top) / r.height) * 22}deg)`;
      });
    }
  }

  window.addEventListener('keydown', e => {
    if (!mdEl?.classList.contains('open')) return;
    const idx = featuredProducts.findIndex(p => p.id === currentModalId);
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    } else if (e.key === 'ArrowRight' && idx !== -1) {
      e.preventDefault();
      openModal(featuredProducts[(idx + 1) % featuredProducts.length].id, true);
    } else if (e.key === 'ArrowLeft' && idx !== -1) {
      e.preventDefault();
      openModal(featuredProducts[(idx + featuredProducts.length - 1) % featuredProducts.length].id, true);
    }
  }, true);

  quoteStore.subscribe(() => {
    renderGrid();
    if (currentModalId !== null && mdEl?.classList.contains('open')) {
      openModal(currentModalId, true);
    }
  });

  window.addEventListener('aarush:quote-change', e => {
    if (e.detail?.source === 'rest') return;
    quoteStore.reload();
  });

  window.addEventListener('storage', e => {
    if (e.key === QUOTE_KEY) quoteStore.reload();
  });

  function updatePastState() {
    const heroH = stageEl ? stageEl.offsetHeight : window.innerHeight;
    const past = window.scrollY > Math.max(240, heroH * 0.72);
    document.body.classList.toggle('past', past);
  }

  window.addEventListener('scroll', updatePastState, { passive: true });
  window.addEventListener('resize', updatePastState, { passive: true });
  updatePastState();

  mountReviewsMarquee(document.getElementById('reviewsTrack'));
  renderGrid();
  observeReveals();
}

initHomeRest().catch(err => console.error('Home featured sections error:', err));
