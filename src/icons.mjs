export const icons = {
  check: '<path d="m5 12 4 4L19 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm-8 4.5 8 4.5 8-4.5M12 12v9"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5m0 6v5h-5m-6 0H4v-5"/>',
  seat: '<path d="M5 12V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5M4 12h16v5H4zm2 5v3m12-3v3"/>',
  screen: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3m-4 0h8"/>',
  light: '<path d="M8.5 15c0-2-2.5-2.8-2.5-6a6 6 0 1 1 12 0c0 3.2-2.5 4-2.5 6zm.5 3h6m-5 3h4"/>',
  sign: '<rect x="4" y="5" width="16" height="9" rx="1"/><path d="M8 14v6m8-6v6M8 9.5h8"/>',
  frame: '<path d="M4 20V5h16v15m-13 0V8h10v12M4 5l3 3m13-3-3 3"/>',
  wall: '<path d="M3 5h18v14H3zM3 12h18M8 5v7m8 0v7"/>',
  spark: '<path d="m12 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2 2-7Z"/>',
  scale: '<circle cx="8" cy="6" r="2"/><path d="M5 20v-5H4v-3a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3h-1v5m5-15h4v15h-4m0-10h2m-2 5h2"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18m-7 0v11"/>',
};

export const icon = (name) => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;

