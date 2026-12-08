// HUD themes: the look of your own match buttons, bars and panels. Only you see
// yours (like your music and sound pack). Plain data, so the menu, the shop and
// the server's catalogue checks can load it; the match HUD (ui/hud.ts) sets these
// as CSS variables, which the "HUD themes" block in style.css uses.

export interface HudTheme {
  id: string;
  name: string;
  /** Button and panel face (a colour or a CSS gradient). */
  face: string;
  /** Edges and the drop shadow under buttons. */
  edge: string;
  /** Words and icons on the buttons. */
  text: string;
  /** Corner rounding of buttons, in px. */
  radius?: number;
  /** A glow round buttons (CSS colour), for the bright themes. */
  glow?: string;
  /** A different lettering on the buttons. */
  font?: string;
}

export const HUD_THEMES: HudTheme[] = [
  { id: 'classic', name: 'Paper', face: '', edge: '', text: '' },
  { id: 'moss', name: 'Moss', face: '#d8efc0', edge: '#2f5a1e', text: '#1d3311', radius: 14 },
  { id: 'ocean', name: 'Deep sea', face: '#cdeeff', edge: '#134a7a', text: '#0d2e4f', radius: 14 },
  { id: 'night', name: 'Midnight', face: '#2a2340', edge: '#0e0a16', text: '#f4f1ff' },
  { id: 'candy', name: 'Candy', face: '#ffd6ec', edge: '#8a2a5c', text: '#5a1238', radius: 20 },
  { id: 'arcade', name: 'Arcade', face: '#1b1016', edge: '#00d8ff', text: '#ffe94a', radius: 2, glow: '#00d8ff', font: '"Courier New", ui-monospace, monospace' },
  { id: 'gold', name: 'Gold', face: 'linear-gradient(#fff2b0, #e0b23a)', edge: '#7a5a12', text: '#4a3206', radius: 12, glow: '#ffd84a' },
];

export function hudThemeById(id: string | undefined): HudTheme {
  return HUD_THEMES.find((h) => h.id === id) ?? HUD_THEMES[0];
}
