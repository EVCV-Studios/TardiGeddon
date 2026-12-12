// Online play with older apps (docs/ONLINE.md "Older apps"). The store apps
// can't be updated the moment the server is, so a version whose match rules
// are the same in every way but a few keeps its place online, and the server
// works round those few in any room it's in:
//
//  - Rope Race: the finish line came in with version 13, so a race needs
//    everyone on 13 or later (Room.startMatch).
//  - Random maps come from the ones every version can build (OLDER_MAPS).
//  - A drag throw's "never past this power" rides on the aim command, which
//    older games ignore: OlderFrames says the same thing in the commands they
//    know, so every screen charges alike.
//
// Anything left over (a field an older game doesn't keep) is put right by the
// snapshot a client asks for when its hash disagrees.

import { AIM_MAX, POWER_MAX, POWER_STEP } from '../src/sim/world';
import { BTN_FIRE, type Command, type InputFrame, type WorldState } from '../src/sim/types';
import { MAP_STYLES, type MapStyle } from '../src/sim/terrain/generate';
import { OLDEST_PROTOCOL, PROTOCOL_VERSION } from '../src/net/protocol';
import { tk } from '../src/i18n/tk';

/** The first version whose Rope Race has the finish line. */
export const RACE_PROTOCOL = 13;
/** The first version that plays a drag throw's power cap and builds the maps added in December 2026. */
const FULL_PROTOCOL = 13;

export const TOO_OLD = tk('This version of the game is too old to play online. Reload the page, or update the app.');
export const TOO_NEW = tk('The game server is about to be updated. Please try again in a few minutes.');
export const RACE_TOO_OLD = tk('Rope Race needs everyone here to have the latest version of the game. Update the app, or pick another game style.');

/** Why a game of this version can't play online, or null if it can. (From the wire: anything at all.) */
export function versionProblem(v: unknown): string | null {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < OLDEST_PROTOCOL) return TOO_OLD;
  return v > PROTOCOL_VERSION ? TOO_NEW : null;
}

/** An older game, which the room has to make allowances for. */
export const isOlder = (version: number | undefined): boolean => version !== undefined && version < FULL_PROTOCOL;

/** The maps every version we let in can build. */
export const OLDER_MAPS: readonly MapStyle[] = MAP_STYLES.slice(0, 7).map((m) => m.id);

/**
 * The highest power a drag is let reach. A step short of full, so that a tick
 * spent on the aim (one command a tick) never leaves the charge at full power,
 * where the older rules would soon fire it.
 */
const DRAG_TOP = POWER_MAX - POWER_STEP - 1;

/** Turns the active player's frames into ones every version plays the same. One per match. */
export class OlderFrames {
  private aim: { facing: number; aim: number } | null = null;
  private cap: number | null = null;
  private lastWasAim = false;

  /**
   * The frame to play now. `again`: play the player's own frame next tick
   * (they let go with an aim still to be sent, which has to go first).
   */
  next(f: InputFrame, s: WorldState): { frame: InputFrame; again: boolean } {
    const c = f.cmd;
    const turn = s.turn;
    if (!turn.charging) {
      this.reset();
      if (c?.t === 'aim' && c.p !== undefined) return { frame: { ...f, cmd: { t: 'aim', facing: c.facing, aim: c.aim } }, again: false };
      return { frame: f, again: false };
    }
    if (c?.t === 'aim' && c.p !== undefined) {
      // (Within the sim's own limits, so it counts as done once the sim has it.)
      this.aim = { facing: c.facing, aim: Math.max(-AIM_MAX, Math.min(AIM_MAX, Math.round(c.aim))) };
      this.cap = Math.min(c.p, DRAG_TOP);
    } else if (c?.t === 'power') {
      // While Fire is down only a drag says this; letting go says the power the player saw.
      this.cap = (f.held & BTN_FIRE) !== 0 ? Math.min(c.p, DRAG_TOP) : c.p;
    } else if (c) return { frame: f, again: false };
    const aim = this.aim && this.aim.aim !== turn.aim ? this.aim : null;
    const release = (f.held & BTN_FIRE) === 0;
    if (release && aim) {
      this.aim = null;
      return { frame: { held: f.held | BTN_FIRE, pressed: 0, cmd: { t: 'aim', ...aim } }, again: true };
    }
    // (Saying a power it isn't past does nothing but let the newer rules start the hold at full again: left out.)
    const cut: Command | null = this.cap !== null && this.cap < turn.power ? { t: 'power', p: this.cap } : null;
    let cmd: Command | undefined;
    if (aim && !(cut && this.lastWasAim)) {
      cmd = { t: 'aim', ...aim };
      this.aim = null;
    } else if (cut) cmd = cut;
    this.lastWasAim = cmd?.t === 'aim';
    if (release) this.reset();
    return { frame: cmd ? { held: f.held, pressed: f.pressed, cmd } : { held: f.held, pressed: f.pressed }, again: false };
  }

  reset(): void {
    this.aim = null;
    this.cap = null;
    this.lastWasAim = false;
  }
}
