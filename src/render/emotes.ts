// Emotes: a quick reaction a player pops over one of their tardis during a match
// (online too). A fixed list, never free text, so there's nothing to moderate;
// a blocked player's emotes aren't shown. Plain data, so the menu, the shop and
// the server can load it without Pixi; drawn by Renderer.emote (render/renderer.ts).

export interface EmoteDef {
  id: string;
  icon: string;
  /** The words under the icon (English; shown through t()). */
  name: string;
  /** How it moves after popping up (everything pops; shop ones do a bit more). */
  anim?: 'wave' | 'shake' | 'bounce' | 'spin';
}

export const EMOTES: EmoteDef[] = [
  { id: 'thumbs', icon: '👍', name: 'Nice!' },
  { id: 'laugh', icon: '😂', name: 'Ha ha!' },
  { id: 'wave', icon: '👋', name: 'Hello!', anim: 'wave' },
  { id: 'gg', icon: '🤝', name: 'GG!', anim: 'bounce' },
  { id: 'cry', icon: '😭', name: 'Noooo!', anim: 'shake' },
  { id: 'salute', icon: '🫡', name: 'Respect.', anim: 'bounce' },
  { id: 'fire', icon: '🔥', name: 'On fire!', anim: 'bounce' },
  { id: 'mindblown', icon: '🤯', name: 'Mind blown!', anim: 'shake' },
  { id: 'crown', icon: '👑', name: 'Bow down!', anim: 'spin' },
];

export function emoteById(id: string | undefined): EmoteDef | undefined {
  return EMOTES.find((e) => e.id === id);
}

/** Seconds between one player's emotes (the server holds them to it too). */
export const EMOTE_GAP = 4;
