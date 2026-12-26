// Below-the-hero Homepage Sections (#catalog, #about, #contact, #md modal, shared quote list)
import { loadCatalog, escapeHtml, formatPriceHtml } from './catalog-data.js';
import { createQuoteStore } from './quote.js';

const QUOTE_KEY = 'aarush_quote_ids_v1';

const APPLICATIONS = [
  'Injection Moulding', 'CNC Machines', 'HVAC Equipment', 'Conveyors',
  'Lathe Machines', 'Compressors', 'Pharma Equipment', 'Packaging Machines',
  'Food Machinery', 'Textile Machines', 'Refrigerators', 'Kitchen Cabinets',
  'Office Tables', 'Washing Machines', 'Racks & Shelves', 'Display Units'
];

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
  const { categories, categoryCounts, products, catMap, prodMap } = catalog;

  const chipsEl = document.getElementById('chips');
  const searchEl = document.getElementById('q');
  const gridEl = document.getElementById('grid');
  const emptyEl = document.getElementById('empty');
  const mqEl = document.getElementById('mq');
  const mdEl = document.getElementById('md');
  const mboxEl = document.getElementById('mbox');
  const mxEl = document.getElementById('mx');
  const qbEl = document.getElementById('qb');
  const stageEl = document.getElementById('stage');

  let activeCat = 'all';
  let term = '';
  let currentModalId = null;
  let lastFocusBeforeModal = null;

  // Populate applications marquee
  if (mqEl) {
    mqEl.innerHTML = [...APPLICATIONS, ...APPLICATIONS]
      .map(a => `<span>${escapeHtml(a)}</span>`)
      .join('');
  }

  function imgTag(p) {
    if (!p.image) return PLACEHOLDER_SVG;
    return `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" referrerpolicy="no-referrer" data-fallback="1">`;
  }

  // Fallback placeholder for failed remote imimg.com loads
  document.addEventListener('error', e => {
    const img = e.target;
    if (img?.tagName === 'IMG' && img.dataset.fallback === '1') {
      const parent = img.parentElement;
      if (parent) parent.innerHTML = PLACEHOLDER_SVG;
    }
  }, true);

  // Category filter chips
  if (chipsEl) {
    chipsEl.innerHTML =
      `<button type="button" class="chip on" data-c="all">All<em>${products.length}</em></button>` +
      categories
        .map(c => `<button type="button" class="chip" data-c="${escapeHtml(c.id)}">${escapeHtml(c.name)}<em>${categoryCounts[c.id] || 0}</em></button>`)
        .join('');

    chipsEl.addEventListener('click', e => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      activeCat = btn.dataset.c;
      chipsEl.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === btn));
      renderGrid();
    });
  }

  if (searchEl) {
    searchEl.addEventListener('input', e => {
      term = e.target.value.trim().toLowerCase();
      renderGrid();
    });
  }

  // Reveal animation observer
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
    const list = products.filter(p => {
      const matchCat = activeCat === 'all' || p.categoryId === activeCat;
      if (!matchCat) return false;
      if (!term) return true;
      const hay = `${p.name} ${p.categoryName} ${p.specs.map(([k, v]) => `${k} ${v}`).join(' ')} ${p.description}`.toLowerCase();
      return hay.includes(term);
    });

    gridEl.innerHTML = list.map((p, idx) => {
      const inQuote = quoteStore.has(p.id);
      return `
        <article class="card rv" style="--d:${Math.min(idx, 8) * 0.05}s" data-id="${p.id}" tabindex="0">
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

    if (emptyEl) emptyEl.style.display = list.length ? 'none' : 'block';
    observeReveals();
  }

  // 3D tilt & cursor glare on cards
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

  // Detail modal
  function openModal(productId, keepScroll = false) {
    const p = prodMap.get(productId);
    if (!p || !mdEl || !mboxEl) return;
    if (!keepScroll) lastFocusBeforeModal = document.activeElement;
    currentModalId = productId;

    const specsHtml = p.specs.length
      ? p.specs.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v || 'On request')}</td></tr>`).join('')
      : '<tr><td>Specifications</td><td>Specs on request</td></tr>';

    const inQuote = quoteStore.has(p.id);
    mboxEl.innerHTML = `
      <div class="mimg" id="mi">${imgTag(p)}</div>
      <div class="minfo">
        <div class="ccat">${escapeHtml(catMap.get(p.categoryId)?.name || p.categoryId)}</div>
        <h3 id="mdTitle">${escapeHtml(p.name)}</h3>
        <div class="price" style="font-size:24px;margin-bottom:14px">${formatPriceHtml(p)}</div>
        <p>${escapeHtml(p.description)}</p>
        <table class="tbl">${specsHtml}</table>
        <div class="actions">
          <button type="button" class="btn" data-add="${p.id}">${inQuote ? '✓ In quote list' : 'Add to quote list'}</button>
          <a class="btn btn-ghost" href="tel:08047635117">Call +91 8047635117</a>
          <a class="btn btn-ghost" href="./products.html#${escapeHtml(p.slug)}">Full 3D Spec</a>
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
    const idx = products.findIndex(p => p.id === currentModalId);
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    } else if (e.key === 'ArrowRight' && idx !== -1) {
      e.preventDefault();
      openModal(products[(idx + 1) % products.length].id, true);
    } else if (e.key === 'ArrowLeft' && idx !== -1) {
      e.preventDefault();
      openModal(products[(idx + products.length - 1) % products.length].id, true);
    }
  }, true);

  // Keep quote grid/modal in sync with hero & storage updates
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

  // Scroll threshold for header & floating quote pill
  function updatePastState() {
    const heroH = stageEl ? stageEl.offsetHeight : window.innerHeight;
    const past = window.scrollY > Math.max(240, heroH * 0.72);
    document.body.classList.toggle('past', past);
  }

  window.addEventListener('scroll', updatePastState, { passive: true });
  window.addEventListener('resize', updatePastState, { passive: true });
  updatePastState();

  renderGrid();
  observeReveals();
}

initHomeRest().catch(err => console.error('Home sections error:', err));
