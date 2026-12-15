const esc = s =>
  String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const SOUND_ICON_OFF = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;
const SOUND_ICON_ON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;

export function createSimulation({ stage, portfolio }) {
  const state = {
    filter: 'all',
    filtered: portfolio.items,
  };

  const listeners = {};
  const on = (event, fn) => (listeners[event] ||= []).push(fn);
  const emit = (event, data) => (listeners[event] || []).forEach(fn => fn(data ?? state));

  const grid = document.createElement('div');
  grid.className = 'gallery-grid';
  stage.append(grid);

  // Desbloquear contexto de audio ante la primera interacción del usuario en la página
  const unlockAudio = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') ctx.resume();
      }
    } catch {}
  };
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });

  // Detectar si un video realmente contiene pista de audio
  function checkHasAudio(video) {
    if (typeof video.mozHasAudio !== 'undefined') return video.mozHasAudio;
    if (typeof video.webkitAudioDecodedByteCount !== 'undefined') {
      return video.webkitAudioDecodedByteCount > 0;
    }
    if (video.audioTracks && video.audioTracks.length > 0) return true;
    return false;
  }

  function setVideoAudio(video, enabled) {
    if (enabled) {
      video.removeAttribute('muted');
      video.defaultMuted = false;
      video.muted = false;
      video.volume = 1;
    } else {
      video.muted = true;
      video.setAttribute('muted', '');
    }
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        const video = entry.target;
        if (entry.isIntersecting) {
          if (!video.closest('.card.is-hovered')) {
            setVideoAudio(video, false);
          }
          video.play().catch(() => {});
        } else {
          setVideoAudio(video, false);
          video.pause();
        }
      });
    },
    { threshold: 0.15 }
  );

  function render() {
    state.filtered =
      state.filter === 'all'
        ? portfolio.items
        : portfolio.items.filter(item => item.category === state.filter);

    grid.innerHTML = state.filtered
      .map(
        (item, idx) => `
        <article class="card" data-idx="${idx}">
          <div class="card-inner">
            <div class="media-box">
              ${
                item.type === 'video'
                  ? `<video src="${esc(item.url)}" loop playsinline autoplay muted preload="auto"></video>
                     <span class="audio-badge" hidden title="Este video tiene audio">${SOUND_ICON_OFF}</span>
                     <span class="badge">VIDEO</span>`
                  : `<img src="${esc(item.url)}" alt="${esc(item.title)}" loading="lazy" />`
              }
            </div>
            <div class="card-meta">
              <h3>${esc(item.title)}</h3>
              <span>${esc(item.tag)}</span>
            </div>
          </div>
        </article>`
      )
      .join('');

    grid.querySelectorAll('.card').forEach(card => {
      const inner = card.querySelector('.card-inner');
      const video = card.querySelector('video');
      const audioBadge = card.querySelector('.audio-badge');

      if (video) {
        setVideoAudio(video, false);

        // Verificar si tiene audio cuando carga los datos o empieza a decodificar frames
        const detectAudio = () => {
          if (video.dataset.hasAudio === 'true') return;
          if (checkHasAudio(video)) {
            video.dataset.hasAudio = 'true';
            if (audioBadge) audioBadge.hidden = false;
          }
        };

        video.addEventListener('loadeddata', detectAudio);
        video.addEventListener('timeupdate', function onTime() {
          detectAudio();
          if (video.currentTime > 0.25) {
            video.removeEventListener('timeupdate', onTime);
          }
        });

        video.addEventListener('error', () => {
          const box = video.closest('.media-box');
          if (box && !box.querySelector('.video-error')) {
            box.insertAdjacentHTML(
              'beforeend',
              `<div class="video-error">Formato de video no soportado por el navegador.<br><small>Convierte este archivo a MP4 (H.264)</small></div>`
            );
          }
        });

        observer.observe(video);
        video.play().catch(() => {});
      }

      // Al pasar el mouse por encima: agrandar tarjeta sin salirse de los bordes y activar audio si tiene
      card.addEventListener('pointerenter', () => {
        const rect = card.getBoundingClientRect();
        const pad = 24;
        const scale = window.innerWidth < 768 ? 1.04 : 1.24;
        const extraW = (rect.width * (scale - 1)) / 2;

        let shiftX = 0;
        if (rect.left - extraW < pad) {
          shiftX = pad - (rect.left - extraW);
        } else if (rect.right + extraW > window.innerWidth - pad) {
          shiftX = window.innerWidth - pad - (rect.right + extraW);
        }

        inner.style.setProperty('--shift-x', `${shiftX.toFixed(1)}px`);
        inner.style.setProperty('--hover-scale', scale);
        card.classList.add('is-hovered');

        if (video) {
          // Revalidar por si no había terminado de decodificar antes
          if (video.dataset.hasAudio !== 'true' && checkHasAudio(video)) {
            video.dataset.hasAudio = 'true';
            if (audioBadge) audioBadge.hidden = false;
          }

          if (video.dataset.hasAudio === 'true') {
            setVideoAudio(video, true);
            if (audioBadge) {
              audioBadge.innerHTML = SOUND_ICON_ON;
              audioBadge.classList.add('playing');
            }
            video.play().catch(() => {
              // Si el navegador aún bloquea audio por falta de clic previo, mantiene imagen en movimiento
              setVideoAudio(video, false);
              if (audioBadge) {
                audioBadge.innerHTML = SOUND_ICON_OFF;
                audioBadge.classList.remove('playing');
              }
              video.play().catch(() => {});
            });
          }
        }
      });

      // Al salir del rango del mouse: volver suavemente a su posición inicial y silenciar
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-hovered');
        inner.style.setProperty('--shift-x', '0px');
        inner.style.setProperty('--hover-scale', '1');

        if (video) {
          setVideoAudio(video, false);
          if (audioBadge) {
            audioBadge.innerHTML = SOUND_ICON_OFF;
            audioBadge.classList.remove('playing');
          }
        }
      });
    });

    emit('change');
  }

  function setFilter(cat) {
    state.filter = cat;
    render();
  }

  render();

  return { state, on, setFilter };
}
