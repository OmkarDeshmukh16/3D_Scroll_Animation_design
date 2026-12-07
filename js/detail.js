// Act 3: Full-screen Product Detail Overlay
// Reuses the shared WebGL stage canvas (#c) inside .detail-3d-slot via gl.viewport/gl.scissor.
import {
  formatPriceHtml,
  createBrandMarkPlaceholder,
  escapeHtml
} from './catalog-data.js';

export function initDetailModal({ catalog, engine, quoteStore, tourCtrl }) {
  const md = document.getElementById('md');
  const mbox = document.getElementById('mbox');
  const mx = document.getElementById('mx');
  if (!md || !mbox || !mx) return null;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReduced = reducedMotion.matches;
  reducedMotion.addEventListener('change', e => { isReduced = e.matches; });

  let currentId = null;
  let lastFocused = null;
  let detailRaf = null;
  let exploded = false;
  let yaw = 0.55;
  let pitch = 0.32;
  let targetYaw = 0.55;
  let targetPitch = 0.32;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function buildScaleVisualizer(p) {
    const hasDia = p.baseDiameterMm !== null;
    const hasHeight = p.heightMm !== null;
    if (!hasDia && !hasHeight) return '';

    const dia = p.baseDiameterMm;
    const h = p.heightMm;
    const useHandRef = (h && h > 80) || (dia && dia > 70);
    const refLabel = useHandRef ? '180 mm adult hand span' : '27 mm ₹10 coin';
    const refMm = useHandRef ? 180 : 27;

    // Fit dimensions cleanly into SVG viewBox (320 x 110)
    const maxDim = Math.max(dia || 0, h || 0, refMm);
    const scale = 68 / maxDim; // px per mm

    const refPx = refMm * scale;
    const prodW = (dia || 30) * scale;
    const prodH = h ? Math.max(12, h * scale) : Math.max(16, (dia || 30) * 0.65 * scale);

    const dimsText = [
      hasDia ? `Dia: ${dia} mm` : null,
      hasHeight ? `Height / Len: ${h} mm` : null
    ].filter(Boolean).join(' · ');

    return `
      <div class="scale-box">
        <div class="scale-head">
          <span class="mono-label">SCALE VISUALIZER</span>
          <span>${escapeHtml(dimsText)}</span>
        </div>
        <svg class="scale-svg" viewBox="0 0 320 106" role="img" aria-label="Scale comparison: ${escapeHtml(dimsText)} compared to ${escapeHtml(refLabel)}">
          <line x1="12" y1="84" x2="308" y2="84" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3" />
          ${useHandRef ? `
            <g transform="translate(30, ${84 - refPx})">
              <rect x="0" y="0" width="28" height="${refPx.toFixed(1)}" rx="10" fill="none" stroke="rgba(182,192,207,0.55)" stroke-width="1.5" stroke-dasharray="4 3"/>
              <text x="14" y="${(refPx + 14).toFixed(1)}" fill="#9aa7ba" font-size="9.5" font-family="JetBrains Mono, monospace" text-anchor="middle">Hand 180mm</text>
            </g>
          ` : `
            <g transform="translate(52, ${84 - refPx * 0.5})">
              <circle cx="0" cy="0" r="${(refPx * 0.5).toFixed(1)}" fill="rgba(255,255,255,0.06)" stroke="rgba(182,192,207,0.65)" stroke-width="1.5" stroke-dasharray="3 2"/>
              <text x="0" y="${(refPx * 0.5 + 14).toFixed(1)}" fill="#9aa7ba" font-size="9.5" font-family="JetBrains Mono, monospace" text-anchor="middle">Coin 27mm</text>
            </g>
          `}
          <g transform="translate(188, ${84 - prodH})">
            <rect x="${(-prodW * 0.5).toFixed(1)}" y="0" width="${prodW.toFixed(1)}" height="${prodH.toFixed(1)}" rx="4" fill="rgba(255,122,26,0.22)" stroke="#ff7a1a" stroke-width="1.8"/>
            <text x="0" y="${(prodH + 14).toFixed(1)}" fill="#ffb067" font-size="9.5" font-family="JetBrains Mono, monospace" text-anchor="middle">${escapeHtml(p.name.length > 20 ? p.name.slice(0, 19) + '…' : p.name)}</text>
          </g>
        </svg>
      </div>
    `;
  }

  function renderDetail(p, keepScroll = false) {
    const gallery = p.gallery?.length ? p.gallery : (p.image ? [p.image] : []);
    const canExplode = p.model === 0 || p.model === 1;
    const inQuote = quoteStore.has(p.id);
    const prevIdx = (p.id - 1 + catalog.products.length) % catalog.products.length;
    const nextIdx = (p.id + 1) % catalog.products.length;

    const mainImgHtml = gallery.length
      ? `<img id="mdMainImg" src="${escapeHtml(gallery[0])}" alt="${escapeHtml(p.name)} — ${escapeHtml(p.categoryName)}" referrerpolicy="no-referrer" data-fallback="brand">`
      : createBrandMarkPlaceholder();

    const thumbsHtml = gallery.length
      ? `<div class="mthumbs">${gallery.map((src, i) => `
          <button type="button" class="mthumb ${i === 0 ? 'on' : ''}" data-thumb="${escapeHtml(src)}" aria-label="View image ${i + 1}">
            <img src="${escapeHtml(src)}" alt="" referrerpolicy="no-referrer" data-fallback="brand">
          </button>
        `).join('')}</div>`
      : '';

    const specsRows = p.specs.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v || 'On request')}</td></tr>`).join('');

    mbox.innerHTML = `
      <div class="mleft">
        <div class="mleft-panel">
          <div class="mimg" id="mdPhotoBox">${mainImgHtml}</div>
          ${thumbsHtml}
        </div>
        <div class="detail-3d-wrap">
          <div class="detail-3d-slot" id="detail3dSlot" aria-label="Interactive 3D SDF preview — drag to rotate">
            ${engine.webglFailed ? '<div class="detail-3d-fallback">3D preview unavailable in this browser.</div>' : ''}
          </div>
          <div class="detail-3d-bar">
            <span>Live 3D SDF · Drag to orbit</span>
            <div class="detail-3d-btns">
              ${canExplode ? `<button type="button" class="mini-pill ${exploded ? 'on' : ''}" id="explodeBtn">${exploded ? 'Assemble' : 'Explode'}</button>` : ''}
              <button type="button" class="mini-pill" id="reset3dBtn">Reset</button>
            </div>
          </div>
        </div>
        ${(() => {
          const scaleHtml = buildScaleVisualizer(p);
          return scaleHtml ? `<div class="mleft-bottom">${scaleHtml}</div>` : '';
        })()}
      </div>

      <div class="minfo">
        <div class="minfo-top">
          <div class="ccat">${escapeHtml(p.categoryName)}</div>
          <div class="nav-pair">
            <button type="button" class="mini-pill" id="prevProdBtn" data-nav="${prevIdx}" aria-label="Previous product">← Prev</button>
            <button type="button" class="mini-pill" id="nextProdBtn" data-nav="${nextIdx}" aria-label="Next product">Next →</button>
          </div>
        </div>
        <h3 id="mdTitle">${escapeHtml(p.name)}</h3>
        <div class="mprice-row">
          <span class="mprice">${formatPriceHtml(p)}</span>
          <span class="moq-pill">${p.moq !== null ? `MOQ: ${p.moq} pcs` : 'MOQ: On request'}</span>
        </div>
        <p>${escapeHtml(p.description)}</p>
        ${p.isThinData ? `
          <div class="thin-notice">
            <strong>Specs on request:</strong> Full dimensions, thread sizes, and load ratings for this item are provided on enquiry.
          </div>
        ` : ''}
        <table class="tbl">${specsRows}</table>
        <div class="mactions">
          <button type="button" class="btn" id="mdQuoteBtn" data-quote-toggle="${p.id}">
            ${inQuote ? '✓ In quote list' : 'Add to quote list'}
          </button>
          <a class="btn btn-ghost" href="tel:${escapeHtml(catalog.meta.phone)}">Call ${escapeHtml(catalog.meta.phoneDisplay)}</a>
          <a class="btn btn-ghost" href="${escapeHtml(catalog.meta.enquiryUrl)}" target="_blank" rel="noopener">Enquire</a>
        </div>
      </div>
    `;

    if (!keepScroll) mbox.scrollTop = 0;
  }

  function startDetailLoop() {
    stopDetailLoop();
    if (engine.webglFailed || currentId === null) return;

    const p = catalog.prodMap.get(currentId);
    if (!p) return;

    let currentEx = exploded ? 1 : 0;

    const tick = () => {
      detailRaf = null;
      if (!md.classList.contains('open') || document.hidden) return;
      const slot = document.getElementById('detail3dSlot');
      if (!slot) return;

      const rect = slot.getBoundingClientRect();
      const mboxRect = mbox.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) {
        const targetEx = (p.model < 2 && exploded) ? 1.0 : 0.0;
        if (isReduced) {
          yaw = targetYaw;
          pitch = targetPitch;
          currentEx = targetEx;
        } else {
          yaw += (targetYaw - yaw) * 0.16;
          pitch += (targetPitch - pitch) * 0.16;
          currentEx += (targetEx - currentEx) * 0.14;
        }

        const tNow = isReduced ? 0 : performance.now() / 1000;
        const sway = isReduced ? 0 : Math.sin(tNow * 0.7) * 0.12;
        const baseDist = p.model === 2 ? 15.2 : (p.model === 3 ? 11.8 : 13.4 + currentEx * 3.8);

        engine.resize(dragging ? 0.78 : 1.0);
        engine.renderStage({
          model: p.model,
          yaw: yaw + sway,
          pitch,
          dist: baseDist,
          aa: dragging ? 1 : 2,
          ex: currentEx,
          offX: 0,
          offY: 0.02,
          time: tNow,
          viewport: {
            x: rect.left,
            y: rect.top,
            w: rect.width,
            h: rect.height
          },
          clipRect: mboxRect
        });
      }

      if (!isReduced) {
        detailRaf = requestAnimationFrame(tick);
      }
    };

    detailRaf = requestAnimationFrame(tick);
  }

  function stopDetailLoop() {
    if (detailRaf) {
      cancelAnimationFrame(detailRaf);
      detailRaf = null;
    }
  }

  function openById(id, { updateHash = true, keepPose = false } = {}) {
    const p = catalog.prodMap.get(Number(id));
    if (!p) return;

    const alreadyOpen = md.classList.contains('open');
    if (!alreadyOpen) {
      lastFocused = document.activeElement;
      tourCtrl?.pauseForDetail(true);
      document.body.classList.add('detail-open');
      document.body.style.overflow = 'hidden';
      md.classList.add('open');
    }

    currentId = p.id;
    if (!keepPose) {
      exploded = false;
      yaw = 0.55;
      pitch = 0.32;
      targetYaw = 0.55;
      targetPitch = 0.32;
    }

    renderDetail(p, alreadyOpen);
    startDetailLoop();

    if (updateHash) {
      const targetHash = `#product=${p.slug}`;
      if (location.hash !== targetHash) {
        history.pushState({ productId: p.id }, '', targetHash);
      }
    }

    if (!alreadyOpen) {
      mx.focus();
    }
  }

  function close({ updateHash = true } = {}) {
    if (!md.classList.contains('open')) return;
    stopDetailLoop();
    md.classList.remove('open');
    document.body.classList.remove('detail-open');
    document.body.style.overflow = '';
    currentId = null;

    if (updateHash && (location.hash.startsWith('#product=') || catalog.slugMap.has(location.hash.slice(1)))) {
      history.pushState(null, '', location.pathname + location.search);
    }

    tourCtrl?.pauseForDetail(false);
    lastFocused?.focus();
  }

  // Fallback for broken imimg.com photos inside modal
  mbox.addEventListener('error', e => {
    const img = e.target;
    if (img && img.tagName === 'IMG' && img.dataset.fallback === 'brand') {
      img.outerHTML = createBrandMarkPlaceholder();
    }
  }, true);

  // Pointer tilt on photo
  mbox.addEventListener('pointermove', e => {
    if (isReduced || innerWidth < 800 || e.pointerType === 'touch') return;
    const img = e.target.closest('#mdPhotoBox img');
    if (!img) return;
    const r = img.getBoundingClientRect();
    const rx = ((e.clientX - r.left) / r.width - 0.5) * 20;
    const ry = (0.5 - (e.clientY - r.top) / r.height) * 20;
    img.style.transform = `perspective(700px) rotateY(${rx}deg) rotateX(${ry}deg)`;
  });

  mbox.addEventListener('pointerout', e => {
    const img = e.target.closest('#mdPhotoBox img');
    if (img) img.style.transform = '';
  });

  // 3D slot orbit drag
  mbox.addEventListener('pointerdown', e => {
    const slot = e.target.closest('#detail3dSlot');
    if (!slot) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    slot.setPointerCapture(e.pointerId);
  });

  mbox.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    targetYaw -= dx * 0.011;
    targetPitch = Math.max(-0.45, Math.min(0.95, targetPitch + dy * 0.008));
    if (isReduced) startDetailLoop();
  });

  const endDrag = () => { dragging = false; };
  mbox.addEventListener('pointerup', endDrag);
  mbox.addEventListener('pointercancel', endDrag);

  // Click delegation inside modal
  mbox.addEventListener('click', e => {
    const thumb = e.target.closest('[data-thumb]');
    if (thumb) {
      const main = document.getElementById('mdMainImg');
      if (main) main.src = thumb.dataset.thumb;
      mbox.querySelectorAll('.mthumb').forEach(b => b.classList.toggle('on', b === thumb));
      return;
    }

    const nav = e.target.closest('[data-nav]');
    if (nav) {
      openById(Number(nav.dataset.nav));
      return;
    }

    const qBtn = e.target.closest('[data-quote-toggle]');
    if (qBtn) {
      quoteStore.toggle(Number(qBtn.dataset.quoteToggle));
      return;
    }

    if (e.target.id === 'explodeBtn') {
      exploded = !exploded;
      e.target.textContent = exploded ? 'Assemble' : 'Explode';
      e.target.classList.toggle('on', exploded);
      if (isReduced) startDetailLoop();
      return;
    }

    if (e.target.id === 'reset3dBtn') {
      targetYaw = 0.55;
      targetPitch = 0.32;
      exploded = false;
      const exBtn = document.getElementById('explodeBtn');
      if (exBtn) {
        exBtn.textContent = 'Explode';
        exBtn.classList.remove('on');
      }
      if (isReduced) startDetailLoop();
    }
  });

  // Update quote button label when basket changes
  quoteStore.subscribe(() => {
    if (currentId === null) return;
    const btn = document.getElementById('mdQuoteBtn');
    if (btn) {
      const has = quoteStore.has(currentId);
      btn.textContent = has ? '✓ In quote list' : 'Add to quote list';
    }
  });

  mx.addEventListener('click', () => close());
  md.addEventListener('click', e => {
    if (e.target === md) close();
  });

  // Keyboard navigation + focus trap when modal is open
  window.addEventListener('keydown', e => {
    if (!md.classList.contains('open')) return;
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      close();
    } else if (e.key === 'ArrowRight') {
      e.stopImmediatePropagation();
      openById((currentId + 1) % catalog.products.length);
    } else if (e.key === 'ArrowLeft') {
      e.stopImmediatePropagation();
      openById((currentId - 1 + catalog.products.length) % catalog.products.length);
    } else if (e.key === 'Tab') {
      const focusables = [...md.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])'), mx].filter(el => !el.disabled);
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
  }, true);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && md.classList.contains('open')) {
      startDetailLoop();
    }
  });

  // Deep-link & back/forward hash routing (#product=<slug> and legacy #<slug>)
  function syncFromHash() {
    const h = location.hash.replace(/^#/, '');
    if (!h) {
      if (md.classList.contains('open')) close({ updateHash: false });
      return;
    }
    const slug = h.startsWith('product=') ? h.slice(8) : h;
    const prod = catalog.slugMap.get(slug);
    if (prod) {
      openById(prod.id, { updateHash: false });
    }
  }

  window.addEventListener('hashchange', syncFromHash);
  syncFromHash();

  return {
    openById,
    close
  };
}
