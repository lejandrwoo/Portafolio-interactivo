import { OWNER, CATEGORIES } from '../simulation/parameters.js';

const esc = s =>
  String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createLabPanel({ root, sim }) {
  root.insertAdjacentHTML(
    'afterbegin',
    `
    <header class="site-header">
      <div class="header-inner">
        <div class="profile-row">
          <div class="profile">
            <h1>${esc(OWNER.name)}</h1>
            <p class="role">${esc(OWNER.role)}</p>
            <p class="bio">${esc(OWNER.bio)}</p>
          </div>
          <a class="social-link" href="${esc(OWNER.instagram)}" target="_blank" rel="noopener noreferrer">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
            <span>${esc(OWNER.instagramHandle)}</span>
          </a>
        </div>

        <div class="controls-bar">
          <nav class="filters" aria-label="Categorías">
            ${CATEGORIES.map(
              c => `<button class="filter-btn ${c.id === 'all' ? 'active' : ''}" data-cat="${c.id}">${esc(c.label)}</button>`
            ).join('')}
          </nav>
        </div>
      </div>
    </header>
    `
  );

  const filters = root.querySelector('.filters');

  filters.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    filters.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    sim.setFilter(btn.dataset.cat);
  });
}
