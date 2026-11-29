const ICON = {
  bip: '<ellipse cx="8" cy="15" rx="3" ry="5"/><ellipse cx="16" cy="9" rx="3" ry="5"/>',
  tool: '<path d="M12 3 18 14Q18 21 12 21 6 21 6 14Z"/>',
  ooa: '<circle cx="9" cy="15" r="5" fill="none" stroke-width="2"/><path d="M12 12 20 4M14 4h6v6" fill="none" stroke-width="2"/>',
  fire: '<path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 2 3-6Z"/>',
  hunt: '<path d="M4 20 17 7" stroke-width="2" fill="none"/><path d="m14 4 7-1-1 7Z"/>',
  sym: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" fill="none" stroke-width="2" stroke-dasharray="3 3"/>',
  mix: '<circle cx="9" cy="12" r="6" fill="none" stroke-width="2"/><circle cx="15" cy="12" r="6" fill="none" stroke-width="2"/>',
  farm: '<path d="M12 22V8" stroke-width="2" fill="none"/><ellipse cx="12" cy="5" rx="2" ry="3"/><ellipse cx="8" cy="10" rx="2" ry="3" transform="rotate(-30 8 10)"/><ellipse cx="16" cy="10" rx="2" ry="3" transform="rotate(30 16 10)"/><ellipse cx="8" cy="15" rx="2" ry="3" transform="rotate(-30 8 15)"/><ellipse cx="16" cy="15" rx="2" ry="3" transform="rotate(30 16 15)"/>'
};
export const ico = k => `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="0" stroke-linecap="round" aria-hidden="true">${ICON[k] || ''}</svg>`;
