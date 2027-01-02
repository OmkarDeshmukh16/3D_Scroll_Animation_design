// Aero Drift Range Selector for Aarush Enterprises (Pune)
// Uses WAAPI + CSS @property + one rAF loop (no external libraries).

const QUOTE_KEY = 'aarush_quote_ids_v1';

const THEMES = {
  glacier: {
    bgA: '#9AA8BD', bgB: '#E2E8F1', bgDeep: '#6F7F99', glow: '#F2F6FB',
    ink: '#1E2A44', sub: '#3E4E6A', esp: '#1E2A44', gold: '#A9C3E6',
    burnt: '#5E7690', tip: '#7FA6D6', pale: '#EEF2F8', sh: '#1E2A44',
    disc: '#EAF0F7', keyInk: '#1E2A44', hexS: '#1E2A44'
  },
  aqua: {
    bgA: '#7DB4D6', bgB: '#DDEFF8', bgDeep: '#4C8DB8', glow: '#F0FAFF',
    ink: '#12304A', sub: '#2D5470', esp: '#12304A', gold: '#6FE0DE',
    burnt: '#1E6E74', tip: '#3CC1C0', pale: '#EAF6FC', sh: '#12304A',
    disc: '#E6F4FA', keyInk: '#12304A', hexS: '#12304A'
  },
  olive: {
    bgA: '#BFAF78', bgB: '#EFE6C6', bgDeep: '#9A8A50', glow: '#FBF6E2',
    ink: '#33300F', sub: '#57532A', esp: '#33300F', gold: '#D9D08A',
    burnt: '#5F6A2E', tip: '#A3B04E', pale: '#F8F3DE', sh: '#3D3510',
    disc: '#F3EEDB', keyInk: '#33300F', hexS: '#33300F'
  },
  volt: {
    bgA: '#2B2D2A', bgB: '#4A4D47', bgDeep: '#1A1B19', glow: '#5E625A',
    ink: '#F1F0E6', sub: '#B9BBAE', esp: '#1E1E1E', gold: '#C8F04A',
    burnt: '#C8F04A', tip: '#C8F04A', pale: '#E4F5A8', sh: '#000000',
    disc: '#ECEDE6', keyInk: '#1E1E1E', hexS: '#C8F04A'
  },
  sandstone: {
    bgA: '#D2A47A', bgB: '#F4DEC4', bgDeep: '#B07E52', glow: '#FFF0DE',
    ink: '#3B2416', sub: '#6A4630', esp: '#3B2416', gold: '#E8BE8C',
    burnt: '#7A4A2A', tip: '#C98A55', pale: '#FBEBDA', sh: '#5A3418',
    disc: '#F6ECE2', keyInk: '#3B2416', hexS: '#3B2416'
  },
  ember: {
    bgA: '#EC8961', bgB: '#FBCDAA', bgDeep: '#CD5C34', glow: '#FFE2C8',
    ink: '#2A1A14', sub: '#5A3426', esp: '#3A1D0E', gold: '#F6A35C',
    burnt: '#C2461A', tip: '#FF8A3C', pale: '#FCE4D4', sh: '#78280E',
    disc: '#F4E9E2', keyInk: '#2A1A14', hexS: '#3A1D0E'
  },
  coral: {
    bgA: '#E9705F', bgB: '#FCCBC0', bgDeep: '#C94A3C', glow: '#FFE4DC',
    ink: '#4A1410', sub: '#7A2C24', esp: '#4A1410', gold: '#FF9C88',
    burnt: '#B8322A', tip: '#FF6F5B', pale: '#FDE3DC', sh: '#7A1E14',
    disc: '#FAEAE6', keyInk: '#4A1410', hexS: '#4A1410'
  },
  rose: {
    bgA: '#E99CB1', bgB: '#FBDDE6', bgDeep: '#CC6F8A', glow: '#FFF0F4',
    ink: '#4A1626', sub: '#7A3A4E', esp: '#4A1626', gold: '#F7A9BE',
    burnt: '#D0607A', tip: '#E57D98', pale: '#FDEAF0', sh: '#6E2238',
    disc: '#FBEFF3', keyInk: '#4A1626', hexS: '#4A1626'
  },
  burgundy: {
    bgA: '#B5586B', bgB: '#EDB5C0', bgDeep: '#8E3446', glow: '#F8DDE3',
    ink: '#3A0E18', sub: '#5E2232', esp: '#3A0E18', gold: '#F3C3C8',
    burnt: '#6E1F2E', tip: '#D9707F', pale: '#F6DCE1', sh: '#4A0E1C',
    disc: '#F6E8EB', keyInk: '#3A0E18', hexS: '#3A0E18'
  },
  lavender: {
    bgA: '#AA97DD', bgB: '#E8DFF8', bgDeep: '#8670C4', glow: '#F6F1FF',
    ink: '#2A1E52', sub: '#4C3E7A', esp: '#2A1E52', gold: '#C9B8F2',
    burnt: '#6A4FB8', tip: '#9A80E0', pale: '#F1ECFC', sh: '#2A1E52',
    disc: '#F1ECFA', keyInk: '#2A1E52', hexS: '#2A1E52'
  },
  navy: {
    bgA: '#22305E', bgB: '#3E5191', bgDeep: '#141D3E', glow: '#5468A8',
    ink: '#F4EFE2', sub: '#B9C0D8', esp: '#1D2C5A', gold: '#F4C430',
    burnt: '#F4C430', tip: '#F4C430', pale: '#F4D35E', sh: '#05091A',
    disc: '#E9ECF4', keyInk: '#1D2C5A', hexS: '#F4C430'
  },
  panda: {
    bgA: '#A9A9A9', bgB: '#EFEFEF', bgDeep: '#858585', glow: '#FFFFFF',
    ink: '#151515', sub: '#444444', esp: '#151515', gold: '#E6E6E6',
    burnt: '#151515', tip: '#5A5A5A', pale: '#F4F4F4', sh: '#111111',
    disc: '#F2F2F2', keyInk: '#151515', hexS: '#151515'
  }
};

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSpecVal(specs, keys) {
  for (const k of keys) {
    const found = specs.find(([sk]) => sk.toLowerCase() === k.toLowerCase());
    if (found && found[1]) return found[1];
  }
  return null;
}

function trimTwoSentences(desc) {
  const clean = String(desc || '').trim();
  if (!clean) return 'Specs available on request.';
  const parts = clean.match(/[^.!?]+[.!?]+/g);
  if (!parts) return clean;
  return parts.slice(0, 2).join(' ').trim();
}

function deriveProductView(item, prod, catName) {
  const specs = prod.specs || [];
  const load = getSpecVal(specs, ['Load Capacity']) || 'On request';

  const bolt = getSpecVal(specs, ['Thread Size', 'Bolt Size', 'Stud Diameter', 'Anchor Size']);
  const base = getSpecVal(specs, ['Base Diameter', 'Diameter', 'Pad Diameter']);
  let row2Val = 'On request';
  let row2Key = 'BOLT';
  if (bolt) {
    if (getSpecVal(specs, ['Thread Size'])) row2Val = bolt.includes('(') ? bolt : `${bolt} thread`;
    else if (getSpecVal(specs, ['Stud Diameter'])) row2Val = `${bolt} stud`;
    else if (getSpecVal(specs, ['Anchor Size'])) row2Val = `${bolt} anchor`;
    else row2Val = `${bolt} bolt`;
    row2Key = 'BOLT';
  } else if (base) {
    row2Val = /more than/i.test(base) ? `> ${base.replace(/more than/i, '').trim()} base` : `${base} base`;
    row2Key = 'BASE';
  }

  const material = getSpecVal(specs, ['Material', 'Pad Material']);
  const finish = getSpecVal(specs, ['Finish']);
  let row3Val = 'On request';
  let row3Key = 'MATERIAL';
  if (material) {
    row3Val = material;
    row3Key = 'MATERIAL';
  } else if (finish) {
    row3Val = finish;
    row3Key = 'FINISH';
  }

  const [x0, y0, x1, y1] = item.bbox;
  const bw = Math.max(0.01, x1 - x0);
  const bh = Math.max(0.01, y1 - y0);
  const ar = (bw * item.width) / (bh * item.height);

  return {
    ...item,
    categoryName: catName,
    subtitle: `${catName.toUpperCase()} · ${row3Val.toUpperCase()}`,
    load,
    row2Val,
    row2Key,
    row3Val,
    row3Key,
    description: trimTwoSentences(prod.description),
    fullDescription: prod.description,
    price: prod.price || 0,
    moq: prod.moq,
    specs,
    ar,
    bw,
    bh,
    x0,
    y0
  };
}

function createPlaceholderSvg() {
  return `<div class="fit-fallback" aria-hidden="true"><svg width="48%" height="48%" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v9m-3-7h6m-3 7l-5 3.5h10L12 12zM4 18.5h16a1.5 1.5 0 010 3H4a1.5 1.5 0 010-3z"/></svg></div>`;
}

function fitImageMarkup(item, { isHero = false, eager = false } = {}) {
  const wPct = (100 / item.bw).toFixed(4);
  const hPct = (100 / item.bh).toFixed(4);
  const lPct = (-item.x0 / item.bw * 100).toFixed(4);
  const tPct = (-item.y0 / item.bh * 100).toFixed(4);
  const srcset = isHero
    ? `srcset="./${escapeHtml(item.thumb)} 420w, ./${escapeHtml(item.image)} ${item.width}w" sizes="(max-width:820px) 330px, 452px"`
    : '';
  const src = isHero ? `./${escapeHtml(item.image)}` : `./${escapeHtml(item.thumb)}`;
  const loadAttr = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  return `<div class="fit"><img src="${src}" ${srcset} alt="${isHero ? escapeHtml(item.name) : ''}" ${loadAttr} decoding="async" style="width:${wPct}%;height:${hPct}%;left:${lPct}%;top:${tPct}%;"></div>`;
}

function fitBoxStyle(item, boxAr) {
  let wPct, hPct, leftPct, topPct;
  if (item.ar >= boxAr) {
    wPct = 100;
    hPct = (boxAr / item.ar) * 100;
    leftPct = 0;
    topPct = 100 - hPct;
  } else {
    hPct = 100;
    wPct = (item.ar / boxAr) * 100;
    leftPct = (100 - wPct) / 2;
    topPct = 0;
  }
  return `width:${wPct.toFixed(4)}%;height:${hPct.toFixed(4)}%;left:${leftPct.toFixed(4)}%;top:${topPct.toFixed(4)}%;--sc:${item.scale ?? 1};--yo:${item.yOffset ?? 0};`;
}

async function boot() {
  const [rangeRes, prodRes] = await Promise.all([
    fetch('./data/range.json'),
    fetch('./data/products.json')
  ]);
  if (!rangeRes.ok || !prodRes.ok) throw new Error('Failed to load range data');
  const rangeJson = await rangeRes.json();
  const prodJson = await prodRes.json();

  const prodById = new Map(prodJson.products.map(p => [p.id, p]));
  const catById = new Map(prodJson.categories.map(c => [c.id, c.name]));

  const items = rangeJson.items.map(item => {
    const prod = prodById.get(item.productId);
    const catName = catById.get(prod.categoryId) || prod.categoryId;
    return deriveProductView(item, prod, catName);
  });

  const boxAr = Math.max(...items.map(it => it.ar));
  document.documentElement.style.setProperty('--box-ar', boxAr.toFixed(5));

  const startIdx = Math.max(0, items.findIndex(it => it.isStart));
  let cur = startIdx;
  let busy = false;
  let queuedIdx = null;
  let swapToken = 0;
  let introDone = false;
  let autoplayTimer = null;
  let autoplayStopped = false;

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isReduced = reducedQuery.matches;
  const mobileQuery = window.matchMedia('(max-width: 820px), (max-aspect-ratio: 1 / 1)');
  let isMobile = mobileQuery.matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const stageEl = document.getElementById('stage');
  const shoeFloatEl = document.getElementById('shoeFloat');
  const shoeWrapEl = document.getElementById('shoeWrap');
  const shadowEl = document.getElementById('heroShadow');
  const giantEl = document.getElementById('giantName');
  const avatarFitEl = document.getElementById('avatarFit');
  const railEl = document.getElementById('rail');
  const trackEl = document.getElementById('track');
  const pillEl = document.getElementById('pill');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  const modelNumEl = document.getElementById('modelNum');
  const modelNameEl = document.getElementById('modelName');
  const modelSubEl = document.getElementById('modelSub');
  const featLoadEl = document.getElementById('featLoad');
  const featBoltEl = document.getElementById('featBolt');
  const featBoltKeyEl = document.getElementById('featBoltKey');
  const featMatEl = document.getElementById('featMat');
  const featMatKeyEl = document.getElementById('featMatKey');
  const prodDescEl = document.getElementById('prodDesc');

  const pfillEl = document.getElementById('pfill');
  const plabelDarkEl = document.getElementById('plabelDark');
  const plabelLightEl = document.getElementById('plabelLight');
  const shipStatusEl = document.getElementById('shipStatus');

  const specBtn = document.getElementById('specBtn');
  const callLink = document.getElementById('callLink');
  const quoteBtn = document.getElementById('quoteBtn');
  const quoteKeyEl = document.getElementById('quoteKey');
  const quoteBadgeEl = document.getElementById('quoteBadge');
  const quoteLabelEl = document.getElementById('quoteLabel');
  const quotePriceEl = document.getElementById('quotePrice');
  const liveRegionEl = document.getElementById('liveRegion');

  const specBackdrop = document.getElementById('specBackdrop');
  const specPanel = document.getElementById('specPanel');
  const specCloseBtn = document.getElementById('specClose');
  const specSubEl = document.getElementById('specSub');
  const specTitleEl = document.getElementById('specTitle');
  const specPriceEl = document.getElementById('specPrice');
  const specMoqEl = document.getElementById('specMoq');
  const specDescEl = document.getElementById('specDesc');
  const specTableEl = document.getElementById('specTable');
  const specAddQuoteBtn = document.getElementById('specAddQuote');

  // Populate SEO list + JSON-LD (Product + Offer only, approximate INR pricing)
  populateSEO(items);

  // Build 12 stacked hero layers
  shoeFloatEl.innerHTML = items.map((it, idx) => `
    <div class="shoe ${idx === cur ? 'on' : ''}" data-idx="${idx}">
      <div class="fitBox" style="${fitBoxStyle(it, boxAr)}">
        ${fitImageMarkup(it, { isHero: true, eager: idx === cur })}
      </div>
    </div>
  `).join('');
  const shoeLayers = [...shoeFloatEl.querySelectorAll('.shoe')];

  // Build 12 thumbnails inside track (pill already inside track)
  const thumbButtons = items.map((it, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `thumb ${idx === cur ? 'on' : ''}`;
    btn.dataset.idx = String(idx);
    btn.setAttribute('aria-label', `${it.num} ${it.name}`);
    btn.setAttribute('aria-pressed', String(idx === cur));
    btn.innerHTML = `
      ${it.isNew ? '<span class="new-dot" aria-hidden="true"></span>' : ''}
      <span class="disc">
        <span class="thumb-fit">
          <span class="thumb-inner">
            <div class="fitBox" style="${it.ar >= 1
              ? `width:100%;height:${(100 / it.ar).toFixed(4)}%;position:relative;`
              : `height:100%;width:${(100 * it.ar).toFixed(4)}%;position:relative;`}">
              ${fitImageMarkup(it, { isHero: false, eager: idx === cur })}
            </div>
          </span>
        </span>
      </span>
    `;
    btn.addEventListener('click', () => {
      stopAutoplay();
      go(idx);
    });
    trackEl.appendChild(btn);
    return btn;
  });

  // Neutral placeholder fallback if any image fails to load
  stageEl.addEventListener('error', e => {
    const img = e.target;
    if (img && img.tagName === 'IMG') {
      const parent = img.parentElement;
      if (parent) parent.innerHTML = createPlaceholderSvg();
    }
  }, true);

  // Shared quote list (same localStorage key 'aarush_quote_ids_v1' as js/quote.js)
  let quoteIds = loadQuoteIds();
  function loadQuoteIds() {
    try {
      const raw = localStorage.getItem(QUOTE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? [...new Set(arr.map(Number).filter(n => prodById.has(n)))] : [];
    } catch {
      return [];
    }
  }
  function saveQuoteIds(notify = true) {
    try {
      localStorage.setItem(QUOTE_KEY, JSON.stringify(quoteIds));
    } catch {
      // Ignore storage quota errors
    }
    if (notify) {
      window.dispatchEvent(new CustomEvent('aarush:quote-change', {
        detail: { source: 'range', ids: [...quoteIds] }
      }));
    }
  }

  function syncQuoteFromExternal() {
    quoteIds = loadQuoteIds();
    renderQuoteProgress(false, quoteIds.length);
    updateQuoteButton(items[cur]);
  }

  window.addEventListener('aarush:quote-change', e => {
    if (e.detail?.source === 'range') return;
    syncQuoteFromExternal();
  });

  window.addEventListener('storage', e => {
    if (e.key === QUOTE_KEY) syncQuoteFromExternal();
  });

  function renderQuoteProgress(animateCount = false, prevCount = quoteIds.length) {
    const count = quoteIds.length;
    if (!pfillEl || !plabelLightEl || !plabelDarkEl) {
      if (quoteBadgeEl) {
        quoteBadgeEl.textContent = String(count);
        quoteBadgeEl.classList.toggle('has', count > 0);
      }
      return;
    }
    const pct = Math.min(100, (count / 12) * 100);
    pfillEl.style.width = `${pct.toFixed(2)}%`;
    plabelLightEl.style.setProperty('--fill-pct', `${pct.toFixed(2)}%`);

    if (animateCount && !isReduced && count !== prevCount) {
      const start = performance.now();
      const dur = 900;
      const step = now => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = Math.round(prevCount + (count - prevCount) * eased);
        const html = `${val}<em>/ 12 products</em>`;
        plabelDarkEl.innerHTML = html;
        plabelLightEl.innerHTML = html;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else {
      const html = `${count}<em>/ 12 products</em>`;
      plabelDarkEl.innerHTML = html;
      plabelLightEl.innerHTML = html;
    }

    if (shipStatusEl) {
      if (count >= 1) {
        shipStatusEl.innerHTML = `<a class="ship-link" href="./contact.html">Send enquiry</a>`;
      } else {
        shipStatusEl.textContent = 'shipped by road';
      }
    }

    if (quoteBadgeEl) {
      quoteBadgeEl.textContent = String(count);
      quoteBadgeEl.classList.toggle('has', count > 0);
    }
  }

  function updateQuoteButton(item) {
    const inList = quoteIds.includes(item.productId);
    if (quoteLabelEl && quotePriceEl) {
      if (inList) {
        quoteLabelEl.textContent = 'In quote list';
        quotePriceEl.textContent = '';
      } else {
        quoteLabelEl.textContent = 'Add to quote';
        quotePriceEl.textContent = item.price > 0 ? `~₹${item.price}` : 'Get quote';
      }
    }
    if (specAddQuoteBtn) {
      specAddQuoteBtn.textContent = inList ? '✓ In quote list' : 'Add to quote';
    }
  }

  // Theme application (15 animated @property colours)
  function applyTheme(themeKey, instant = false) {
    const t = THEMES[themeKey] || THEMES.ember;
    const root = document.documentElement;
    if (instant || isReduced) root.classList.add('notr');
    for (const [k, v] of Object.entries(t)) {
      root.style.setProperty(`--${k}`, v);
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', t.bgA);
    if (instant || isReduced) {
      void root.offsetWidth;
      root.classList.remove('notr');
    }
  }

  // Giant name rendering + --gk scaling measured against "Aero Drift"
  let refEmWidth = null;
  function measureWidthInEm(words) {
    const probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;left:-9999px;top:-9999px;visibility:hidden;font-family:"SG",system-ui,sans-serif;font-size:100px;font-weight:900;letter-spacing:-0.05em;line-height:1;white-space:nowrap;display:flex;';
    probe.innerHTML = `<span>${escapeHtml(words[0])}</span><span style="display:inline-block;width:0.26em"></span><span>${escapeHtml(words[1])}</span>`;
    document.body.appendChild(probe);
    const emW = probe.getBoundingClientRect().width / 100;
    probe.remove();
    return emW || 1;
  }

  function updateGk(words) {
    if (!refEmWidth) refEmWidth = measureWidthInEm(['Aero', 'Drift']);
    const curEm = measureWidthInEm(words);
    const gk = Math.min(1, refEmWidth / curEm);
    document.documentElement.style.setProperty('--gk', gk.toFixed(4));
  }

  function buildGiantMarkup(words) {
    const makeWord = w => `<span class="w">${[...w].map(ch => `<span class="ch">${escapeHtml(ch)}</span>`).join('')}</span>`;
    return `${makeWord(words[0])}<span class="sp"></span>${makeWord(words[1])}`;
  }

  function updateAvatar(item) {
    avatarFitEl.style.paddingTop = `${(100 / item.ar).toFixed(4)}%`;
    avatarFitEl.innerHTML = fitImageMarkup(item, { isHero: false, eager: true });
  }

  function updateRailAndPill(idx, instant = false) {
    const thumb = thumbButtons[idx];
    if (!thumb) return;
    thumbButtons.forEach((b, j) => {
      const on = j === idx;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });

    const viewW = railEl.clientWidth;
    const trackW = trackEl.scrollWidth;
    const thumbCentre = thumb.offsetLeft + thumb.offsetWidth * 0.5;
    const offset = Math.max(0, Math.min(thumbCentre - viewW * 0.5, Math.max(0, trackW - viewW)));
    if (instant || isReduced) {
      const prev = trackEl.style.transition;
      trackEl.style.transition = 'none';
      trackEl.style.transform = `translateX(${-offset}px)`;
      void trackEl.offsetWidth;
      trackEl.style.transition = prev;
    } else {
      trackEl.style.transform = `translateX(${-offset}px)`;
    }

    const pillX = thumbCentre - pillEl.offsetWidth * 0.5;
    if (instant || isReduced) {
      pillEl.getAnimations().forEach(a => a.cancel());
      pillEl.style.transform = `translateX(${pillX}px)`;
    } else {
      const curTransform = getComputedStyle(pillEl).transform;
      pillEl.getAnimations().forEach(a => a.cancel());
      pillEl.animate(
        [
          { transform: curTransform && curTransform !== 'none' ? curTransform : `translateX(${pillX}px)` },
          { transform: `translateX(${pillX}px)` }
        ],
        { duration: 750, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
      );
    }

    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === items.length - 1;
  }

  function slideReplace(el, newText, delayMs = 0) {
    if (!el) return;
    if (isReduced) {
      el.textContent = newText;
      return;
    }
    el.getAnimations().forEach(a => a.cancel());
    const outAnim = el.animate(
      [
        { transform: 'translateY(0%)', opacity: 1 },
        { transform: 'translateY(-100%)', opacity: 0 }
      ],
      { duration: 260, delay: delayMs, easing: 'ease-in', fill: 'forwards' }
    );
    outAnim.finished.then(() => {
      el.textContent = newText;
      el.animate(
        [
          { transform: 'translateY(100%)', opacity: 0 },
          { transform: 'translateY(0%)', opacity: 1 }
        ],
        { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }
      );
    }).catch(() => {});
  }

  function applyTextsInstant(item) {
    modelNumEl.textContent = item.num;
    modelNameEl.textContent = item.name;
    modelSubEl.textContent = item.subtitle;
    featLoadEl.textContent = item.load;
    featBoltEl.textContent = item.row2Val;
    featBoltKeyEl.textContent = item.row2Key;
    featMatEl.textContent = item.row3Val;
    featMatKeyEl.textContent = item.row3Key;
    prodDescEl.textContent = item.description;
    document.title = `${item.name} — Aarush Enterprises`;
    updateQuoteButton(item);
    updateAvatar(item);
  }

  function go(nextIdx) {
    if (nextIdx < 0 || nextIdx >= items.length || nextIdx === cur) return;
    if (busy && !isReduced) {
      queuedIdx = nextIdx;
      return;
    }

    const prevIdx = cur;
    const prevItem = items[prevIdx];
    const nextItem = items[nextIdx];
    const dir = nextIdx > prevIdx ? 1 : -1;
    cur = nextIdx;

    if (isReduced) {
      shoeLayers[prevIdx].classList.remove('on');
      shoeLayers[nextIdx].classList.add('on');
      applyTheme(nextItem.theme, true);
      updateGk(nextItem.giant);
      giantEl.innerHTML = buildGiantMarkup(nextItem.giant);
      applyTextsInstant(nextItem);
      updateRailAndPill(nextIdx, true);
      liveRegionEl.textContent = `${nextItem.num} ${nextItem.name}, ${nextItem.row3Val}, ${nextItem.price > 0 ? `approx ₹${nextItem.price}` : 'price on request'}`;
      if (!specBackdrop.hidden) renderSpecSheet(nextItem);
      return;
    }

    busy = true;
    const myToken = ++swapToken;

    // Theme glides over 1.1s
    applyTheme(nextItem.theme, false);

    // Shadow dip
    shadowEl.animate(
      [{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }],
      { duration: 1100, easing: 'ease-in-out' }
    );

    // Old shoe out (380ms) -> new shoe in (820ms delayed 380ms), no cross-fade overlap
    const oldLayer = shoeLayers[prevIdx];
    const newLayer = shoeLayers[nextIdx];
    oldLayer.getAnimations().forEach(a => a.cancel());
    newLayer.getAnimations().forEach(a => a.cancel());

    const outAnim = oldLayer.animate(
      [
        { transform: 'translateX(0) rotate(0deg)', opacity: 1 },
        { transform: `translateX(${-dir * 34}%) rotate(${-dir * 7}deg)`, opacity: 0 }
      ],
      { duration: 380, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' }
    );
    outAnim.finished.then(() => {
      oldLayer.classList.remove('on');
      oldLayer.style.opacity = '';
      outAnim.cancel();
    }).catch(() => {});

    newLayer.classList.add('on');
    const inAnim = newLayer.animate(
      [
        { transform: `translateX(${dir * 34}%) rotate(${dir * 7}deg)`, opacity: 0 },
        { transform: 'translateX(0) rotate(0deg)', opacity: 1 }
      ],
      { duration: 820, delay: 380, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
    );

    // Giant name swap
    const oldLetters = [...giantEl.querySelectorAll('.ch')];
    const sinkPromises = oldLetters.map((ch, k) => {
      const curT = getComputedStyle(ch).transform;
      ch.getAnimations().forEach(a => a.cancel());
      return ch.animate(
        [
          { transform: curT && curT !== 'none' ? curT : 'translateY(0%)' },
          { transform: 'translateY(105%)' }
        ],
        { duration: 320, delay: k * 16, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }
      ).finished;
    });

    Promise.all(sinkPromises).then(() => {
      if (myToken !== swapToken) return;
      updateGk(nextItem.giant);
      giantEl.innerHTML = buildGiantMarkup(nextItem.giant);
      const newLetters = [...giantEl.querySelectorAll('.ch')];
      newLetters.forEach((ch, k) => {
        ch.animate(
          [{ transform: 'translateY(105%)' }, { transform: 'translateY(0%)' }],
          { duration: 820, delay: k * 34, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }
        );
      });
    }).catch(() => {});

    // Text slides
    slideReplace(modelNumEl, nextItem.num, 0);
    slideReplace(modelNameEl, nextItem.name, 20);
    slideReplace(modelSubEl, nextItem.subtitle, 40);
    if (prevItem.load !== nextItem.load) slideReplace(featLoadEl, nextItem.load, 40);
    if (prevItem.row2Val !== nextItem.row2Val) slideReplace(featBoltEl, nextItem.row2Val, 70);
    if (prevItem.row2Key !== nextItem.row2Key) slideReplace(featBoltKeyEl, nextItem.row2Key, 70);
    if (prevItem.row3Val !== nextItem.row3Val) slideReplace(featMatEl, nextItem.row3Val, 100);
    if (prevItem.row3Key !== nextItem.row3Key) slideReplace(featMatKeyEl, nextItem.row3Key, 100);

    prodDescEl.textContent = nextItem.description;
    document.title = `${nextItem.name} — Aarush Enterprises`;
    updateQuoteButton(nextItem);
    updateAvatar(nextItem);
    updateRailAndPill(nextIdx, false);
    liveRegionEl.textContent = `${nextItem.num} ${nextItem.name}, ${nextItem.row3Val}, ${nextItem.price > 0 ? `approx ₹${nextItem.price}` : 'price on request'}`;
    if (!specBackdrop.hidden) renderSpecSheet(nextItem);

    inAnim.finished.then(() => {
      busy = false;
      if (queuedIdx !== null && queuedIdx !== cur) {
        const q = queuedIdx;
        queuedIdx = null;
        go(q);
      } else {
        queuedIdx = null;
      }
    }).catch(() => { busy = false; });
  }

  // Wheel / trackpad stepping (section 7)
  let wheelHist = [];
  let prevDelta = 0;
  let lastWheelTime = 0;
  let lastDir = 0;
  let armed = true;
  let lastStepAt = 0;
  let pendingStepDir = 0;
  let pendingTimer = null;

  function requestStep(dir) {
    const now = performance.now();
    const elapsed = now - lastStepAt;
    if (elapsed >= 1200) {
      lastStepAt = now;
      pendingStepDir = 0;
      if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
      go(cur + dir);
    } else {
      pendingStepDir = dir;
      if (!pendingTimer) {
        pendingTimer = setTimeout(() => {
          pendingTimer = null;
          if (pendingStepDir) {
            const d = pendingStepDir;
            pendingStepDir = 0;
            lastStepAt = performance.now();
            go(cur + d);
          }
        }, 1200 - elapsed);
      }
    }
  }

  window.addEventListener('wheel', e => {
    if (isMobile) return;
    if (!specBackdrop.hidden || e.target.closest('#specBackdrop')) return;
    if (document.getElementById('md')?.classList.contains('open')) return;
    if (!e.target.closest('#stage')) return;

    const scale = e.deltaMode === 1 ? 33 : (e.deltaMode === 2 ? window.innerHeight : 1);
    const dx = e.deltaX * scale;
    const dy = e.deltaY * scale;
    const onRail = Boolean(e.target.closest('#rail'));
    const horizontalIntent = Math.abs(dx) > Math.abs(dy);
    if (!onRail && !horizontalIntent) return;

    e.preventDefault();
    stopAutoplay();

    const now = performance.now();
    const main = horizontalIntent ? dx : dy;
    const a = Math.abs(main);
    if (a < 0.5) return;
    const dir = main > 0 ? 1 : -1;

    if (now - lastWheelTime > 180 || dir !== lastDir) {
      wheelHist = [];
      armed = true;
    } else if (a < prevDelta * 0.97) {
      armed = true;
    }

    lastWheelTime = now;
    lastDir = dir;
    prevDelta = a;

    const recent = wheelHist.slice(-4);
    const avg = recent.length ? recent.reduce((s, v) => s + v, 0) / recent.length : 0;

    if (armed && (wheelHist.length === 0 || a > avg * 1.35 + 2)) {
      armed = false;
      requestStep(dir);
    } else if (wheelHist.length >= 2 && a >= avg * 0.98 && a >= 8 && (now - lastStepAt >= 1200)) {
      requestStep(dir);
    }

    wheelHist.push(a);
    if (wheelHist.length > 8) wheelHist.shift();
  }, { passive: false });

  // Arrows, Keyboard shortcuts, Touch swipe
  prevBtn.addEventListener('click', () => { stopAutoplay(); go(cur - 1); });
  nextBtn.addEventListener('click', () => { stopAutoplay(); go(cur + 1); });

  let touchX0 = 0, touchY0 = 0;
  stageEl.addEventListener('touchstart', e => {
    if (!e.touches.length) return;
    touchX0 = e.touches[0].clientX;
    touchY0 = e.touches[0].clientY;
  }, { passive: true });
  stageEl.addEventListener('touchend', e => {
    if (!e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchX0;
    const dy = e.changedTouches[0].clientY - touchY0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      stopAutoplay();
      go(cur + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  // Spec sheet modal
  let lastFocusBeforeSpec = null;
  function renderSpecSheet(item) {
    specSubEl.textContent = item.subtitle;
    specTitleEl.textContent = `${item.num} · ${item.name}`;
    specPriceEl.textContent = item.price > 0 ? `~₹${item.price} / pc approx.` : 'Get quote';
    specMoqEl.textContent = item.moq ? `MOQ: ${item.moq} Piece` : 'MOQ: On request';
    specDescEl.textContent = item.fullDescription;
    specTableEl.innerHTML = item.specs.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v || 'On request')}</td></tr>`).join('');
    updateQuoteButton(item);
  }

  function openSpecSheet() {
    stopAutoplay();
    lastFocusBeforeSpec = document.activeElement;
    renderSpecSheet(items[cur]);
    specBackdrop.hidden = false;
    specCloseBtn.focus();
  }

  function closeSpecSheet() {
    if (specBackdrop.hidden) return;
    specBackdrop.hidden = true;
    lastFocusBeforeSpec?.focus();
  }

  specBtn?.addEventListener('click', openSpecSheet);
  specCloseBtn?.addEventListener('click', closeSpecSheet);
  specBackdrop?.addEventListener('click', e => {
    if (e.target === specBackdrop) closeSpecSheet();
  });
  callLink?.addEventListener('click', () => stopAutoplay());

  window.addEventListener('keydown', e => {
    if (!specBackdrop.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeSpecSheet();
      } else if (e.key === 'Tab') {
        const focusables = [...specPanel.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])')].filter(el => !el.disabled);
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
      return;
    }

    if (document.getElementById('md')?.classList.contains('open')) return;
    if (window.scrollY > stageEl.offsetHeight * 0.55) return;

    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stopAutoplay();
      go(cur - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stopAutoplay();
      go(cur + 1);
    } else if ((e.key === 'x' || e.key === 'X') && specBtn) {
      e.preventDefault();
      openSpecSheet();
    } else if ((e.key === 'y' || e.key === 'Y') && callLink) {
      e.preventDefault();
      stopAutoplay();
      callLink.click();
    } else if ((e.key === 'b' || e.key === 'B') && quoteBtn) {
      e.preventDefault();
      triggerAddToQuote();
    }
  });

  // Add to quote + flyer (section 9)
  function squishKey() {
    if (isReduced) return;
    quoteKeyEl.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.28, 0.8)' },
        { transform: 'scale(0.9, 1.1)' },
        { transform: 'scale(1)' }
      ],
      { duration: 520, easing: 'ease-out' }
    );
  }

  function triggerAddToQuote() {
    stopAutoplay();
    const item = items[cur];
    const alreadyIn = quoteIds.includes(item.productId);

    if (alreadyIn) {
      squishKey();
      liveRegionEl.textContent = `${item.name} is already in quote list (${quoteIds.length} of 12).`;
      return;
    }

    const prevCount = quoteIds.length;
    quoteIds.push(item.productId);
    saveQuoteIds();

    if (isReduced) {
      renderQuoteProgress(false, prevCount);
      updateQuoteButton(item);
      liveRegionEl.textContent = `Added ${item.name} to quote list (${quoteIds.length} of 12).`;
      return;
    }

    const shoeRect = shoeWrapEl.getBoundingClientRect();
    const keyRect = quoteKeyEl.getBoundingClientRect();

    // Clone current fitBox as fixed flyer
    const curFitBox = shoeLayers[cur].querySelector('.fitBox');
    const flyer = document.createElement('div');
    flyer.className = 'flyer';
    flyer.style.width = `${shoeRect.width}px`;
    flyer.style.height = `${shoeRect.height}px`;
    flyer.style.left = '0px';
    flyer.style.top = '0px';
    flyer.style.transformOrigin = '0 0';
    flyer.innerHTML = curFitBox ? `<div class="fitBox" style="${curFitBox.getAttribute('style')}">${curFitBox.innerHTML}</div>` : '';
    document.body.appendChild(flyer);

    const sx = shoeRect.left;
    const sy = shoeRect.top;
    const ex = keyRect.left + keyRect.width * 0.5 - shoeRect.width * 0.05;
    const ey = keyRect.top + keyRect.height * 0.5 - shoeRect.height * 0.05;
    const cx = (sx + ex) * 0.5 + (ex - sx) * 0.1;
    const cy = Math.min(sy, ey) - 160;

    const frames = [];
    const steps = 16;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const mt = 1 - t;
      const x = mt * mt * sx + 2 * mt * t * cx + t * t * ex;
      const y = mt * mt * sy + 2 * mt * t * cy + t * t * ey;
      const sc = 1 - 0.9 * t;
      const rot = -18 * t;
      frames.push({
        transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`,
        opacity: t > 0.92 ? 0 : 1
      });
    }

    const flyAnim = flyer.animate(frames, {
      duration: 950,
      easing: 'cubic-bezier(.45,0,.35,1)',
      fill: 'forwards'
    });

    flyAnim.finished.then(() => {
      flyer.remove();
      renderQuoteProgress(true, prevCount);
      updateQuoteButton(item);
      squishKey();
      quoteBadgeEl.animate(
        [{ transform: 'scale(0)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }],
        { duration: 480, easing: 'ease-out', fill: 'forwards' }
      );
      liveRegionEl.textContent = `Added ${item.name} to quote list (${quoteIds.length} of 12).`;
    }).catch(() => flyer.remove());
  }

  quoteBtn?.addEventListener('click', triggerAddToQuote);
  specAddQuoteBtn?.addEventListener('click', triggerAddToQuote);

  // Hover parallax + idle float (section 8 — single rAF loop, zero layout reads)
  const pxEls = [...document.querySelectorAll('.px')].map(el => ({
    el,
    d: Number(el.dataset.d || 0)
  }));

  let cachedU = computeU();
  function computeU() {
    return isMobile
      ? Math.min(window.innerWidth / 430, window.innerHeight / 860)
      : Math.min(window.innerWidth / 1440, window.innerHeight / 900);
  }

  let targetMx = 0, targetMy = 0, mx = 0, my = 0;
  if (finePointer) {
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      targetMx = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMy = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    document.addEventListener('mouseleave', () => {
      targetMx = 0;
      targetMy = 0;
    });
  }

  let floatStartAt = 0;
  function rafTick(now) {
    const stageVisible = stageEl.getBoundingClientRect().bottom > 0;
    if (!isReduced && stageVisible) {
      if (!isMobile && finePointer) {
        mx += (targetMx - mx) * 0.07;
        my += (targetMy - my) * 0.07;
        for (const item of pxEls) {
          item.el.style.translate = `${(-mx * item.d * cachedU).toFixed(2)}px ${(-my * item.d * 0.6 * cachedU).toFixed(2)}px`;
        }
      } else {
        mx = 0;
        my = 0;
      }

      const bob = introDone ? Math.sin(((now - floatStartAt) / 1000) * (Math.PI * 2 / 4.2)) : 0;
      const tiltX = isMobile ? 0 : mx * 8 * cachedU;
      const rotY = isMobile ? 0 : mx * 9;
      const rotX = isMobile ? 0 : -my * 5;
      shoeFloatEl.style.transform = `translate3d(${tiltX.toFixed(2)}px, ${(bob * -7 * cachedU).toFixed(2)}px, 0) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg)`;
      shadowEl.style.scale = `${(1 + bob * 0.05).toFixed(4)} 1`;
    }
    requestAnimationFrame(rafTick);
  }

  function startAutoplay() {
    if (isReduced || autoplayStopped || autoplayTimer) return;
    autoplayTimer = setInterval(() => {
      if (autoplayStopped || !specBackdrop.hidden || document.hidden) return;
      if (stageEl.getBoundingClientRect().bottom <= 40) return;
      if (document.getElementById('md')?.classList.contains('open')) return;
      go((cur + 1) % items.length);
    }, 4200);
  }

  function stopAutoplay() {
    autoplayStopped = true;
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
  }

  window.addEventListener('resize', () => {
    isMobile = mobileQuery.matches;
    cachedU = computeU();
    updateGk(items[cur].giant);
    updateRailAndPill(cur, true);
    if (isMobile) {
      pxEls.forEach(p => { p.el.style.translate = ''; });
    }
  });

  reducedQuery.addEventListener('change', e => {
    isReduced = e.matches;
    if (isReduced) stopAutoplay();
  });

  // Load intro (section 10)
  applyTheme(items[cur].theme, true);
  giantEl.innerHTML = buildGiantMarkup(items[cur].giant);
  applyTextsInstant(items[cur]);
  renderQuoteProgress(false);

  const startImg = shoeLayers[cur].querySelector('img');
  const waitFonts = document.fonts?.load
    ? Promise.all([
        document.fonts.load("600 16px 'SG'"),
        document.fonts.load("900 48px 'SG'")
      ]).catch(() => {})
    : Promise.resolve();
  const waitImg = startImg && startImg.decode ? startImg.decode().catch(() => {}) : Promise.resolve();
  const waitMax = new Promise(r => setTimeout(r, 2500));
  const waitFailsafe = new Promise(r => setTimeout(r, 4000));

  await Promise.race([Promise.all([waitFonts, waitImg]), waitMax, waitFailsafe]);

  updateGk(items[cur].giant);
  updateRailAndPill(cur, true);
  stageEl.classList.remove('pre');

  if (isReduced) {
    introDone = true;
    return;
  }

  // WAAPI intro timeline (fill: 'backwards')
  const giantChars = [...giantEl.querySelectorAll('.ch')];
  giantChars.forEach((ch, k) => {
    ch.animate(
      [{ transform: 'translateY(105%)' }, { transform: 'translateY(0%)' }],
      { duration: 1000, delay: 120 + k * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }
    );
  });

  shoeWrapEl.animate(
    [
      { opacity: 0, transform: 'translate(-50%, calc(-50% - 14%)) scale(.94) rotate(-4deg)' },
      { opacity: 1, offset: 0.35 },
      { transform: 'translate(-50%, calc(-50% + 1.2%)) scale(1.005) rotate(.4deg)', offset: 0.72 },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1) rotate(0deg)' }
    ],
    { duration: 1500, delay: 380, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'backwards' }
  );

  shadowEl.animate(
    [
      { opacity: 0, transform: 'translate(-50%, -50%) scale(.5, .6)' },
      { opacity: 1, transform: 'translate(-50%, -50%) scale(1, 1)' }
    ],
    { duration: 1300, delay: 520, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
  );

  const fadeUp = (el, delay, dist = 14) => {
    if (!el) return null;
    return el.animate(
      [
        { opacity: 0, transform: `translateY(calc(${dist} * var(--u)))` },
        { opacity: 1, transform: 'translateY(0)' }
      ],
      { duration: 800, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
    );
  };

  // Account & Brand use .tl / .tr (transform none), while .desc / .ship / .act-x / .act-y / .act-b may carry base transform
  const fadeUpPos = (el, delay, dist, baseTransform = '') => {
    if (!el) return null;
    return el.animate(
      [
        { opacity: 0, transform: `${baseTransform} translateY(calc(${dist} * var(--u)))`.trim() },
        { opacity: 1, transform: baseTransform || 'none' }
      ],
      { duration: 800, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
    );
  };

  fadeUp(document.querySelector('.acct'), 650, 14);
  fadeUpPos(document.querySelector('.hero-nav-pill'), 690, 12, isMobile ? '' : 'translateX(-50%)');
  fadeUp(document.querySelector('.brand-word'), 720, 14);
  document.querySelectorAll('.head-row, .feat-row').forEach((row, k) => fadeUp(row, 800 + k * 90, 12));
  fadeUpPos(prodDescEl, 1000, 14, '');
  const lastActAnim = fadeUp(document.querySelector('.hero-trust-strip'), 1080, 14);

  const popTargets = [prevBtn, ...thumbButtons, nextBtn];
  popTargets.forEach((el, k) => {
    const isSel = el === thumbButtons[cur];
    const lift = isSel ? `translateY(calc(${isMobile ? -17 : -31} * var(--u)))` : '';
    el.animate(
      [
        { opacity: 0, transform: `${lift} scale(.55)`.trim() },
        { opacity: 1, transform: `${lift} scale(1)`.trim() }
      ],
      { duration: 700, delay: 760 + k * 55, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }
    );
  });

  const pillX = pillEl.style.transform || '';
  pillEl.animate(
    [
      { opacity: 1, transform: pillX, clipPath: 'inset(60% 0 0 0 round 999px)' },
      { opacity: 1, transform: pillX, clipPath: 'inset(0 round 999px)' }
    ],
    { duration: 700, delay: 980, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
  );

  requestAnimationFrame(rafTick);
  (lastActAnim?.finished || Promise.resolve()).then(() => {
    introDone = true;
    floatStartAt = performance.now();
    startAutoplay();
  }).catch(() => {
    introDone = true;
    floatStartAt = performance.now();
  });
}

function populateSEO(items) {
  const list = document.getElementById('seoList');
  if (list) {
    list.innerHTML = items.map(it => {
      const priceTxt = it.price > 0 ? `~₹${it.price} / pc approx.` : 'Price on request';
      return `<li>${escapeHtml(it.num)} ${escapeHtml(it.name)} — ${escapeHtml(it.categoryName)} (${escapeHtml(it.row3Val)}), ${priceTxt}</li>`;
    }).join('');
  }

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Aarush Enterprises — Range Selector',
    numberOfItems: items.length,
    itemListElement: items.map((it, idx) => {
      const offer = {
        '@type': 'Offer',
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
        description: it.price > 0 ? `Approximate price: ~₹${it.price} per piece` : 'Price on request'
      };
      if (it.price > 0) offer.price = String(it.price);
      return {
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'Product',
          name: it.name,
          category: it.categoryName,
          material: it.row3Val,
          description: it.fullDescription,
          offers: offer
        }
      };
    })
  };
  const s = document.createElement('script');
  s.type = 'application/ld+json';
  s.textContent = JSON.stringify(ld);
  document.head.appendChild(s);
}

boot().catch(err => {
  console.error('Range boot error:', err);
  document.getElementById('stage')?.classList.remove('pre');
});
