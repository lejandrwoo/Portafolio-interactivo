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

    <div class="lightbox" hidden role="dialog" aria-modal="true"></div>
    `
  );

  const filters = root.querySelector('.filters');
  const lb = root.querySelector('.lightbox');

  // Filtros de categoría
  filters.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    filters.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    sim.setFilter(btn.dataset.cat);
  });

  // Visor centrado (Lightbox) al hacer clic o tocar cualquier tarjeta
  let currentIdx = 0;

  function openLightbox(idx) {
    const list = sim.state.filtered;
    if (!list.length) return;
    currentIdx = (idx + list.length) % list.length;
    const item = list[currentIdx];

    // Pausar y silenciar videos de la cuadrícula mientras está abierto el visor centrado
    root.querySelectorAll('.gallery-grid video').forEach(v => {
      v.muted = true;
      v.pause();
    });

    lb.innerHTML = `
      <div class="lb-topbar">
        <span class="lb-counter">${currentIdx + 1} / ${list.length}</span>
        <button class="lb-close" aria-label="Cerrar vista ampliada" title="Cerrar (Esc)">
          <span>Cerrar</span>
          <strong>✕</strong>
        </button>
      </div>

      <button class="lb-nav prev" data-dir="-1" aria-label="Anterior" title="Anterior">‹</button>

      <div class="lb-stage" data-close-bg="true">
        <div class="lb-content">
          ${
            item.type === 'video'
              ? `<video src="${esc(item.url)}" controls autoplay loop playsinline preload="auto"></video>`
              : `<img src="${esc(item.url)}" alt="${esc(item.title)}" />`
          }
          <div class="lb-caption">
            <strong>${esc(item.title)}</strong>
            <span>${esc(item.tag)}</span>
          </div>
        </div>
      </div>

      <button class="lb-nav next" data-dir="1" aria-label="Siguiente" title="Siguiente">›</button>
    `;

    lb.hidden = false;
    document.body.style.overflow = 'hidden';

    const vid = lb.querySelector('video');
    if (vid) {
      vid.volume = 1;
      vid.muted = false;
      vid.play().catch(() => {
        vid.muted = true;
        vid.play().catch(() => {});
      });
    }
  }

  function closeLightbox() {
    if (lb.hidden) return;
    lb.querySelectorAll('video').forEach(v => {
      v.muted = true;
      v.pause();
    });
    lb.hidden = true;
    lb.innerHTML = '';
    document.body.style.overflow = '';

    // Reanudar reproducción silenciosa de los videos visibles en la galería
    root.querySelectorAll('.gallery-grid video').forEach(v => {
      v.muted = true;
      v.play().catch(() => {});
    });
  }

  lb.addEventListener('click', e => {
    const nav = e.target.closest('[data-dir]');
    if (nav) return openLightbox(currentIdx + Number(nav.dataset.dir));
    if (e.target.closest('.lb-close') || e.target === lb || e.target.dataset.closeBg === 'true') {
      closeLightbox();
    }
  });

  sim.on('open', ({ index }) => openLightbox(index));

  window.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') openLightbox(currentIdx + 1);
    if (e.key === 'ArrowLeft') openLightbox(currentIdx - 1);
  });
}
