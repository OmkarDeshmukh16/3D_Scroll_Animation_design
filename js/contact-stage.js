// Interactive Product Image Stage for Contact / Enquiry page
// Uses local transparent cutout photos from ./images/range/ mapped via ./data/range.json

const FALLBACK_CUTOUTS = [
  { num: '01', productId: 2, name: 'Stainless Steel Leveling Feet', model: 1, image: 'images/range/01-stainless-steel-leveling-feet.webp', thumb: 'images/range/01-stainless-steel-leveling-feet-thumb.webp' },
  { num: '02', productId: 1, name: 'Metal Leveling Feet', model: 0, image: 'images/range/02-metal-leveling-feet.webp', thumb: 'images/range/02-metal-leveling-feet-thumb.webp' },
  { num: '03', productId: 12, name: 'Nylon Leveling Pad', model: 3, image: 'images/range/03-nylon-leveling-pad.webp', thumb: 'images/range/03-nylon-leveling-pad-thumb.webp' },
  { num: '04', productId: 0, name: 'Adjustable Levelling Feet', model: 0, image: 'images/range/04-adjustable-levelling-feet.webp', thumb: 'images/range/04-adjustable-levelling-feet-thumb.webp' },
  { num: '05', productId: 4, name: 'Swivel Stud Leveling Feet (Zinc Plated)', model: 0, image: 'images/range/05-swivel-stud-leveling-feet-zinc-plated.webp', thumb: 'images/range/05-swivel-stud-leveling-feet-zinc-plated-thumb.webp' },
  { num: '06', productId: 13, name: 'Adjustable Leg Leveler', model: 1, image: 'images/range/06-adjustable-leg-leveler.webp', thumb: 'images/range/06-adjustable-leg-leveler-thumb.webp', isStart: true },
  { num: '07', productId: 6, name: 'Polished Leveling Pad', model: 3, image: 'images/range/07-polished-leveling-pad.webp', thumb: 'images/range/07-polished-leveling-pad-thumb.webp' },
  { num: '08', productId: 8, name: 'Nickel Plated Leveling Pad', model: 3, image: 'images/range/08-nickel-plated-leveling-pad.webp', thumb: 'images/range/08-nickel-plated-leveling-pad-thumb.webp' },
  { num: '09', productId: 17, name: 'Chemical Anchor Studs With Nut & Washer', model: 2, image: 'images/range/09-chemical-anchor-studs-with-nut-washer.webp', thumb: 'images/range/09-chemical-anchor-studs-with-nut-washer-thumb.webp' },
  { num: '10', productId: 18, name: 'Carbon Steel Stud Anchor', model: 2, image: 'images/range/10-carbon-steel-stud-anchor.webp', thumb: 'images/range/10-carbon-steel-stud-anchor-thumb.webp' },
  { num: '11', productId: 20, name: 'Industrial Polyamide Levelling Pad', model: 3, image: 'images/range/11-industrial-polyamide-levelling-pad.webp', thumb: 'images/range/11-industrial-polyamide-levelling-pad-thumb.webp' },
  { num: '12', productId: 3, name: 'Swivel Stud Leveling Feet (Polished)', model: 0, image: 'images/range/12-swivel-stud-leveling-feet-polished.webp', thumb: 'images/range/12-swivel-stud-leveling-feet-polished-thumb.webp' }
];

const MODEL_DEFAULT_INDEX = {
  0: 3, // 04 Adjustable Levelling Feet (Rubber/Black)
  1: 5, // 06 Adjustable Leg Leveler
  2: 8, // 09 Chemical Anchor Studs
  3: 6  // 07 Polished Leveling Pad
};

export async function initContactStage() {
  const slot = document.getElementById('contactStageSlot');
  const photoImg = document.getElementById('stagePhoto');
  const modelNameEl = document.getElementById('stageModelName');
  const statusEl = document.getElementById('stageStatusTxt');
  const prevBtn = document.getElementById('stagePrevBtn');
  const nextBtn = document.getElementById('stageNextBtn');
  const thumbsWrap = document.getElementById('stageThumbs');
  const palletHud = document.getElementById('palletHud');
  const palletBlocks = document.getElementById('palletBlocks');
  const palletCount = document.getElementById('palletCount');

  if (!slot || !photoImg) return null;

  let items = FALLBACK_CUTOUTS;
  try {
    const res = await fetch('./data/range.json');
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.items) && json.items.length) {
        items = json.items;
      }
    }
  } catch {
    // Keep FALLBACK_CUTOUTS
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReduced = reducedMotion.matches;
  reducedMotion.addEventListener('change', e => { isReduced = e.matches; });

  const startIdx = Math.max(0, items.findIndex(it => it.isStart));
  let curIdx = startIdx;
  let paused = false;

  // Build clickable range thumbnail rail
  let thumbButtons = [];
  if (thumbsWrap) {
    thumbsWrap.innerHTML = items.map((it, idx) => `
      <button type="button" class="stage-thumb ${idx === curIdx ? 'on' : ''}" data-idx="${idx}"
        aria-label="${it.num} ${it.name}" aria-pressed="${idx === curIdx}">
        <img src="./${it.thumb}" alt="" loading="lazy">
      </button>
    `).join('');
    thumbButtons = [...thumbsWrap.querySelectorAll('.stage-thumb')];
    thumbsWrap.addEventListener('click', e => {
      const btn = e.target.closest('.stage-thumb');
      if (!btn || paused) return;
      showIndex(Number(btn.dataset.idx));
    });
  }

  function showIndex(idx, customLabel = null) {
    const safeIdx = ((idx % items.length) + items.length) % items.length;
    const item = items[safeIdx];
    const changed = safeIdx !== curIdx;
    curIdx = safeIdx;

    if (modelNameEl) {
      modelNameEl.textContent = customLabel || `${item.num} · ${item.name}`;
    }
    if (statusEl) {
      statusEl.textContent = `${item.num} / ${String(items.length).padStart(2, '0')}`;
    }

    thumbButtons.forEach((b, j) => {
      const on = j === curIdx;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });

    const targetSrc = `./${item.image}`;
    if (photoImg.getAttribute('src') !== targetSrc) {
      photoImg.setAttribute('src', targetSrc);
      photoImg.setAttribute('alt', customLabel || item.name);
      if (changed && !isReduced && photoImg.animate) {
        photoImg.animate(
          [
            { opacity: 0.2, transform: 'scale(0.92) translateY(8px)' },
            { opacity: 1, transform: 'scale(1) translateY(0)' }
          ],
          { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }
    }
  }

  // Subtle hover tilt on desktop fine pointers
  if (window.matchMedia('(pointer: fine)').matches) {
    slot.addEventListener('pointermove', e => {
      if (isReduced || paused || e.pointerType === 'touch') return;
      const r = slot.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5;
      const dy = (e.clientY - r.top) / r.height - 0.5;
      photoImg.style.transform = `translate3d(${(dx * 10).toFixed(1)}px, ${(dy * 8).toFixed(1)}px, 0) scale(1.03)`;
    });
    slot.addEventListener('pointerleave', () => {
      photoImg.style.transform = '';
    });
  }

  prevBtn?.addEventListener('click', () => {
    if (!paused) showIndex(curIdx - 1);
  });
  nextBtn?.addEventListener('click', () => {
    if (!paused) showIndex(curIdx + 1);
  });

  showIndex(startIdx);

  return {
    setProduct(prod) {
      if (!prod) {
        showIndex(startIdx);
        return;
      }
      const exactIdx = items.findIndex(it => Number(it.productId) === Number(prod.id));
      if (exactIdx !== -1) {
        showIndex(exactIdx, prod.name);
        return;
      }
      const fallbackIdx = MODEL_DEFAULT_INDEX[Number(prod.model) || 0] ?? startIdx;
      showIndex(fallbackIdx, prod.name);
    },

    setQuantityTotal(qty) {
      if (!palletHud || !palletBlocks || !palletCount) return;
      const n = Math.max(0, Math.round(Number(qty) || 0));
      if (n <= 0) {
        palletHud.hidden = true;
        palletBlocks.innerHTML = '';
        return;
      }
      palletHud.hidden = false;
      palletCount.textContent = `${n} pc${n === 1 ? '' : 's'}`;
      const blockCount = Math.min(24, Math.max(1, n <= 12 ? n : Math.ceil(n / 10)));
      palletBlocks.innerHTML = Array.from({ length: blockCount }, () => '<span class="pallet-block"></span>').join('');
    },

    async playSubmitConfirmation() {
      if (statusEl) statusEl.textContent = 'Sent ✓';
      if (!isReduced && photoImg.animate) {
        await photoImg.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(1.05)' },
            { transform: 'scale(1)' }
          ],
          { duration: 380, easing: 'ease-out' }
        ).finished.catch(() => {});
      }
    },

    setPausedForSuccess(nextPaused) {
      paused = Boolean(nextPaused);
      slot.classList.toggle('paused-overlay', paused);
      if (statusEl && !paused) {
        const cur = items[curIdx];
        statusEl.textContent = `${cur.num} / ${String(items.length).padStart(2, '0')}`;
      }
    }
  };
}
