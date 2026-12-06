// Íconos de línea (24x24). Son el reemplazo cuando el cliente todavía no tiene
// logo ni fotos. El config elige por nombre; un nombre desconocido cae en "estrella".
const PATHS = {
  rayo: '<path d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
  enchufe: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5"/>',
  herramienta: '<path d="M14.5 6.5a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3l8.500-8.500"/><path d="M14.5 6.500 17 4a4 4 0 0 1 3 7.500"/>',
  tornillo: '<path d="M7 3h10l-1 4H8zM10 7v11l2 3 2-3V7M10 10l4 1.500M10 14l4 1.500"/>',
  pintura: '<path d="M4 4h13v6H4zM17 6h3v6h-8v3M11 15h2v6h-2z"/>',
  caja: '<path d="M3 7.500 12 3l9 4.500v9L12 21l-9-4.500zM3 7.500 12 12l9-4.500M12 12v9"/>',
  camion: '<path d="M2 6h11v10H2zM13 10h4l4 3v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  globo: '<path d="M12 3a6 7 0 0 1 6 7c0 4-3.500 7-6 7s-6-3-6-7a6 7 0 0 1 6-7zM12 17c-1 2 1 2 0 4"/>',
  fiesta: '<path d="m4 20 4-11 7 7zM13 7c1-3 3-3 4-2M15 11c2-1 4 0 5 1M9 4v2M19 8h2"/>',
  torta: '<path d="M4 21h16v-8H4zM4 16c2 2 4-1 8 0s6 1 8 0M12 13V8M12 3v2"/>',
  hoja: '<path d="M5 19C5 9 11 4 20 4c0 10-5 15-13 14M5 21c2-6 6-9 10-11"/>',
  gota: '<path d="M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>',
  calendario: '<path d="M4 6h16v15H4zM4 10h16M8 3v5M16 3v5"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
  escudo: '<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6zM9 12l2 2 4-4"/>',
  chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>',
  estrella: '<path d="m12 3 2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.900z"/>',
};

export const ICON_NAMES = Object.keys(PATHS);

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] ?? PATHS.estrella}</svg>`;
}
