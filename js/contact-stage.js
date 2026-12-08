// Live 3D Stage for Contact / Enquiry page
// Reuses shared WebGL engine (js/webgl-engine.js) clipped to #contactStageSlot via gl.viewport/gl.scissor.

const MODEL_PRESETS = {
  0: { label: 'Levelling Foot (Rubber Base)', yaw: 0.45, pitch: 0.28, dist: 13.0, bg: 0 },
  1: { label: 'Stainless Levelling Foot', yaw: 1.05, pitch: 0.34, dist: 12.6, bg: 2 },
  2: { label: 'Anchor Stud (Nut & Washer)', yaw: 0.65, pitch: 0.24, dist: 15.2, bg: 3 },
  3: { label: 'Leveling Pad / Mount', yaw: 0.55, pitch: 0.44, dist: 11.4, bg: 1 }
};

export function initContactStage({ engine }) {
  const slot = document.getElementById('contactStageSlot');
  const stageCanvas = document.getElementById('c');
  const modelNameEl = document.getElementById('stageModelName');
  const resetBtn = document.getElementById('stageResetBtn');
  const statusEl = document.getElementById('stageStatusTxt');
  const palletHud = document.getElementById('palletHud');
  const palletBlocks = document.getElementById('palletBlocks');
  const palletCount = document.getElementById('palletCount');
  const levelHud = document.getElementById('levelHud');
  const levelBubble = document.getElementById('levelBubble');
  const levelTxt = document.getElementById('levelTxt');

  if (!slot || !stageCanvas) return null;

  if (engine.webglFailed) {
    document.body.classList.add('no-webgl');
    if (statusEl) statusEl.textContent = 'Unavailable';
    return {
      setProduct: () => {},
      setQuantityTotal: () => {},
      playSubmitConfirmation: async () => {},
      setPausedForSuccess: () => {}
    };
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReduced = reducedMotion.matches;
  reducedMotion.addEventListener('change', e => {
    isReduced = e.matches;
    requestFrame();
  });

  let activeModel = 0;
  let targetYaw = MODEL_PRESETS[0].yaw;
  let targetPitch = MODEL_PRESETS[0].pitch;
  let targetDist = MODEL_PRESETS[0].dist;
  let targetBg = MODEL_PRESETS[0].bg;

  let curYaw = targetYaw;
  let curPitch = targetPitch;
  let curDist = targetDist;
  let curBg = targetBg;

  let orbitYaw = 0;
  let orbitPitch = 0;
  let targetOrbitYaw = 0;
  let targetOrbitPitch = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  let inView = true;
  let pausedForSuccess = false;
  let confirmingLevel = false;
  let rafId = null;

  function updateLevelHUD(settled = false) {
    if (!levelHud || !levelBubble || !levelTxt) return;
    if (confirmingLevel || settled) {
      levelBubble.style.setProperty('--tilt', '0px');
      levelHud.classList.add('centered');
      levelTxt.textContent = '0.0° LEVEL';
      return;
    }
    const tiltPx = Math.max(-14, Math.min(14, orbitYaw * 9 + orbitPitch * 12));
    levelBubble.style.setProperty('--tilt', `${tiltPx.toFixed(1)}px`);
    const isNearLevel = Math.abs(tiltPx) < 1.2;
    levelHud.classList.toggle('centered', isNearLevel);
    levelTxt.textContent = Math.abs(orbitYaw) > 0.05 || Math.abs(orbitPitch) > 0.05
      ? 'Orbiting · Reset 3D'
      : 'Drag to inspect';
  }

  // Drag-to-orbit on #contactStageSlot
  slot.addEventListener('pointerdown', e => {
    if (pausedForSuccess) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    document.body.classList.add('dragging');
    slot.setPointerCapture(e.pointerId);
    requestFrame();
  });

  slot.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    targetOrbitYaw -= dx * 0.01;
    targetOrbitPitch = Math.max(-0.45, Math.min(0.85, targetOrbitPitch + dy * 0.007));
    updateLevelHUD();
    if (isReduced) renderOnce();
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    document.body.classList.remove('dragging');
  };
  slot.addEventListener('pointerup', endDrag);
  slot.addEventListener('pointercancel', endDrag);

  resetBtn?.addEventListener('click', () => {
    targetOrbitYaw = 0;
    targetOrbitPitch = 0;
    confirmingLevel = false;
    updateLevelHUD();
    requestFrame();
  });

  // Pause & clear when off-screen or paused for success
  const io = new IntersectionObserver(entries => {
    inView = Boolean(entries[0]?.isIntersecting);
    if (statusEl) statusEl.textContent = pausedForSuccess ? 'Paused' : (inView ? 'Active' : 'Off-screen');
    if (!inView) {
      engine.clearStage?.();
      return;
    }
    if (!pausedForSuccess) requestFrame();
  }, { threshold: 0.02 });
  io.observe(slot);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && inView && !pausedForSuccess) requestFrame();
  });

  window.addEventListener('scroll', () => {
    if (pausedForSuccess) {
      engine.clearStage?.();
      return;
    }
    if (inView && isReduced) renderOnce();
  }, { passive: true });

  window.addEventListener('resize', () => {
    engine.resize(1);
    if (inView && !pausedForSuccess) renderOnce();
  });

  function renderOnce() {
    if (pausedForSuccess || document.hidden || !inView) return;

    const rect = slot.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return;

    const headerHeight = 68;
    const clipRect = {
      left: Math.max(0, rect.left),
      right: Math.min(window.innerWidth, rect.right),
      top: Math.max(headerHeight, rect.top),
      bottom: Math.min(window.innerHeight, rect.bottom)
    };
    if (clipRect.bottom <= clipRect.top || clipRect.right <= clipRect.left) {
      engine.clearStage?.();
      return;
    }

    const tNow = isReduced ? 0 : performance.now() / 1000;
    const sway = (isReduced || confirmingLevel) ? 0 : Math.sin(tNow * 0.65) * 0.1;

    engine.renderBg(0, 0, curBg, tNow);
    engine.renderStage({
      model: activeModel,
      yaw: curYaw + orbitYaw + sway,
      pitch: Math.max(-0.35, Math.min(1.1, curPitch + orbitPitch)),
      dist: curDist,
      aa: dragging ? 1 : 2,
      ex: 0,
      offX: 0,
      offY: 0.04,
      time: tNow,
      viewport: {
        x: rect.left,
        y: rect.top,
        w: rect.width,
        h: rect.height
      },
      clipRect
    });
  }

  function loop() {
    rafId = null;
    if (document.hidden || pausedForSuccess || !inView) return;

    if (isReduced) {
      curYaw = targetYaw;
      curPitch = targetPitch;
      curDist = targetDist;
      curBg = targetBg;
      orbitYaw = targetOrbitYaw;
      orbitPitch = targetOrbitPitch;
      if (engine.getScale() !== 1) engine.resize(1);
      renderOnce();
      return;
    }

    curYaw += (targetYaw - curYaw) * 0.14;
    curPitch += (targetPitch - curPitch) * 0.14;
    curDist += (targetDist - curDist) * 0.14;
    curBg += (targetBg - curBg) * 0.12;
    orbitYaw += (targetOrbitYaw - orbitYaw) * 0.16;
    orbitPitch += (targetOrbitPitch - orbitPitch) * 0.16;

    const moving = dragging || Math.abs(targetOrbitYaw - orbitYaw) > 0.005 || Math.abs(targetYaw - curYaw) > 0.005;
    const desiredScale = moving ? 0.74 : 1.0;
    if (Math.abs(engine.getScale() - desiredScale) > 0.05) {
      engine.resize(desiredScale);
    }

    renderOnce();
    rafId = requestAnimationFrame(loop);
  }

  function requestFrame() {
    if (rafId || document.hidden || pausedForSuccess || !inView) return;
    if (isReduced) {
      renderOnce();
      return;
    }
    rafId = requestAnimationFrame(loop);
  }

  engine.resize(1);
  updateLevelHUD();
  requestFrame();

  return {
    setProduct(product) {
      confirmingLevel = false;
      const m = product ? product.model : 0;
      const preset = MODEL_PRESETS[m] || MODEL_PRESETS[0];
      activeModel = m;
      targetYaw = preset.yaw;
      targetPitch = preset.pitch;
      targetDist = preset.dist;
      targetBg = preset.bg;
      if (modelNameEl) {
        modelNameEl.textContent = product
          ? `${product.name} · 3D Preview`
          : 'Levelling Foot · Interactive 3D';
      }
      updateLevelHUD();
      requestFrame();
    },

    setQuantityTotal(totalQty) {
      if (!palletHud || !palletBlocks || !palletCount) return;
      if (!totalQty || totalQty <= 0) {
        palletHud.hidden = true;
        palletBlocks.innerHTML = '';
        return;
      }
      palletHud.hidden = false;
      palletCount.textContent = `${totalQty} pcs`;
      const blockCount = totalQty <= 12 ? totalQty : 12;
      palletBlocks.innerHTML = Array.from({ length: blockCount }, (_, i) =>
        `<span class="pallet-block" style="animation-delay:${i * 22}ms"></span>`
      ).join('');
    },

    async playSubmitConfirmation() {
      confirmingLevel = true;
      targetOrbitYaw = 0;
      targetOrbitPitch = 0;
      targetYaw = 0;
      targetPitch = 0.16;
      updateLevelHUD(true);
      if (isReduced) {
        renderOnce();
        return;
      }
      requestFrame();
      await new Promise(r => setTimeout(r, 720));
    },

    setPausedForSuccess(paused) {
      pausedForSuccess = paused;
      slot.classList.toggle('paused-overlay', paused);
      if (statusEl) statusEl.textContent = paused ? 'Paused' : (inView ? 'Active' : 'Off-screen');
      if (paused) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else {
        confirmingLevel = false;
        updateLevelHUD();
        engine.resize(1);
        requestFrame();
      }
    }
  };
}
