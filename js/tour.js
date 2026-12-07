// Act 1: Scroll-driven 3D tour across 5 chapters
import { formatPriceShort, escapeHtml } from './catalog-data.js';

// Pin anchor offsets [yPos, rOffset, depthOffset, sideHint (-1 = inner/left, +1 = outer/right)]
const PIN_SLOTS = [
  [2.48, -0.46, 0.08, -1],
  [1.92, 0.50, -0.05, 1],
  [1.36, -0.44, 0.06, -1],
  [0.78, 0.54, 0.04, 1],
  [0.24, -0.68, -0.06, -1]
];

export function initTour({ catalog, engine, onOpenProduct, onJumpExplorer }) {
  const tourEl = document.getElementById('tour');
  const shadeEl = document.getElementById('shade');
  const barEl = document.getElementById('bar');
  const dockEl = document.getElementById('dock');
  const railEl = document.getElementById('rail');
  const railFillEl = document.getElementById('railFill');
  const pinsWrap = document.getElementById('pins');
  const secNumEl = document.getElementById('secNum');
  const orbitBtn = document.getElementById('orbitBtn');
  const orbitTxt = document.getElementById('orbitTxt');
  const stageCanvas = document.getElementById('c');

  const chapters = catalog.chapters;
  const K = chapters.map(ch => [
    ch.model,
    ch.camera.yaw,
    ch.camera.pitch,
    ch.camera.dist,
    ch.camera.explode,
    ch.camera.sideShift
  ]);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReduced = reducedMotion.matches;
  reducedMotion.addEventListener('change', e => {
    isReduced = e.matches;
    if (!detailOpen) requestFrame();
  });

  if (engine.webglFailed) {
    document.body.classList.add('no-webgl');
  }

  // Render 5 chapter sections
  tourEl.innerHTML = chapters.map((ch, idx) => {
    const HeadingTag = idx === 0 ? 'h1' : 'h2';
    const hasThin = ch.products.some(p => p.isThinData);
    const mobileChipsHtml = ch.featuredProducts.map(p => `
      <button type="button" class="mchip" data-product-id="${p.id}">
        ${escapeHtml(p.name)} <span>${escapeHtml(formatPriceShort(p))}</span>
      </button>
    `).join('');

    const specs = ch.summarySpecs;
    return `
      <section class="chapter ${idx === 0 ? 'on' : ''}" id="${escapeHtml(ch.id)}" data-ch="${idx}" aria-label="${escapeHtml(ch.shortLabel)}">
        <div class="t">
          <div class="eyebrow"><span class="pulse"></span><small>${escapeHtml(ch.eyebrow)}</small></div>
          <${HeadingTag}>${escapeHtml(ch.title)} <i>${escapeHtml(ch.titleAccent)}</i></${HeadingTag}>
          <p>${escapeHtml(ch.description)}</p>
          <div class="chapter-meta">
            <span class="meta-pill">${ch.count} ${ch.count === 1 ? 'product' : 'products'}</span>
            <span class="meta-pill price-pill">${escapeHtml(ch.priceRange)}</span>
            ${hasThin ? '<span class="meta-pill thin-pill">Specs on request</span>' : ''}
          </div>
          <div class="specs specs-3">
            <div class="spec" data-spec-role="thread">
              <span class="spec-k">Thread / Bolt</span>
              <span class="spec-v">${escapeHtml(specs.thread)}</span>
            </div>
            <div class="spec" data-spec-role="load">
              <span class="spec-k">Load Capacity</span>
              <span class="spec-v" data-count-target="${specs.loadMaxKg ?? ''}" data-final-label="${escapeHtml(specs.loadLabel)}" data-unit=" kg">${escapeHtml(specs.loadLabel)}</span>
            </div>
            <div class="spec" data-spec-role="dia">
              <span class="spec-k">Base / Dia</span>
              <span class="spec-v" data-count-target="${specs.baseDiaMaxMm ?? ''}" data-final-label="${escapeHtml(specs.baseDiaLabel)}" data-unit=" mm">${escapeHtml(specs.baseDiaLabel)}</span>
            </div>
          </div>
          <div class="chip-preview" data-preview="${idx}">
            <span class="preview-text">Hover a product pin beside the 3D model to inspect specs, or click to open.</span>
            <strong>${ch.featuredProducts.length} ${ch.featuredProducts.length === 1 ? 'pin' : 'pins'}</strong>
          </div>
          <div class="mobile-chips" aria-label="${escapeHtml(ch.shortLabel)} products">${mobileChipsHtml}</div>
          <div class="actions">
            <button type="button" class="btn" data-explore-cat="${escapeHtml(ch.categoryIds[0])}">
              ${ch.count > 5 ? `View all ${ch.count} in Explorer ↓` : 'Inspect in Explorer ↓'}
            </button>
            <button type="button" class="btn btn-ghost" data-product-id="${ch.featuredProducts[0]?.id ?? 0}">
              Quick Detail
            </button>
          </div>
        </div>
      </section>
    `;
  }).join('');

  const sectionEls = [...tourEl.querySelectorAll('section.chapter')];

  // Build bottom dock
  dockEl.innerHTML = '';
  chapters.forEach((ch, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span class="num">0${idx + 1}</span><span class="lbl">${escapeHtml(ch.shortLabel)}</span>`;
    b.addEventListener('click', () => jumpTo(idx));
    dockEl.appendChild(b);
  });
  const dockBtns = [...dockEl.querySelectorAll('button')];

  // Build left-edge vertical rail
  chapters.forEach((ch, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `rail-btn ${idx === 0 ? 'active' : ''}`;
    b.setAttribute('aria-label', `Jump to Chapter ${idx + 1}: ${ch.shortLabel}`);
    b.innerHTML = `<span class="rail-dot"></span><span class="rail-lbl">0${idx + 1} · ${escapeHtml(ch.shortLabel)}</span>`;
    b.addEventListener('click', () => jumpTo(idx));
    railEl.appendChild(b);
  });
  const railBtns = [...railEl.querySelectorAll('.rail-btn')];

  // Click delegation for mobile chips and chapter action buttons
  tourEl.addEventListener('click', e => {
    const prodBtn = e.target.closest('[data-product-id]');
    if (prodBtn) {
      onOpenProduct?.(Number(prodBtn.dataset.productId));
      return;
    }
    const expBtn = e.target.closest('[data-explore-cat]');
    if (expBtn) {
      onJumpExplorer?.(expBtn.dataset.exploreCat);
    }
  });

  // Projected product chips pool for active chapter
  let pinChapterIdx = -1;
  let pinEls = [];

  function rebuildPins(chIdx) {
    if (chIdx === pinChapterIdx) return;
    pinChapterIdx = chIdx;
    const ch = chapters[chIdx];
    pinsWrap.innerHTML = '';
    pinEls = ch.featuredProducts.map((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pin';
      btn.dataset.productId = String(p.id);
      btn.dataset.slot = String(idx);
      btn.setAttribute('aria-label', `${p.name}, ${formatPriceShort(p)}. Open product details.`);
      btn.innerHTML = `
        <span class="pin-dot"></span>
        <span class="pin-line"></span>
        <span class="pin-label">
          <span class="pin-name">${escapeHtml(p.name)}</span>
          <span class="pin-price">${escapeHtml(formatPriceShort(p))}</span>
        </span>
      `;
      const highlight = () => highlightChipSpec(chIdx, p, btn, true);
      const clearHighlight = () => highlightChipSpec(chIdx, p, btn, false);
      btn.addEventListener('mouseenter', highlight);
      btn.addEventListener('focus', highlight);
      btn.addEventListener('mouseleave', clearHighlight);
      btn.addEventListener('blur', clearHighlight);
      btn.addEventListener('click', () => onOpenProduct?.(p.id));
      pinsWrap.appendChild(btn);
      return btn;
    });
  }

  function highlightChipSpec(chIdx, product, pinBtn, on) {
    const sec = sectionEls[chIdx];
    if (!sec) return;
    const preview = sec.querySelector(`[data-preview="${chIdx}"]`);
    const specCards = sec.querySelectorAll('.spec');
    pinEls.forEach(el => el.classList.toggle('active', on && el === pinBtn));

    if (!on) {
      specCards.forEach(s => s.classList.remove('lit'));
      if (preview) {
        preview.classList.remove('lit');
        const ch = chapters[chIdx];
        preview.innerHTML = `<span class="preview-text">Hover a product pin beside the 3D model to inspect specs, or click to open.</span><strong>${ch.featuredProducts.length} ${ch.featuredProducts.length === 1 ? 'pin' : 'pins'}</strong>`;
      }
      return;
    }

    specCards.forEach(s => {
      const role = s.dataset.specRole;
      const shouldLight =
        (role === 'thread' && product.threadSizes.length > 0) ||
        (role === 'load' && product.loadKg !== null) ||
        (role === 'dia' && product.baseDiameterMm !== null);
      s.classList.toggle('lit', shouldLight);
    });

    if (preview) {
      preview.classList.add('lit');
      const topSpecs = product.isThinData
        ? 'Specs on request · Click for details'
        : product.specs.slice(0, 3).map(([k, v]) => `${k}: ${v}`).join(' · ');
      preview.innerHTML = `<span class="preview-text">${escapeHtml(product.name)} — ${escapeHtml(topSpecs)}</span><strong>${escapeHtml(formatPriceShort(product))}</strong>`;
    }
  }

  // Animated count-up for chapter spec readouts
  const animatedChapters = new Set();
  function triggerSpecCountUp(chIdx) {
    if (animatedChapters.has(chIdx)) return;
    animatedChapters.add(chIdx);
    const sec = sectionEls[chIdx];
    if (!sec) return;
    const targets = sec.querySelectorAll('[data-count-target]');
    targets.forEach(el => {
      const raw = el.dataset.countTarget;
      const finalLabel = el.dataset.finalLabel;
      const unit = el.dataset.unit || '';
      if (!raw || isReduced) {
        el.textContent = finalLabel;
        return;
      }
      const targetVal = Number(raw);
      const start = performance.now();
      const dur = 520;
      const step = now => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        if (t < 1) {
          el.textContent = `${Math.round(targetVal * eased)}${unit}`;
          requestAnimationFrame(step);
        } else {
          el.textContent = finalLabel;
        }
      };
      requestAnimationFrame(step);
    });
  }

  // Orbit & drag state
  let orbitYaw = 0, orbitPitch = 0, targetOrbitYaw = 0, targetOrbitPitch = 0;
  let pointerX = 0, pointerY = 0;
  let dragging = false, lastX = 0, lastY = 0;

  function updateOrbitUI() {
    const moved = Math.abs(targetOrbitYaw) > 0.05 || Math.abs(targetOrbitPitch) > 0.05;
    orbitBtn.classList.toggle('moved', moved);
    orbitTxt.textContent = moved ? 'Reset 3D' : 'Drag 3D';
  }

  orbitBtn.addEventListener('click', () => {
    targetOrbitYaw = 0;
    targetOrbitPitch = 0;
    updateOrbitUI();
    requestFrame();
  });

  stageCanvas.addEventListener('pointerdown', e => {
    if (detailOpen || document.body.classList.contains('past')) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    document.body.classList.add('dragging');
    stageCanvas.setPointerCapture(e.pointerId);
    requestFrame();
  });

  stageCanvas.addEventListener('pointermove', e => {
    pointerX = (e.clientX / innerWidth - 0.5) * 2;
    pointerY = (e.clientY / innerHeight - 0.5) * 2;
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    targetOrbitYaw -= dx * 0.0085;
    targetOrbitPitch = Math.max(-0.55, Math.min(0.95, targetOrbitPitch + dy * 0.0065));
    updateOrbitUI();
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    document.body.classList.remove('dragging');
  };
  stageCanvas.addEventListener('pointerup', endDrag);
  stageCanvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('mousemove', e => {
    pointerX = (e.clientX / innerWidth - 0.5) * 2;
    pointerY = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  function jumpTo(idx) {
    const clamped = Math.max(0, Math.min(K.length - 1, idx));
    window.scrollTo({ top: clamped * innerHeight, behavior: isReduced ? 'auto' : 'smooth' });
  }

  let activeIdx = 0;
  window.addEventListener('keydown', e => {
    if (detailOpen || document.body.classList.contains('past')) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      jumpTo(activeIdx + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      jumpTo(activeIdx - 1);
    }
  });

  let cur = 0;
  let detailOpen = false;
  let rafId = null;
  let lastScrollTime = 0;

  const targetProgress = () => Math.max(0, Math.min(K.length - 1, scrollY / Math.max(1, innerHeight)));

  function updateChapterUI(n, p) {
    if (n !== activeIdx) {
      activeIdx = n;
      triggerSpecCountUp(n);
    }
    sectionEls.forEach((s, j) => s.classList.toggle('on', j === n));
    dockBtns.forEach((b, j) => b.classList.toggle('active', j === n));
    railBtns.forEach((b, j) => b.classList.toggle('active', j === n));
    secNumEl.textContent = '0' + (n + 1);
    const narrow = innerWidth < 800;
    shadeEl.style.transform = n % 2 && !narrow ? 'scaleX(-1)' : 'none';
    const pct = (p / (K.length - 1)) * 100;
    barEl.style.width = `${pct}%`;
    if (railFillEl) railFillEl.style.height = `${pct}%`;
    rebuildPins(n);
  }

  function renderFrame(p, tNow, aaSamples) {
    const i = Math.min(K.length - 2, Math.floor(p));
    const f = p - i;
    const e = f * f * (3 - 2 * f);
    const A = K[i];
    const B = K[i + 1];
    const L = n => A[n] + (B[n] - A[n]) * e;

    const m = A[0] === B[0] ? A[0] : (e < 0.5 ? A[0] : B[0]);
    const narrow = innerWidth < 800;

    // Gentle opacity crossfade only when switching distinct SDF geometries
    const dip = A[0] === B[0] ? 0 : Math.pow(Math.max(0, 1 - Math.abs(e - 0.5) * 2), 3);
    stageCanvas.style.opacity = String(1 - dip * (A[0] + B[0] === 1 ? 0.25 : 0.85));

    const d = L(3) * (narrow ? 1.82 : 1);
    const ex = m < 2 ? L(4) : 0;
    const offX = narrow ? 0 : L(5);
    const offY = narrow ? 0.44 : 0;

    const idleYaw = isReduced ? 0 : (Math.sin(tNow * 0.55) * 0.11 + pointerX * 0.06);
    const idlePitch = isReduced ? 0 : (Math.sin(tNow * 0.42) * 0.025 - pointerY * 0.035);
    const yaw = L(1) + orbitYaw + idleYaw;
    const pitch = Math.max(-0.35, Math.min(1.15, L(2) + orbitPitch + idlePitch));

    const atX = offX;
    const atY = offY - (1.5 + ex * 1.2) * Math.cos(pitch) * 4 / d;

    engine.renderBg(atX, atY, p, isReduced ? 0 : tNow);
    engine.renderStage({
      model: m,
      yaw,
      pitch,
      dist: d,
      aa: isReduced ? 2 : aaSamples,
      ex,
      offX,
      offY,
      time: isReduced ? 0 : tNow,
      viewport: null
    });

    const n = Math.round(targetProgress());
    updateChapterUI(n, p);

    // Project floating product chips on desktop
    if (!narrow && pinEls.length) {
      const fade = Math.max(0, 1 - Math.abs(p - n) * 2.2);
      pinsWrap.style.opacity = fade.toFixed(3);
      pinsWrap.style.pointerEvents = fade > 0.25 ? 'auto' : 'none';

      const vp = { x: 0, y: 0, w: innerWidth, h: innerHeight };
      const rightModel = offX >= 0;
      const modelCenterX = (offX * innerHeight + innerWidth) * 0.5;
      const safeLeft = rightModel ? Math.max(570, innerWidth * 0.42) : 72;
      const safeRight = rightModel ? innerWidth - 18 : Math.min(innerWidth - 570, innerWidth * 0.58);

      let lastSy = -999;
      pinEls.forEach((el, idx) => {
        const slot = PIN_SLOTS[idx % PIN_SLOTS.length];
        const yPos = slot[0] + ex * 0.65;
        const rOff = slot[1];
        const zOff = slot[2];
        const sideHint = slot[3];
        const pos = engine.project3D(yPos, rOff, yaw, pitch, d, ex, offX, offY, zOff, vp);
        if (!pos) return;

        const w = el.offsetWidth || 215;
        const h = el.offsetHeight || 38;

        // Place pin extending outward from model edge (never covering model center)
        const goLeft = sideHint < 0;
        const canFitRight = (modelCenterX + 95 + w) <= safeRight;
        const canFitLeft = (modelCenterX - 95 - w) >= safeLeft;
        const flip = goLeft ? canFitLeft : !canFitRight;
        el.classList.toggle('flip', flip);

        let tx;
        if (flip) {
          const anchorX = Math.min(pos[0], modelCenterX - 75);
          tx = anchorX - w;
          tx = Math.max(safeLeft, Math.min(modelCenterX - 75 - w, tx));
        } else {
          const anchorX = Math.max(pos[0], modelCenterX + 75);
          tx = Math.min(safeRight - w, Math.max(modelCenterX + 75, anchorX));
        }

        let sy = Math.max(82, Math.min(innerHeight - 96 - h, pos[1] - h * 0.5));
        if (lastSy > -900 && Math.abs(sy - lastSy) < h + 8) {
          sy = Math.min(innerHeight - 96 - h, lastSy + h + 8);
        }
        lastSy = sy;

        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
      });
    } else {
      pinsWrap.style.opacity = '0';
    }
  }

  function updateScrollState() {
    const past = scrollY > innerHeight * 4.55;
    document.body.classList.toggle('past', past);
    if (past) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      barEl.style.width = `${Math.min(100, (scrollY / maxScroll) * 100)}%`;
    }
    return past;
  }

  function loop() {
    rafId = null;
    if (document.hidden || detailOpen) return;
    const past = updateScrollState();
    if (past) return;

    const t = targetProgress();
    const tNow = performance.now() / 1000;

    if (isReduced) {
      cur = t;
      orbitYaw = targetOrbitYaw;
      orbitPitch = targetOrbitPitch;
      if (engine.getScale() !== 1) engine.resize(1);
      renderFrame(cur, 0, 2);
      return;
    }

    const diff = t - cur;
    const rate = Math.abs(diff) > 0.35 ? 0.28 : 0.14;
    cur += diff * rate;
    if (Math.abs(t - cur) < 0.0008) cur = t;
    orbitYaw += (targetOrbitYaw - orbitYaw) * 0.18;
    orbitPitch += (targetOrbitPitch - orbitPitch) * 0.18;

    const recentScroll = performance.now() - lastScrollTime < 140;
    const moving = dragging || recentScroll || Math.abs(t - cur) > 0.004 || Math.abs(targetOrbitYaw - orbitYaw) > 0.004;
    const desiredScale = moving ? 0.74 : 1.0;
    if (Math.abs(engine.getScale() - desiredScale) > 0.05) {
      engine.resize(desiredScale);
    }

    renderFrame(cur, tNow, moving ? 1 : 2);
    rafId = requestAnimationFrame(loop);
  }

  function requestFrame() {
    if (rafId || document.hidden || detailOpen) return;
    if (updateScrollState()) return;
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('scroll', () => {
    lastScrollTime = performance.now();
    const tp = targetProgress();
    updateChapterUI(Math.round(tp), tp);
    requestFrame();
  }, { passive: true });

  window.addEventListener('resize', () => {
    engine.resize(1);
    if (!detailOpen) {
      if (isReduced) renderFrame(targetProgress(), 0, 2);
      else requestFrame();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !detailOpen) requestFrame();
  });

  // Initial render
  engine.resize(1);
  triggerSpecCountUp(0);
  rebuildPins(0);
  renderFrame(targetProgress(), performance.now() / 1000, 2);
  if (!isReduced) requestFrame();

  return {
    jumpTo,
    pauseForDetail: paused => {
      detailOpen = paused;
      if (paused) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        pinsWrap.style.opacity = '0';
        pinsWrap.style.pointerEvents = 'none';
      } else {
        engine.resize(1);
        requestFrame();
      }
    }
  };
}
