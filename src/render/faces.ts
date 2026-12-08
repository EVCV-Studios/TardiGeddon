// Faces and own-goal poses: team looks like hats and dances, so everyone in a
// match (online too) sees them. Looks only. Plain data, so the menu can load
// it without Pixi; drawn by drawFace (render/tardiView.ts) in matches and by
// ui/mascot.ts in the menus. Prices in src/shop/catalog.ts: anything not
// listed there is free. Never rename an id once it has been sold.

export interface LookDef {
  id: string;
  name: string;
}

/** Each face has its own take on every reaction (aim, hit, falling, winning, own goal). */
export const FACES: LookDef[] = [
  { id: 'classic', name: 'Classic' },
  { id: 'sleepy', name: 'Sleepy' },
  { id: 'cyclops', name: 'Cyclops' },
  { id: 'derp', name: 'Derp' },
  { id: 'grumpy', name: 'Grumpy' },
  { id: 'sparkle', name: 'Sparkle' },
  { id: 'shades', name: 'Cool shades' },
];

/** What fills the screen when the team scores an own goal. */
export const OOPS_POSES: LookDef[] = [
  { id: 'classic', name: 'Can’t look' },
  { id: 'facepalm', name: 'Facepalm' },
  { id: 'flag', name: 'White flag' },
  { id: 'leaf', name: 'Hide under a leaf' },
  { id: 'whistle', name: 'Wasn’t me' },
];

export function faceById(id: string | undefined): LookDef {
  return FACES.find((f) => f.id === id) ?? FACES[0];
}

export function oopsById(id: string | undefined): LookDef {
  return OOPS_POSES.find((f) => f.id === id) ?? OOPS_POSES[0];
}
