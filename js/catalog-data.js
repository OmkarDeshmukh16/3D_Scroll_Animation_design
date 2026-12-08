// Loads ./data/products.json, computes chapter summaries, and builds SEO semantic list + JSON-LD

export async function loadCatalog({ skipSEO = false } = {}) {
  const res = await fetch('./data/products.json');
  if (!res.ok) throw new Error(`Failed to load catalog (${res.status})`);
  const data = await res.json();

  const catMap = new Map(data.categories.map(c => [c.id, c]));
  const prodMap = new Map(data.products.map(p => [p.id, p]));
  const slugMap = new Map(data.products.map(p => [p.slug, p]));

  // Attach categoryName and keep exact original listing order
  const products = data.products.map(p => ({
    ...p,
    categoryName: catMap.get(p.categoryId)?.name || p.categoryId
  }));

  // Compute chapter summaries preserving listing order
  const chapters = data.chapters.map(ch => {
    const chProducts = products.filter(p => ch.categoryIds.includes(p.categoryId));
    const priced = chProducts.map(p => p.price).filter(v => v > 0);
    let priceRange = 'Price on request';
    if (priced.length) {
      const min = Math.min(...priced);
      const max = Math.max(...priced);
      priceRange = min === max ? `≈ ₹${min} / piece` : `₹${min} – ₹${max} approx. / pc`;
    }
    return {
      ...ch,
      products: chProducts,
      featuredProducts: chProducts.slice(0, 5), // Exact old site listing order, max 5
      count: chProducts.length,
      priceRange
    };
  });

  // Category counts for Act 2 chips
  const categoryCounts = {};
  products.forEach(p => {
    categoryCounts[p.categoryId] = (categoryCounts[p.categoryId] || 0) + 1;
  });

  if (!skipSEO) {
    injectSEO(data._meta, data.categories, products);
  }

  return {
    meta: data._meta,
    chapters,
    categories: data.categories,
    categoryCounts,
    catMap,
    prodMap,
    slugMap,
    products
  };
}

export function formatPriceHtml(p) {
  return p.price > 0
    ? `₹${p.price} <small>approx. / piece</small>`
    : '<small>Price on request</small>';
}

export function formatPriceShort(p) {
  return p.price > 0 ? `≈ ₹${p.price} / pc` : 'On request';
}

export function createBrandMarkPlaceholder() {
  return `<div class="ph" aria-hidden="true"><svg width="56" height="56" viewBox="0 0 24 24" fill="none"><path d="M12 3v9m-3-7h6m-3 7l-5 3.5h10L12 12zM4 18.5h16a1.5 1.5 0 010 3H4a1.5 1.5 0 010-3z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
}

export function productImageHtml(p, loading = 'lazy') {
  if (!p.image) return createBrandMarkPlaceholder();
  return `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)} — ${escapeHtml(p.categoryName)}" loading="${loading}" referrerpolicy="no-referrer" data-fallback="brand">`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function injectSEO(meta, categories, products) {
  // Hidden crawlable semantic catalog list
  const seoContainer = document.getElementById('seo-catalog');
  if (seoContainer) {
    const grouped = categories.map(cat => {
      const items = products.filter(p => p.categoryId === cat.id);
      return `<li><h3>${escapeHtml(cat.name)}</h3><ul>${items.map(p => {
        const specs = p.specs.map(([k, v]) => `${escapeHtml(k)}: ${escapeHtml(v)}`).join('; ');
        const price = p.price > 0 ? `₹${p.price} approx. per piece` : 'Price on request';
        return `<li><a href="#product=${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a> — ${price}. ${escapeHtml(p.description)} ${specs ? `(${specs})` : ''}</li>`;
      }).join('')}</ul></li>`;
    }).join('');
    seoContainer.innerHTML = `<h2>Complete Product Catalog — ${escapeHtml(meta.company)}</h2><ul>${grouped}</ul>`;
  }

  // JSON-LD ItemList with Product + Offer only (no ratings or reviews; prices approximate)
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Aarush Enterprises — Levelling Feet, Leveling Pads & Anchor Studs',
    numberOfItems: products.length,
    itemListElement: products.map((p, idx) => {
      const offer = {
        '@type': 'Offer',
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
        description: p.price > 0
          ? `Approximate price: ₹${p.price} per piece (contact for bulk quote)`
          : 'Price on request',
        seller: {
          '@type': 'Organization',
          name: meta.company
        }
      };
      if (p.price > 0) {
        offer.price = String(p.price);
      }
      const productObj = {
        '@type': 'Product',
        name: p.name,
        category: p.categoryName,
        description: p.description,
        url: `#product=${p.slug}`,
        offers: offer
      };
      if (p.image) productObj.image = p.image;
      return {
        '@type': 'ListItem',
        position: idx + 1,
        item: productObj
      };
    })
  };

  let script = document.getElementById('catalog-jsonld');
  if (!script) {
    script = document.createElement('script');
    script.id = 'catalog-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(ld);
}
