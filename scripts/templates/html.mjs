// Small HTML helpers shared by the page templates.
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ENTITIES[ch]);

/** Element whose text comes from strings.json, so the language switch can replace it. */
export const tr = (strings, key, tag = 'span', attrs = '') => {
  if (!(key in strings)) throw new Error(`Missing string: ${key}`);
  return `<${tag} data-i18n="${key}"${attrs ? ' ' + attrs : ''}>${esc(strings[key])}</${tag}>`;
};

const ICON_PATHS = {
  external: 'M14 5h5v5M19 5l-8 8M11 7H6v11h11v-5',
  layers: 'M12 4l9 5-9 5-9-5zM3 14l9 5 9-5',
  spark: 'M12 3v6M12 15v6M3 12h6M15 12h6M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',
  signal: 'M5 19v-4M10 19v-8M15 19V7M20 19V4',
  cloud: 'M7 18a4 4 0 0 1-.5-8 6 6 0 0 1 11.6 1.5A3.5 3.5 0 0 1 17.5 18z',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  calendar: 'M4 7h16v13H4zM4 11h16M8 4v4M16 4v4',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  phone: 'M6 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z',
  pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  github: 'M9 19c-4 1.4-4-2-6-2.5M15 21v-3.5c0-1 .1-1.5-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.4 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21',
  linkedin: 'M5 9v10M5 5.5v.01M10 19v-6a3 3 0 0 1 6 0v6M10 19V9',
  chat: 'M4 5h16v11H9l-5 4z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  rotate: 'M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5',
};

export const icon = (name, size = 18) => {
  if (!ICON_PATHS[name]) throw new Error(`Unknown icon: ${name}`);
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${ICON_PATHS[name]}"/></svg>`;
};

export const list = (items, render) => items.map(render).join('\n');
