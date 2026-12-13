// Collects keyboard, mouse and touch input into one InputFrame per sim tick.

import { BTN_DOWN, BTN_FIRE, BTN_LEFT, BTN_RIGHT, BTN_UP, PRESS_JUMP, type Command, type InputFrame } from '../sim/types';
import { actionFor, controls, type Action } from './controls';

/** The longest a let-go drag waits for its power: a full charge at half speed, and some lag online. */
const DRAG_CATCH_UP_TICKS = 150;
/** A step or two under full (the bar climbs at most 20 a tick past the cap). */
const BOUNCE_DRAG_MAX = 970;

export class InputCollector {
  // Each source (key code or touch button id) holds a bit while down.
  private sources = new Map<string, number>();
  private pressed = 0;
  // Buttons pressed since the last frame, so a tap shorter than one tick
  // still registers as held for a tick.
  private latched = 0;
  private cmds: Command[] = [];
  /** Tap-to-fire (Settings): Fire is "held" from one tap until the next. */
  private fireOn = false;
  /**
   * Drag to aim and fire: while a finger is dragging out from the tardigrade
   * Fire is held (the real charge), and the power is capped at what the
   * finger's distance asks for. Letting go throws; ending it with `cancel`
   * calls the throw off instead.
   */
  private dragCharge = false;
  private dragPower: number | null = null;
  private dragEnding = false;
  /**
   * Let go before the charge got up to the power the finger showed (a quick
   * flick): Fire stays held, this many ticks so far, until it does.
   */
  private dragCatchUp: number | null = null;
  /** Let go of a drag throw: the frame that lets go still says the power the finger asked for. */
  private dragRelease: number | null = null;
  /** Set by the game each frame: the weapon in hand charges (so tap-to-fire applies). */
  chargeWeapon = false;
  /** Set by the game each frame: how far the sim's charge has got (0..1000). */
  charged: number = Infinity;
  /**
   * Set by the game each frame: this team's bar falls back once it's full (Team.charge).
   * A drag then stops just short of full, or the power would drop away under the finger.
   */
  bounces = false;

  hold(source: string, bit: number, down: boolean): void {
    if (bit === BTN_FIRE && this.chargeWeapon && controls().tapFire) {
      // Tap to start charging, tap again to let go.
      if (down && !this.sources.has(source)) {
        this.fireOn = !this.fireOn;
        if (this.fireOn) this.latched |= BTN_FIRE;
      }
      if (down) this.sources.set(source, 0);
      else this.sources.delete(source);
      return;
    }
    if (bit === BTN_FIRE && !this.chargeWeapon) this.fireOn = false;
    if (down) {
      this.sources.set(source, bit);
      this.latched |= bit;
    } else {
      this.sources.delete(source);
    }
  }

  press(bit: number): void {
    this.pressed |= bit;
  }

  command(cmd: Command): void {
    // Only the latest drag-aim matters: don't let a fast drag queue up a backlog.
    if (cmd.t === 'aim') this.cmds = this.cmds.filter((c) => c.t !== 'aim');
    this.cmds.push(cmd);
  }

  /** A drag has started a throw: charge for real, never past `power` (0..1000). */
  dragStart(power: number): void {
    this.dragCharge = true;
    this.dragEnding = false;
    this.dragCatchUp = null;
    this.dragPower = this.dragMost(power);
  }

  private dragMost(power: number): number {
    return this.bounces ? Math.min(power, BOUNCE_DRAG_MAX) : power;
  }

  /** The finger moved: the most power the throw may have now (0 = it would be called off). */
  dragMove(power: number): void {
    if (this.dragCharge && !this.dragEnding && this.dragCatchUp === null) this.dragPower = this.dragMost(power);
  }

  /** A drag that fires something that isn't charged (a punch, a rope, a shot of the pistol). */
  dragFire(): void {
    this.latched |= BTN_FIRE;
  }

  /** Let go: the throw goes at the power the finger showed, as soon as the charge reaches it. Cancelled, it's called off instead. */
  dragEnd(cancel: boolean): void {
    if (!this.dragCharge) return;
    if (cancel) {
      // Power to nothing first, then let go a frame later: a throw of no power is called off, not fired.
      this.dragPower = 0;
      this.dragEnding = true;
      this.dragCatchUp = null;
      return;
    }
    this.dragCatchUp ??= 0;
    this.dragLetGo();
  }

  /** Let go of Fire once the charge is up to the finger's power (or never going to be). */
  private dragLetGo(): void {
    if (this.dragCatchUp === null || this.dragPower === null) return;
    if (this.charged < this.dragPower && this.dragCatchUp++ < DRAG_CATCH_UP_TICKS) return;
    this.dragCharge = false;
    this.dragCatchUp = null;
    this.dragRelease = this.dragPower;
    this.dragPower = null;
  }

  get dragging(): boolean {
    return this.dragCharge;
  }

  releaseAll(): void {
    this.sources.clear();
    this.latched = 0;
    this.fireOn = false;
    this.dragCharge = false;
    this.dragPower = null;
    this.dragEnding = false;
    this.dragCatchUp = null;
    this.dragRelease = null;
  }

  /** The shot went off (or the turn moved on): a tapped-on charge is over. */
  stopCharging(): void {
    this.fireOn = false;
    this.dragCharge = false;
    this.dragPower = null;
    this.dragEnding = false;
    this.dragCatchUp = null;
    this.dragRelease = null;
  }

  /** Build the frame for the next tick and clear one-shot inputs. */
  frame(): InputFrame {
    this.dragLetGo();
    let held = this.latched;
    for (const bit of this.sources.values()) held |= bit;
    if (this.fireOn || this.dragCharge) held |= BTN_FIRE;
    this.latched = 0;
    const f: InputFrame = { held, pressed: this.pressed };
    let cmd = this.cmds.shift();
    // Every frame of a drag throw tells the sim the most it may charge to: the
    // charge runs a step ahead of the finger, and at full it would go off by itself.
    const cap = this.dragCharge ? this.dragPower : this.dragRelease;
    this.dragRelease = null;
    let capped = false;
    if (cap !== null && (!cmd || cmd.t === 'aim')) {
      cmd = cmd ? { ...cmd, p: cap } : { t: 'power', p: cap };
      capped = true;
    }
    if (capped && this.dragCharge) {
      if (this.dragEnding) {
        // This frame still holds Fire at no power; the next lets go.
        this.dragEnding = false;
        this.dragCharge = false;
        this.dragPower = null;
      }
    }
    if (cmd) f.cmd = cmd;
    this.pressed = 0;
    return f;
  }
}

/** Actions held down like buttons (the rest happen once per press). */
const HOLD_BITS: Partial<Record<Action, number>> = {
  left: BTN_LEFT,
  right: BTN_RIGHT,
  up: BTN_UP,
  down: BTN_DOWN,
  fire: BTN_FIRE,
};

export interface KeyboardHooks {
  onWeaponPanel: () => void;
  onEscape: () => void;
}

/**
 * A key or mouse button bound to `action` went down or up. `source` names
 * it (its code), so holding two keys for one action works.
 */
export function doAction(input: InputCollector, hooks: KeyboardHooks, action: Action, source: string, down: boolean, repeat = false): void {
  const bit = HOLD_BITS[action];
  if (bit !== undefined) {
    input.hold(source, bit, down);
    return;
  }
  if (!down || repeat) return;
  if (action === 'jump') input.press(PRESS_JUMP);
  else if (action === 'weapons') hooks.onWeaponPanel();
  else input.command({ t: 'fuse', s: Number(action.slice(4)) });
}

export function attachKeyboard(input: InputCollector, hooks: KeyboardHooks): () => void {
  const down = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.code === 'Escape') {
      if (!e.repeat) hooks.onEscape();
      return;
    }
    const action = actionFor(controls(), e.code);
    if (!action) return;
    e.preventDefault();
    doAction(input, hooks, action, e.code, true, e.repeat);
  };
  const up = (e: KeyboardEvent) => {
    // Released whatever it does now (the settings may have changed while it was held).
    input.hold(e.code, 0, false);
  };
  const blur = () => input.releaseAll();
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
  };
}
