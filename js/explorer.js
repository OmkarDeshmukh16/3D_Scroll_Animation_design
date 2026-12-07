// Act 2: Catalog Explorer — 11-category chips, multi-facet filters, 3D tilt cards,
// "Which one do I need?" selector, and Compare Tray with animated bars & spec diff.
import {
  formatPriceHtml,
  formatPriceShort,
  productImageHtml,
  createBrandMarkPlaceholder,
  escapeHtml
} from './catalog-data.js';

const MATERIALS = ['SS', 'MS', 'Nylon / Polyamide', 'Carbon Steel', 'Alloy Steel'];
const THREADS = ['M8', 'M10', 'M24'];
const APPLICATIONS = [
  'Furniture',
  'Refrigerator',
  'CNC / Lathe',
  'Conveyor',
  'HVAC',
  'Pharma',
  'Packaging',
  'Food Machinery',
  'Textile',
  'Concrete Anchoring'
];

export function initExplorer({ catalog, quoteStore, onOpenProduct }) {
  const mount = document.getElementById('explorerMount');
  const compareModal = document.getElementById('compareMd');
  const compareBox = document.getElementById('compareBox');
  const compareCloseBtn = document.getElementById('compareClose');
  const compareTray = document.getElementById('compareTray');

  if (!mount) return null;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReduced = reducedMotion.matches;
  reducedMotion.addEventListener('change', e => { isReduced = e.matches; });

  const state = {
    cat: 'all',
    term: '',
    material: 'all',
    thread: 'all',
    load: 'all',
    sort: 'default',
    appSelect: 'any',
    loadSelect: 'any',
    compareIds: []
  };

  // Render Explorer skeleton
  mount.className = 'explorer-root';
  mount.innerHTML = `
    <section class="selector-panel rv" aria-label="Which one do I need? product selector">
      <div class="selector-head">
        <div>
          <span class="mono-label">QUICK SELECTOR</span>
          <h3>Which one do I need?</h3>
          <p>Pick your application and target load to float matching products to the top.</p>
        </div>
        <button type="button" class="btn btn-ghost selector-reset" id="selReset" hidden>Clear selector</button>
      </div>
      <div class="selector-controls">
        <label class="field">
          <span>Application</span>
          <select id="selApp">
            <option value="any">Any application</option>
            ${APPLICATIONS.map(a => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('')}
          </select>
        </label>
        <label class="field">
          <span>Target Load</span>
          <select id="selLoad">
            <option value="any">Any load capacity</option>
            <option value="100">Light (Up to 100 kg)</option>
            <option value="200">Medium (Up to 200 kg)</option>
            <option value="500">Heavy (Up to 500 kg)</option>
          </select>
        </label>
        <div class="selector-status" id="selStatus" aria-live="polite">
          Showing all ${catalog.products.length} products in catalog order.
        </div>
      </div>
    </section>

    <div class="tools" role="region" aria-label="Catalog filters">
      <div class="chips" id="expChips" role="tablist" aria-label="Product categories"></div>
      <div class="filter-row">
        <input id="expSearch" type="search" placeholder="Search products, M10, nylon…" aria-label="Search products">
        <select id="fltMaterial" aria-label="Filter by material">
          <option value="all">Material: All</option>
          ${MATERIALS.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')}
        </select>
        <select id="fltThread" aria-label="Filter by thread or bolt size">
          <option value="all">Thread: All</option>
          ${THREADS.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
        </select>
        <select id="fltLoad" aria-label="Filter by load capacity">
          <option value="all">Load: All</option>
          <option value="100">Up to 100 kg</option>
          <option value="200">200 kg+</option>
          <option value="500">Up to 500 kg</option>
          <option value="on-request">Load on request</option>
        </select>
        <select id="fltSort" aria-label="Sort products">
          <option value="default">Sort: Listing Order</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
        <button type="button" class="chip clear-filters" id="fltClear" hidden>Reset filters</button>
      </div>
    </div>

    <div class="results-meta" id="expMeta" aria-live="polite"></div>
    <div id="grid"></div>
    <div id="empty" hidden>No products match your filters. Try clearing a filter or searching another term.</div>
  `;

  const chipsEl = document.getElementById('expChips');
  const searchEl = document.getElementById('expSearch');
  const matEl = document.getElementById('fltMaterial');
  const threadEl = document.getElementById('fltThread');
  const loadEl = document.getElementById('fltLoad');
  const sortEl = document.getElementById('fltSort');
  const clearBtn = document.getElementById('fltClear');
  const selAppEl = document.getElementById('selApp');
  const selLoadEl = document.getElementById('selLoad');
  const selResetBtn = document.getElementById('selReset');
  const selStatusEl = document.getElementById('selStatus');
  const metaEl = document.getElementById('expMeta');
  const gridEl = document.getElementById('grid');
  const emptyEl = document.getElementById('empty');

  // Build 11 category filter chips + All
  function renderChips() {
    chipsEl.innerHTML =
      `<button type="button" class="chip ${state.cat === 'all' ? 'on' : ''}" data-c="all" role="tab" aria-selected="${state.cat === 'all'}">All<em>${catalog.products.length}</em></button>` +
      catalog.categories.map(c => {
        const count = catalog.categoryCounts[c.id] || 0;
        const on = state.cat === c.id;
        return `<button type="button" class="chip ${on ? 'on' : ''}" data-c="${escapeHtml(c.id)}" role="tab" aria-selected="${on}">${escapeHtml(c.name)}<em>${count}</em></button>`;
      }).join('');
  }

  // Image error fallback without inline handlers
  mount.addEventListener('error', e => {
    const img = e.target;
    if (img && img.tagName === 'IMG' && img.dataset.fallback === 'brand') {
      img.outerHTML = createBrandMarkPlaceholder();
    }
  }, true);

  // Reveal observer (generous rootMargin so cards near bottom edge reveal cleanly)
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('in');
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.01, rootMargin: '120px 0px' });

  let hasAnimatedOnce = false;
  function observeReveals() {
    mount.querySelectorAll('.rv:not(.in)').forEach(el => {
      const r = el.getBoundingClientRect();
      if (hasAnimatedOnce || r.top < window.innerHeight + 120) {
        el.classList.add('in');
      } else {
        io.observe(el);
      }
    });
    hasAnimatedOnce = true;
  }

  function matchScore(p) {
    const appActive = state.appSelect !== 'any';
    const loadActive = state.loadSelect !== 'any';
    if (!appActive && !loadActive) return { matched: false, score: 0, reason: '' };

    const reasons = [];
    let appMatch = !appActive;
    if (appActive) {
      const hasExact = p.applications.includes(state.appSelect);
      const hasIndustrial = state.appSelect !== 'Furniture' && state.appSelect !== 'Refrigerator' && state.appSelect !== 'Concrete Anchoring' && p.applications.includes('Industrial');
      if (hasExact) {
        appMatch = true;
        reasons.push(state.appSelect);
      } else if (hasIndustrial) {
        appMatch = true;
        reasons.push('Industrial');
      }
    }

    let loadMatch = !loadActive;
    if (loadActive) {
      const targetKg = Number(state.loadSelect);
      if (p.loadKg !== null && p.loadKg >= targetKg) {
        loadMatch = true;
        reasons.push(`Up to ${p.loadKg} kg`);
      }
    }

    const matched = appMatch && loadMatch;
    return {
      matched,
      score: (appMatch ? 2 : 0) + (loadMatch ? 1 : 0),
      reason: matched ? `Matches ${reasons.join(' · ')}` : ''
    };
  }

  function getFilteredList() {
    const term = state.term.toLowerCase();
    const filtered = catalog.products.filter(p => {
      if (state.cat !== 'all' && p.categoryId !== state.cat) return false;
      if (state.material !== 'all' && !p.materials.includes(state.material)) return false;
      if (state.thread !== 'all' && !p.threadSizes.includes(state.thread)) return false;
      if (state.load !== 'all') {
        if (state.load === 'on-request' && p.loadKg !== null) return false;
        if (state.load === '100' && (p.loadKg === null || p.loadKg > 100)) return false;
        if (state.load === '200' && (p.loadKg === null || p.loadKg < 200)) return false;
        if (state.load === '500' && (p.loadKg === null || p.loadKg < 500)) return false;
      }
      if (term) {
        const hay = `${p.name} ${p.categoryName} ${p.description} ${p.specs.map(s => s.join(' ')).join(' ')}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    const selectorActive = state.appSelect !== 'any' || state.loadSelect !== 'any';
    const withScore = filtered.map(p => ({ p, match: matchScore(p) }));

    withScore.sort((a, b) => {
      if (selectorActive && a.match.matched !== b.match.matched) {
        return a.match.matched ? -1 : 1;
      }
      if (state.sort === 'price-asc') {
        const pa = a.p.price > 0 ? a.p.price : Number.MAX_SAFE_INTEGER;
        const pb = b.p.price > 0 ? b.p.price : Number.MAX_SAFE_INTEGER;
        return pa - pb || a.p.id - b.p.id;
      }
      if (state.sort === 'price-desc') {
        return b.p.price - a.p.price || a.p.id - b.p.id;
      }
      return a.p.id - b.p.id;
    });

    return withScore;
  }

  function renderGrid() {
    const items = getFilteredList();
    const selectorActive = state.appSelect !== 'any' || state.loadSelect !== 'any';
    const hasFilter = state.cat !== 'all' || state.term || state.material !== 'all' || state.thread !== 'all' || state.load !== 'all' || state.sort !== 'default';
    clearBtn.hidden = !hasFilter;
    selResetBtn.hidden = !selectorActive;

    const matchCount = items.filter(x => x.match.matched).length;
    if (selectorActive) {
      selStatusEl.textContent = matchCount
        ? `${matchCount} matching product${matchCount === 1 ? '' : 's'} floated to the top.`
        : 'No exact specs match that combination — showing remaining products.';
    } else {
      selStatusEl.textContent = `Showing all ${catalog.products.length} products in catalog order.`;
    }

    metaEl.textContent = `Showing ${items.length} of ${catalog.products.length} products`;

    gridEl.innerHTML = items.map(({ p, match }, idx) => {
      const inQuote = quoteStore.has(p.id);
      const inCompare = state.compareIds.includes(p.id);
      const quickSpec = p.isThinData
        ? '<span class="thin-badge">Specs on request</span>'
        : p.specs.slice(0, 2).map(([k, v]) => `<span><b>${escapeHtml(k)}:</b> ${escapeHtml(v)}</span>`).join('');

      return `
        <article class="card rv ${match.matched ? 'best-match' : ''} ${selectorActive && !match.matched ? 'dim-match' : ''}"
          style="--d:${Math.min(idx, 8) * 0.045}s" data-k="${p.id}" tabindex="0" aria-label="${escapeHtml(p.name)}">
          <div class="pimg">
            ${productImageHtml(p, 'lazy')}
            ${match.matched ? `<span class="match-tag">${escapeHtml(match.reason)}</span>` : ''}
          </div>
          <div class="cbody">
            <div class="ccat">${escapeHtml(p.categoryName)}</div>
            <h3 class="cname">${escapeHtml(p.name)}</h3>
            <div class="cspecs">${quickSpec}</div>
            <div class="crow">
              <span class="price">${formatPriceHtml(p)}</span>
              <div class="card-btns">
                <button type="button" class="cmp-btn ${inCompare ? 'on' : ''}" data-cmp="${p.id}" aria-pressed="${inCompare}" title="Compare up to 3 products">
                  ${inCompare ? '✓ Compare' : 'Compare'}
                </button>
                <button type="button" class="add ${inQuote ? 'on' : ''}" data-add="${p.id}" aria-pressed="${inQuote}" aria-label="${inQuote ? 'Remove from quote list' : 'Add to quote list'}">
                  ${inQuote ? '✓' : '+'}
                </button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');

    emptyEl.hidden = items.length > 0;
    observeReveals();
  }

  // Compare tray & modal
  function toggleCompare(id) {
    const idx = state.compareIds.indexOf(id);
    if (idx >= 0) {
      state.compareIds.splice(idx, 1);
    } else {
      if (state.compareIds.length >= 3) {
        quoteStore.showToast('Compare supports up to 3 products at once.');
        return;
      }
      state.compareIds.push(id);
    }
    renderCompareTray();
    renderGrid();
  }

  function renderCompareTray() {
    if (!compareTray) return;
    if (!state.compareIds.length) {
      compareTray.hidden = true;
      compareTray.innerHTML = '';
      document.body.classList.remove('has-compare');
      return;
    }
    compareTray.hidden = false;
    document.body.classList.add('has-compare');
    const items = state.compareIds.map(id => catalog.prodMap.get(id)).filter(Boolean);
    compareTray.innerHTML = `
      <div class="tray-items">
        <span class="mono-label">COMPARE (${items.length}/3)</span>
        ${items.map(p => `
          <span class="tray-chip">
            ${escapeHtml(p.name)}
            <button type="button" data-rm-cmp="${p.id}" aria-label="Remove ${escapeHtml(p.name)} from compare">×</button>
          </span>
        `).join('')}
      </div>
      <div class="tray-actions">
        <button type="button" class="btn" id="openCompareBtn">${items.length < 2 ? 'Preview Compare' : `Compare ${items.length} Side-by-Side`}</button>
        <button type="button" class="btn btn-ghost" id="clearCompareBtn">Clear</button>
      </div>
    `;
  }

  let lastFocusedEl = null;
  let diffOnly = false;

  function openCompareModal() {
    if (!compareModal || !compareBox) return;
    const items = state.compareIds.map(id => catalog.prodMap.get(id)).filter(Boolean);
    if (!items.length) return;

    lastFocusedEl = document.activeElement;
    renderCompareBody(items);
    compareModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    compareCloseBtn?.focus();
  }

  function closeCompareModal() {
    if (!compareModal) return;
    compareModal.classList.remove('open');
    document.body.style.overflow = '';
    lastFocusedEl?.focus();
  }

  function renderCompareBody(items) {
    const loads = items.map(p => p.loadKg).filter(v => v !== null);
    const maxLoad = loads.length ? Math.max(...loads) : 0;
    const dias = items.map(p => p.baseDiameterMm).filter(v => v !== null);
    const maxDia = dias.length ? Math.max(...dias) : 0;

    // Collect union of spec keys in order
    const specKeys = [];
    items.forEach(p => {
      p.specs.forEach(([k]) => {
        if (!specKeys.includes(k)) specKeys.push(k);
      });
    });

    const getSpecVal = (p, key) => p.specs.find(([k]) => k === key)?.[1] || 'On request';

    const rowsHtml = specKeys.map(key => {
      const vals = items.map(p => getSpecVal(p, key));
      const differs = new Set(vals).size > 1;
      if (diffOnly && !differs) return '';
      return `
        <tr class="${differs ? 'diff-row' : ''}">
          <td>${escapeHtml(key)}${differs ? ' <span class="diff-dot" title="Differs across compared items">diff</span>' : ''}</td>
          ${vals.map(v => `<td>${escapeHtml(v)}</td>`).join('')}
        </tr>
      `;
    }).join('');

    compareBox.innerHTML = `
      <div class="cmp-head">
        <div>
          <span class="mono-label">SIDE-BY-SIDE COMPARISON</span>
          <h3 id="compareTitle">Comparing ${items.length} Product${items.length === 1 ? '' : 's'}</h3>
        </div>
        <label class="diff-toggle">
          <input type="checkbox" id="diffOnlyChk" ${diffOnly ? 'checked' : ''}>
          <span>Highlight differences only</span>
        </label>
      </div>

      <div class="cmp-cols" style="grid-template-columns: repeat(${items.length}, minmax(0, 1fr))">
        ${items.map(p => `
          <div class="cmp-card">
            <div class="cmp-img">${productImageHtml(p, 'eager')}</div>
            <div class="ccat">${escapeHtml(p.categoryName)}</div>
            <h4>${escapeHtml(p.name)}</h4>
            <div class="price">${formatPriceHtml(p)}</div>
            <div class="cmp-actions">
              <button type="button" class="btn btn-ghost cmp-open" data-open-id="${p.id}">Open Detail</button>
              <button type="button" class="btn cmp-add" data-add="${p.id}">${quoteStore.has(p.id) ? '✓ In Quote' : '+ Quote'}</button>
            </div>
          </div>
        `).join('')}
      </div>

      ${(maxLoad > 0 || maxDia > 0) ? `
        <div class="cmp-bars">
          ${maxLoad > 0 ? `
            <div class="bar-group">
              <span class="mono-label">LOAD CAPACITY COMPARISON (KG)</span>
              ${items.map(p => {
                const pct = p.loadKg !== null ? Math.round((p.loadKg / maxLoad) * 100) : 0;
                return `
                  <div class="bar-row">
                    <span class="bar-name">${escapeHtml(p.name)}</span>
                    <div class="bar-track"><div class="bar-fill" style="--w:${pct}%"></div></div>
                    <span class="bar-val">${p.loadKg !== null ? `${p.loadKg} kg` : 'On request'}</span>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
          ${maxDia > 0 ? `
            <div class="bar-group">
              <span class="mono-label">BASE / OUTER DIAMETER COMPARISON (MM)</span>
              ${items.map(p => {
                const pct = p.baseDiameterMm !== null ? Math.round((p.baseDiameterMm / maxDia) * 100) : 0;
                return `
                  <div class="bar-row">
                    <span class="bar-name">${escapeHtml(p.name)}</span>
                    <div class="bar-track"><div class="bar-fill alt" style="--w:${pct}%"></div></div>
                    <span class="bar-val">${p.baseDiameterMm !== null ? `${p.baseDiameterMm} mm` : 'On request'}</span>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <table class="tbl cmp-tbl">
        <thead>
          <tr>
            <th>Specification</th>
            ${items.map(p => `<th>${escapeHtml(p.name)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          <tr class="${new Set(items.map(p => p.price)).size > 1 ? 'diff-row' : ''}">
            <td>Approx. Price</td>
            ${items.map(p => `<td>${escapeHtml(formatPriceShort(p))}</td>`).join('')}
          </tr>
          ${rowsHtml || '<tr><td colspan="4">All listed specifications match.</td></tr>'}
        </tbody>
      </table>
    `;

    // Animate bars after paint
    requestAnimationFrame(() => {
      compareBox.querySelectorAll('.bar-fill').forEach(el => el.classList.add('go'));
    });
  }

  // Events
  chipsEl.addEventListener('click', e => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    state.cat = btn.dataset.c;
    renderChips();
    renderGrid();
  });

  searchEl.addEventListener('input', e => {
    state.term = e.target.value.trim();
    renderGrid();
  });
  matEl.addEventListener('change', e => { state.material = e.target.value; renderGrid(); });
  threadEl.addEventListener('change', e => { state.thread = e.target.value; renderGrid(); });
  loadEl.addEventListener('change', e => { state.load = e.target.value; renderGrid(); });
  sortEl.addEventListener('change', e => { state.sort = e.target.value; renderGrid(); });

  clearBtn.addEventListener('click', () => {
    state.cat = 'all';
    state.term = '';
    state.material = 'all';
    state.thread = 'all';
    state.load = 'all';
    state.sort = 'default';
    searchEl.value = '';
    matEl.value = 'all';
    threadEl.value = 'all';
    loadEl.value = 'all';
    sortEl.value = 'default';
    renderChips();
    renderGrid();
  });

  selAppEl.addEventListener('change', e => { state.appSelect = e.target.value; renderGrid(); });
  selLoadEl.addEventListener('change', e => { state.loadSelect = e.target.value; renderGrid(); });
  selResetBtn.addEventListener('click', () => {
    state.appSelect = 'any';
    state.loadSelect = 'any';
    selAppEl.value = 'any';
    selLoadEl.value = 'any';
    renderGrid();
  });

  // Card 3D tilt + glare (desktop non-reduced-motion only)
  gridEl.addEventListener('pointermove', e => {
    if (isReduced || innerWidth < 800 || e.pointerType === 'touch') return;
    const c = e.target.closest('.card');
    if (!c) return;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    c.style.transitionDelay = '0s';
    c.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 14}deg) translateZ(14px)`;
    c.style.setProperty('--mx', `${x * 100}%`);
    c.style.setProperty('--my', `${y * 100}%`);
  });

  gridEl.addEventListener('pointerout', e => {
    const c = e.target.closest('.card');
    if (c && !c.contains(e.relatedTarget)) {
      c.style.transform = '';
    }
  });

  gridEl.addEventListener('click', e => {
    const addBtn = e.target.closest('[data-add]');
    if (addBtn) {
      e.stopPropagation();
      quoteStore.toggle(Number(addBtn.dataset.add));
      return;
    }
    const cmpBtn = e.target.closest('[data-cmp]');
    if (cmpBtn) {
      e.stopPropagation();
      toggleCompare(Number(cmpBtn.dataset.cmp));
      return;
    }
    const card = e.target.closest('.card');
    if (card) {
      onOpenProduct?.(Number(card.dataset.k));
    }
  });

  gridEl.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target.closest('button')) return;
      const card = e.target.closest('.card');
      if (card) {
        e.preventDefault();
        onOpenProduct?.(Number(card.dataset.k));
      }
    }
  });

  compareTray?.addEventListener('click', e => {
    const rm = e.target.closest('[data-rm-cmp]');
    if (rm) {
      toggleCompare(Number(rm.dataset.rmCmp));
      return;
    }
    if (e.target.id === 'clearCompareBtn') {
      state.compareIds = [];
      renderCompareTray();
      renderGrid();
      return;
    }
    if (e.target.id === 'openCompareBtn') {
      openCompareModal();
    }
  });

  compareCloseBtn?.addEventListener('click', closeCompareModal);
  compareModal?.addEventListener('click', e => {
    if (e.target === compareModal) {
      closeCompareModal();
      return;
    }
    const add = e.target.closest('[data-add]');
    if (add) {
      quoteStore.toggle(Number(add.dataset.add));
      renderCompareBody(state.compareIds.map(id => catalog.prodMap.get(id)).filter(Boolean));
      return;
    }
    const open = e.target.closest('[data-open-id]');
    if (open) {
      const id = Number(open.dataset.openId);
      closeCompareModal();
      onOpenProduct?.(id);
    }
  });

  compareModal?.addEventListener('change', e => {
    if (e.target.id === 'diffOnlyChk') {
      diffOnly = e.target.checked;
      renderCompareBody(state.compareIds.map(id => catalog.prodMap.get(id)).filter(Boolean));
    }
  });

  window.addEventListener('keydown', e => {
    if (compareModal?.classList.contains('open')) {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        closeCompareModal();
      } else if (e.key === 'Tab') {
        const focusables = [...compareModal.querySelectorAll('button, input, [href], [tabindex]:not([tabindex="-1"])')].filter(el => !el.disabled);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  }, true);

  quoteStore.subscribe(() => {
    renderGrid();
  });

  renderChips();
  renderGrid();
  renderCompareTray();

  return {
    filterCategory: catId => {
      state.cat = catId || 'all';
      renderChips();
      renderGrid();
    }
  };
}
