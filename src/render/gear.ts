// Parachutes and ropes: team looks for the tools, so everyone in a match
// (online too) sees them. Looks only: every parachute falls exactly like the
// leaf, and every rope swings exactly like plain silk. Plain data, so the menu
// can load it without Pixi; drawn by drawChute (render/tardiView.ts) and
// drawRope (render/renderer.ts) in matches and by ui/cosmeticArt.ts in the
// menus. Prices in src/shop/catalog.ts: anything not listed there is free.
// Never rename an id once it has been sold.

import type { LookDef } from './faces';

export const CHUTES: LookDef[] = [
  { id: 'classic', name: 'Leaf' },
  { id: 'umbrella', name: 'Umbrella' },
  { id: 'dandelion', name: 'Dandelion' },
  { id: 'balloons', name: 'Balloons' },
  { id: 'mushroom', name: 'Toadstool' },
  { id: 'jellyfish', name: 'Jellyfish' },
];

export const ROPES: LookDef[] = [
  { id: 'classic', name: 'Silk' },
  { id: 'slime', name: 'Slime string' },
  { id: 'vine', name: 'Vine' },
  { id: 'liquorice', name: 'Liquorice' },
  { id: 'rainbow', name: 'Rainbow rope' },
  { id: 'gold', name: 'Gold chain' },
];
