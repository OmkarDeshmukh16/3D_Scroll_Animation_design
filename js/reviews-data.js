// Verified customer reviews (kept verbatim from supplied records)

export const REVIEWS = [
  {
    id: 'rev-1',
    initial: 'A',
    name: 'Autegra System Private Limited',
    location: 'Pune, Maharashtra',
    stars: 5,
    date: '05-June-25',
    product: 'Stainless Steel Stud',
    badges: ['Response - Best', 'Quality - Best', 'Delivery - Best']
  },
  {
    id: 'rev-2',
    initial: 'S',
    name: 'Sathish',
    location: 'Salem, Tamil Nadu',
    stars: 5,
    date: '17-April-26',
    product: 'Leveling Pad',
    badges: []
  },
  {
    id: 'rev-3',
    initial: 'V',
    name: 'Vinay Ikhe',
    location: 'Shirwal, Maharashtra',
    stars: 5,
    date: '06-September-25',
    product: 'Leveling Mounts',
    badges: []
  },
  {
    id: 'rev-4',
    initial: 'K',
    name: 'KERSI Irani',
    location: 'Mumbai, Maharashtra',
    stars: 5,
    date: '11-March-25',
    product: 'Leveling Pad',
    badges: ['Response - Best', 'Quality - Best', 'Delivery - Best']
  },
  {
    id: 'rev-5',
    initial: 'S',
    name: 'Srinivas',
    location: 'Visakhapatnam, Andhra Pradesh',
    stars: 5,
    date: '06-December-21',
    product: 'Leg Leveler',
    badges: ['Response - Best']
  },
  {
    id: 'rev-6',
    initial: 'S',
    name: 'Suraj Uttam Supugade',
    location: 'Navi Mumbai, Maharashtra',
    stars: 5,
    date: '05-June-20',
    product: 'Key Tags',
    badges: ['Response - Best']
  },
  {
    id: 'rev-7',
    initial: 'M',
    name: 'Mr B. Naikwadi',
    location: 'Pune, Maharashtra',
    stars: 5,
    date: '26-November-23',
    product: 'Leveling Pad',
    badges: []
  }
];

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderReviewCard(r, { isClone = false } = {}) {
  const starsTxt = '★'.repeat(r.stars);
  const badgesHtml = r.badges.length
    ? `<div class="rev-badges">${r.badges.map(b => `<span class="rev-badge">${esc(b)}</span>`).join('')}</div>`
    : '';

  return `
    <article class="rev-card" ${isClone ? 'aria-hidden="true"' : ''}>
      <div class="rev-top">
        <div class="rev-avatar" aria-hidden="true">${esc(r.initial)}</div>
        <div class="rev-author">
          <h3>${esc(r.name)}</h3>
          <span class="rev-loc">${esc(r.location)}</span>
        </div>
      </div>
      <div class="rev-meta">
        <span class="rev-stars" aria-label="${r.stars} out of 5 stars">${starsTxt}</span>
        <span class="rev-date">${esc(r.date)}</span>
      </div>
      <div class="rev-product">
        <span class="rev-prod-label">Product Name :</span>
        <strong>${esc(r.product)}</strong>
      </div>
      ${badgesHtml}
    </article>`;
}

export function mountReviewsMarquee(trackEl) {
  if (!trackEl) return;
  const firstHalf = REVIEWS.map(r => renderReviewCard(r, { isClone: false })).join('');
  const secondHalf = REVIEWS.map(r => renderReviewCard(r, { isClone: true })).join('');
  trackEl.innerHTML = firstHalf + secondHalf;
}
