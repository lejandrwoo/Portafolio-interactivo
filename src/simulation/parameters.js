// ─────────────────────────────────────────────────────────────
//  CONFIGURACIÓN DEL PORTAFOLIO
// ─────────────────────────────────────────────────────────────
export const OWNER = {
  name: 'Alejandro Muñoz Noriega',
  role: 'Animación · 3D · Composición · Arte',
  bio: 'Selección de proyectos de animación 2D/3D, rotoscopia, rigging, modelado, composición y diseño de personajes.',
  instagram: 'https://www.instagram.com/gabarato_ink/',
  instagramHandle: '@gabarato_ink',
};

// Categorías principales para los filtros
export const CATEGORIES = [
  { id: 'all', label: 'Todo' },
  { id: '2d', label: 'Animación 2D' },
  { id: '3d', label: '3D & Rigging' },
  { id: 'composition', label: 'Composición' },
  { id: 'art', label: 'Arte & Personajes' },
];

// Títulos personalizados opcionales (nombre exacto del archivo -> título en pantalla)
const CUSTOM_TITLES = {
  // Ejemplo:
  // '3D(2).mp4': 'Escena 3D Principal',
};

// Reglas de clasificación (Rotoscopia entra en '2d' pero conserva la etiqueta 'Rotoscopia')
const RULES = [
  { cat: '2d', label: 'Rotoscopia', keys: ['roto'] },
  { cat: '2d', label: 'Animación 2D', keys: ['2d'] },
  { cat: '3d', label: '3D & Rigging', keys: ['3d', 'rig', 'model', 'mocap', 'textur'] },
  { cat: 'composition', label: 'Composición', keys: ['comp', 'vfx'] },
  { cat: 'art', label: 'Arte & Personajes', keys: ['art', 'personaje', 'concept', 'diseno'] },
];

// Lectura automática de TODOS los archivos dentro de /multimedia
const files = import.meta.glob(
  '/multimedia/**/*.{png,jpg,jpeg,webp,gif,avif,svg,mp4,webm,m4v,ogv,mov}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  }
);

const norm = s =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const prettyTitle = filename => {
  if (CUSTOM_TITLES[filename]) return CUSTOM_TITLES[filename];

  const clean = filename
    .replace(/\.[^.]+$/, '') // quitar extensión (.mp4, .png, etc.)
    .replace(/(\s*\(\d+\)\s*)+/g, ' ') // quitar paréntesis simples o dobles como (2) (1), (6), (8)
    .replace(/[_-]+/g, ' ') // guiones por espacios
    .replace(/\s+\d+$/, '') // quitar números sueltos al final
    .replace(/\s+/g, ' ') // limpiar espacios dobles
    .trim();

  if (!clean) return 'Proyecto';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

const classify = path => {
  const cleanPath = norm(path.replace('/multimedia/', ''));
  for (const r of RULES) {
    if (r.keys.some(k => cleanPath.includes(k))) {
      return { category: r.cat, tag: r.label };
    }
  }
  return { category: 'art', tag: 'General' };
};

// Mezcla aleatoria (Fisher-Yates)
function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildPortfolio() {
  const rawItems = Object.keys(files)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((path, index) => {
      const filename = path.split('/').pop();
      const { category, tag } = classify(path);
      const isVideo = /\.(mp4|webm|m4v|ogv|mov)$/i.test(filename);

      return {
        id: index,
        url: files[path],
        filename,
        title: prettyTitle(filename),
        category,
        tag,
        type: isVideo ? 'video' : 'image',
      };
    });

  // Poner 3D(2) siempre de primero y mezclar aleatoriamente el resto
  const featuredIndex = rawItems.findIndex(item =>
    /^3d\s*\(2\)\./i.test(item.filename)
  );

  let items;
  if (featuredIndex !== -1) {
    const featured = rawItems[featuredIndex];
    const rest = rawItems.filter((_, idx) => idx !== featuredIndex);
    items = [featured, ...shuffle(rest)];
  } else {
    items = shuffle(rawItems);
  }

  return { items };
}
