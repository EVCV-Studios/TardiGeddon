// Parachutes, ropes, shot trails and name tags: team looks for the tools and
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

/** Shot trails: how the team's shots trail behind them (render/renderer.ts drawTrail). */
export const TRAILS: LookDef[] = [
  { id: 'classic', name: 'Team dots' },
  { id: 'bubbles', name: 'Bubble trail' },
  { id: 'sparkles', name: 'Sparkles' },
  { id: 'hearts', name: 'Heart trail' },
  { id: 'notes', name: 'Music notes' },
  { id: 'rainbow', name: 'Rainbow trail' },
  { id: 'comet', name: 'Comet' },
];

/** Name tags: how the names over the team's tardis look (render/tardiView.ts drawTag). */
export const TAGS: LookDef[] = [
  { id: 'classic', name: 'Plain' },
  { id: 'bubble', name: 'Speech bubble' },
  { id: 'wood', name: 'Wooden sign' },
  { id: 'ribbon', name: 'Ribbon' },
  { id: 'neon', name: 'Neon' },
  { id: 'gold', name: 'Gold plate' },
];
