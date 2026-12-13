// Tardi School's lessons: a coach card that walks the player through each one
// a step at a time, on the lesson's own map (lessonWorlds.ts) against target
// dummies that never fight back. Each step is ticked off by watching the game
// (the tardi moved, a 'jump' event happened...), so it works with any key
// bindings and with touch. Started from the lobby or the Guide (main.ts:
// Match, kind 'tutorial').

import { PRACTICE_TARGETS } from './learn';
import { LESSONS, markLessonDone, noteLessonStarted, type LessonId } from './lessons';
export { PRACTICE_TARGETS, choosePractice, tutorialSeen } from './learn';
import { EMPTY_INPUT, type InputFrame, type SimEvent, type WorldState } from '../sim/types';
import { AIM_MAX, activeTardi, type TeamConfig, type WorldConfig } from '../sim/world';
import { walkTo } from '../ai/cpu';
import { WEAPONS } from '../sim/weapons';
import { presetScheme } from '../sim/schemes';
import { actionFor, bindingText, controls, type Action } from '../input/controls';
import { saveControls } from '../account/session';
import { dragChoice, markDragIntroSeen } from './fireSwitches';
import { t } from '../i18n/i18n';
import { usage } from '../usage/usage';
import type { USAGE_TUTORIAL } from '../usage/catalog';


/**
 * Practice: your first team's tardigrade, which can't be hurt, with every
 * weapon and unlimited ammo, against target dummies all over the map. Wind
 * and brine drums are on, to practise with; no mines or crates.
 */
export function practiceWorld(player: TeamConfig, unlocked: string[], seed: number, endless = false): WorldConfig {
  const targets: TeamConfig = {
    name: 'Targets',
    color: 0x9aa4ad,
    cpu: true,
    names: Array.from({ length: PRACTICE_TARGETS }, (_, i) => `Target ${i + 1}`),
    hat: 'beanie',
    skin: 'classic',
    aim: 'classic',
    fx: 'classic',
  };
  return {
    seed,
    teams: [{ ...player, cpu: false, names: player.names?.slice(0, 1) }, targets],
    scheme: {
      ...presetScheme('standard'),
      practiceTargets: PRACTICE_TARGETS,
      practiceEndless: endless,
      turnTime: 90,
      retreatTime: 3,
      mines: 0,
      drums: 4,
      crateChance: 0,
      windMax: 1,
      roundTime: 60,
      supers: 0,
      weapons: undefined,
      unlocked,
    },
  };
}


/** The practice targets' "CPU": ends its turn straight away. */
export const dummyPlayer = {
  next(): InputFrame {
    return { ...EMPTY_INPUT, cmd: { t: 'skip' } };
  },
};

/** How far a lesson's dummy shuffles from where it was put (so the shots still work). */
const DUMMY_ROAM = 8;

/**
 * The lessons' dummies: on its turn one has a look round and a little shuffle
 * (never off its ledge, never into the water), then ends its turn. They never
 * fight back. Works out its moves like the CPU does, on a copy of the world.
 */
export class TutorialDummy {
  private turn = -1;
  private homes = new Map<number, { x: number; y: number }>();
  private frames: InputFrame[] = [];

  next(s: WorldState): InputFrame {
    if (s.turn.phase !== 'aim') return EMPTY_INPUT;
    const me = activeTardi(s);
    if (!me) return { ...EMPTY_INPUT, cmd: { t: 'skip' } };
    if (this.turn !== s.turn.turnNumber) {
      this.turn = s.turn.turnNumber;
      if (!this.homes.has(me.id)) this.homes.set(me.id, { x: me.x, y: me.y });
      this.frames = this.plan(s, this.homes.get(me.id)!);
    }
    return this.frames.shift() ?? { ...EMPTY_INPUT, cmd: { t: 'skip' } };
  }

  private plan(s: WorldState, home: { x: number; y: number }): InputFrame[] {
    const wait = (n: number) => Array.from({ length: n }, () => EMPTY_INPUT);
    // A look round: the crosshair up, then down a little.
    const me = activeTardi(s)!;
    const look: InputFrame[] = [
      ...wait(15),
      { ...EMPTY_INPUT, cmd: { t: 'aim', facing: me.facing, aim: Math.round(AIM_MAX * 0.6) } },
      ...wait(15),
      { ...EMPTY_INPUT, cmd: { t: 'aim', facing: me.facing, aim: 0 } },
      ...wait(10),
    ];
    const moves = [walkTo(s, -1, 5), walkTo(s, 1, 5)].filter((m) => {
      if (!m || m.hurt !== 0) return false;
      const end = activeTardi(m.end)!;
      return Math.abs(end.x - home.x) <= DUMMY_ROAM && Math.abs(end.y - home.y) <= 4;
    });
    const move = moves[Math.floor(Math.random() * moves.length)];
    // (The look round doesn't move it, so the shuffle plays out as worked out.)
    return [...look, ...(move?.frames ?? []), ...wait(25)];
  }
}

/** What the coach can see each frame. */
export interface CoachView {
  state: WorldState;
  events: SimEvent[];
  humanTurn: boolean;
  panelOpen: boolean;
  camera: { zoom: number; manualUntil: number; userZoom: boolean };
}

interface Step {
  /** In the first lesson: its name in the anonymous play statistics (USAGE_TUTORIAL), to see where players stop. */
  id?: (typeof USAGE_TUTORIAL)[number];
  /** Wind to blow during this step (the lessons are calm otherwise). */
  wind?: number;
  /** What to do, for touch and for keyboard/mouse. */
  text: (touch: boolean) => string;
  done: (v: CoachView, c: Coach) => boolean;
  /** The drag-to-throw step: the game plays an example, and the card has the setting's own buttons. */
  drag?: boolean;
}

const keys = (a: Action) => bindingText(controls(), a);

/** The wind in the wind step: a good push to the right. */
const WIND_STEP = 0.7;

/** A mouse button that drags the map (any button not bound to an action does). */
function dragButton(): string {
  const free = [0, 1, 2].find((b) => !actionFor(controls(), `Mouse${b}`));
  return free === undefined ? t('a free mouse button') : [t('the left mouse button'), t('the middle mouse button'), t('the right mouse button')][free];
}

const named = (w: keyof typeof WEAPONS) => `${WEAPONS[w].icon} ${t(WEAPONS[w].name)}`;

const pick = (w: keyof typeof WEAPONS) => (touch: boolean) =>
  touch ? t('Open your weapons (bottom right) and pick the {weapon}.', { weapon: named(w) }) : t('Open your weapons ({key}) and pick the {weapon}.', { weapon: named(w), key: keys('weapons') });

const picked = (w: string) => (v: CoachView) => v.state.turn.weapon === w && !v.panelOpen;

/** Dummies (by their place in the lesson's list) that have been popped. */
const popped = (...which: number[]) => (v: CoachView) => which.every((i) => !v.state.tardis.find((x) => x.id === v.state.teams[1].tardiIds[i])?.alive);

const FIRST: Step[] = [
  {
    id: 'walk',
    text: (touch) => (touch ? t('Hold ◀ or ▶ to walk.') : t('Walk with {left} and {right}.', { left: keys('left'), right: keys('right') })),
    done: (v, c) => {
      const me = v.state.tardis.find((x) => x.team === 0);
      return !!me && Math.abs(me.x - c.startX) > 40;
    },
  },
  {
    id: 'jump',
    text: (touch) => (touch ? t('Tap JUMP to hop. Tap it twice, quickly, for a backflip.') : t('Press {key} to jump. Press it twice, quickly, for a backflip.', { key: keys('jump') })),
    done: (_v, c) => c.seen.has('jump'),
  },
  {
    id: 'aim',
    text: (touch) =>
      touch ? t('Aim with ▲ and ▼. The crosshair shows where you’re pointing.') : t('Aim with {up} and {down}. The crosshair shows where you’re pointing.', { up: keys('up'), down: keys('down') }),
    done: (v, c) => Math.abs(v.state.turn.aim - c.startAim) > AIM_MAX / 6,
  },
  {
    id: 'look',
    text: (touch) =>
      touch ? t('Drag the map to look around and find the target dummy. Pinch to zoom.') : t('Drag the map with {button} to look around and find the target dummy. The wheel zooms.', { button: dragButton() }),
    done: (v) => v.camera.manualUntil > performance.now() || v.camera.userZoom,
  },
  {
    id: 'weapons',
    text: (touch) => (touch ? t('Tap the weapon button (bottom right) to see your weapons.') : t('Press {key}, or click the weapon button (bottom right), to see your weapons.', { key: keys('weapons') })),
    done: (v) => v.panelOpen,
  },
  {
    id: 'pick',
    text: () => t('Pick the {weapon}.', { weapon: `${WEAPONS.bazooka.icon} ${t(WEAPONS.bazooka.name)}` }),
    done: (v) => v.state.turn.weapon === 'bazooka' && !v.panelOpen,
  },
  {
    id: 'drag',
    drag: true,
    text: (touch) =>
      controls().dragAim !== 'fire'
        ? t('Dragging doesn’t throw at the moment. Pick “{option}” to try it, or just fire to carry on.', { option: t('Aim and fire') })
        : touch
          ? t('Throw by dragging: put a finger on your tardigrade, drag out, and let go. The dots show how it will fly. Drag further for more power.')
          : t('Throw by dragging: hold the left mouse button on your tardigrade, drag out, and let go. The dots show how it will fly. Drag further for more power.'),
    done: (_v, c) => c.firedThisStep,
  },
  {
    id: 'fire',
    text: (touch) =>
      touch ? t('Hold FIRE to charge up, and let go to shoot. The longer you hold, the further it flies.') : t('Hold {key} to charge up, and let go to shoot. The longer you hold, the further it flies.', { key: keys('fire') }),
    done: (_v, c) => c.firedThisStep,
  },
  {
    id: 'hit',
    text: () => t('Big shot time! Turn round: there’s a dummy on the post out in the sea. Blow it into the water!'),
    done: popped(0),
  },
  {
    id: 'bank',
    text: (touch) =>
      touch
        ? t('A dummy is hiding behind the wall on the right. Pick the {weapon}: it bounces. Lob it high over the wall and let the fuse do the rest.', { weapon: named('grenade') })
        : t('A dummy is hiding behind the wall on the right. Pick the {weapon} ({key}): it bounces. Lob it high over the wall and let the fuse do the rest.', { weapon: named('grenade'), key: keys('weapons') }),
    done: popped(1),
  },
  {
    id: 'double',
    text: (touch) =>
      touch
        ? t('Two dummies on the ledges! Pick the {weapon}. It fires straight, twice: point, tap FIRE, point again, tap FIRE.', { weapon: named('shotgun') })
        : t('Two dummies on the ledges! Pick the {weapon}. It fires straight, twice: point, press {key}, point again, press {key}.', { weapon: named('shotgun'), key: keys('fire') }),
    done: popped(2, 3),
  },
  {
    id: 'strike',
    text: (touch) =>
      touch
        ? t('The big finish: a whole row on the far right. Pick the {weapon}, tap the middle of the row, then FIRE.', { weapon: named('airstrike') })
        : t('The big finish: a whole row on the far right. Pick the {weapon}, click the middle of the row, then press {key}.', { weapon: named('airstrike'), key: keys('fire') }),
    done: popped(4, 5, 6),
  },
];

const WIND: Step[] = [
  {
    wind: WIND_STEP,
    text: () => t('The wind is blowing now! The bar at the top of the screen shows it: “WIND ▶▶” means it blows to the right, and more arrows mean stronger. It pushes shots and rain. Pick the {weapon} and fire once to watch it drift.', { weapon: named('bazooka') }),
    done: (_v, c) => c.firedThisStep,
  },
  {
    wind: WIND_STEP,
    text: () => t('Now hit the dummy in the open. Aim a little against the wind, or use less power. Your last shot stays drawn, so you can correct it.'),
    done: popped(0),
  },
  { wind: WIND_STEP, text: pick('homing'), done: picked('homing') },
  {
    wind: WIND_STEP,
    text: (touch) =>
      touch
        ? t('The wind can’t push it. Tap the dummy behind the tall wall to mark it as the target.')
        : t('The wind can’t push it. Click the dummy behind the tall wall to mark it as the target.'),
    done: (v) => v.state.turn.target !== null,
  },
  { wind: WIND_STEP, text: () => t('Now fire high over the wall, and watch it steer itself in. Missed? Try again with a different angle or power.'), done: popped(1) },
];

const CLUSTER: Step[] = [
  { text: pick('cluster'), done: picked('cluster') },
  {
    text: (touch) =>
      touch
        ? t('The fuse says how long until it bursts. Tap the ⏱ button to change it.')
        : t('The fuse says how long until it bursts. Press {key} for 2 seconds (the number keys set it), or click the ⏱ button.', { key: keys('fuse2') }),
    done: (v, c) => v.state.turn.fuseSeconds !== c.startFuse,
  },
  {
    text: () => t('Lob it over the low wall into the huddle. It bursts into little bomblets: pop all three dummies. Long fuse, it rolls further; short fuse, it can burst in the air.'),
    done: popped(0, 1, 2),
  },
];

const PUNCH: Step[] = [
  {
    text: (touch) =>
      touch ? t('Some weapons only work up close. Hold ▶ and walk right up to the dummy by the right-hand edge.') : t('Some weapons only work up close. Walk with {right} right up to the dummy by the right-hand edge.', { right: keys('right') }),
    done: (v) => {
      const me = v.state.tardis.find((x) => x.team === 0);
      const dummy = v.state.tardis.find((x) => x.id === v.state.teams[1].tardiIds[0]);
      return !!me && !!dummy && (!dummy.alive || Math.abs(dummy.x - me.x) < PUNCH_REACH);
    },
  },
  { text: pick('firepunch'), done: (v) => picked('firepunch')(v) || popped(0)(v) },
  {
    text: (touch) => (touch ? t('Face the dummy and tap FIRE. Pow!') : t('Face the dummy and press {key}. Pow!', { key: keys('fire') })),
    done: popped(0),
  },
  { text: () => t('One more, all the way over on the left. Walk there (jump if you like), and punch it off the edge.'), done: popped(1) },
];

/** Close enough for the walk step: a Fire Punch lands from here. */
const PUNCH_REACH = 24;

export const LESSON_STEPS: Record<LessonId, Step[]> = { first: FIRST, wind: WIND, cluster: CLUSTER, punch: PUNCH };

export class Coach {
  readonly root = document.createElement('div');
  private step = 0;
  private steps: Step[];
  private lastHtml = '';
  /** Things that happened (for steps that can be done ahead of time). */
  seen = new Set<string>();
  /** A bazooka shot since the current step began. */
  firedThisStep = false;
  startX = 0;
  startAim = 0;
  startFuse = 0;
  private finished = false;
  private started = false;

  constructor(
    private lesson: LessonId,
    private touch: boolean,
    private hooks: { onMenu: () => void; onAgain: () => void },
  ) {
    // (With the left button bound to an action, like Fire, the mouse can't drag from the tardigrade.)
    this.steps = LESSON_STEPS[lesson].filter((s) => !s.drag || touch || !actionFor(controls(), 'Mouse0'));
    noteLessonStarted(lesson);
    this.root.className = 'coach';
    this.root.setAttribute('role', 'status');
  }

  /** The drag-to-throw step is up: the game shows how it's done (renderer.aimDemo). */
  get showingDrag(): boolean {
    return !this.finished && this.started && !!this.steps[this.step]?.drag;
  }

  /** Call every frame, with the frame's events. */
  update(v: CoachView): void {
    if (this.finished) return;
    for (const e of v.events) {
      const mine = (id: number) => v.state.tardis.find((x) => x.id === id)?.team === 0;
      if (e.t === 'jump' && mine(e.id)) this.seen.add('jump'); // (dummies can move too)
      else if (e.t === 'fire' && e.weapon === 'bazooka') this.firedThisStep = true;
    }
    if (!this.started) {
      this.started = true;
      this.begin(v);
    }

    while (this.step < this.steps.length && this.steps[this.step].done(v, this)) {
      this.step++;
      this.begin(v);
    }
    if (v.state.turn.phase === 'gameover') {
      // All the dummies popped (the lesson's done, however it was done), or it ran out of time.
      this.end(this.step >= this.steps.length || v.state.turn.winner === 0);
      return;
    }
    if (this.step >= this.steps.length) {
      this.end(true);
      return;
    }
    // Windy steps: blow while the player's turn lasts (each turn starts calm here).
    // Only this lesson's local world is touched, never an online match.
    const wind = this.steps[this.step].wind;
    if (wind !== undefined && v.humanTurn) v.state.wind = wind;
    const text = v.humanTurn ? this.steps[this.step].text(this.touch) : t('The dummies’ turn: they have a look round, but never fight back. Yours is next!');
    this.show(`<div class="coach-step">${t('Step {n} of {total}', { n: this.step + 1, total: this.steps.length })}</div><p class="coach-text"></p>`, text);
    if (v.humanTurn && this.steps[this.step].drag) this.showDragChoice();
  }

  /** Under the drag step's words: the setting itself, to turn it on or off there and then, and where it lives afterwards. */
  private showDragChoice(): void {
    if (this.root.querySelector('.coach-drag')) return;
    markDragIntroSeen(); // (this says it better than the first match's panel would)
    const box = document.createElement('div');
    box.className = 'coach-drag';
    const note = document.createElement('small');
    note.id = 'coach-drag-note';
    note.textContent = t('Change this any time with the ? button, or in Settings → Game controls.');
    box.append(
      dragChoice((next) => {
        // (Signed in, it's saved to the account; if that fails it still lasts on this device.)
        void saveControls(next).catch(() => {});
        this.lastHtml = ''; // draw the card again with the new choice
      }, note.id),
      note,
    );
    this.root.append(box);
  }

  /** Remember where things were when a step started. */
  private begin(v: CoachView): void {
    const me = v.state.tardis.find((x) => x.team === 0);
    this.startX = me?.x ?? 0;
    this.startAim = v.state.turn.aim;
    this.startFuse = v.state.turn.fuseSeconds;
    this.firedThisStep = false;
    const id = this.steps[this.step]?.id;
    if (id) usage('tutorial', { step: id });
  }

  private show(html: string, text: string): void {
    const key = html + text;
    if (key === this.lastHtml) return;
    this.lastHtml = key;
    this.root.classList.toggle('coach-with-drag', this.showingDrag);
    this.root.innerHTML = html;
    this.root.querySelector('.coach-text')!.textContent = text;
  }

  private end(won: boolean): void {
    this.finished = true;
    if (won) {
      markLessonDone(this.lesson);
      if (this.lesson === 'first') usage('tutorial', { step: 'done' });
    }
    this.root.className = 'coach coach-end';
    this.root.innerHTML = '';
    const lesson = LESSONS.find((l) => l.id === this.lesson)!;
    const h = document.createElement('h2');
    h.className = 'coach-title';
    h.textContent = !won ? t('Practice over') : this.lesson === 'first' ? t('🎉 You’re ready!') : `${lesson.icon} ${t('Lesson done!')}`;
    const p = document.createElement('p');
    p.className = 'coach-text';
    p.textContent = !won
      ? t('Have another go: the lesson starts again from the beginning.')
      : this.lesson === 'first'
        ? t('That’s the basics. In a real match each team takes turns, the wind changes every turn, and you have 45 seconds a turn. Careful: your own blasts can hurt your own team. There are more short lessons in 🎓 Tardi School, starting with the wind.')
        : t('Nicely done. The other lessons are in 🎓 Tardi School whenever you like, and 🎯 Practice has every weapon with unlimited ammo.');
    const row = document.createElement('div');
    row.className = 'coach-buttons';
    const menu = document.createElement('button');
    menu.className = 'big-btn';
    menu.textContent = t('Back to the menu');
    menu.onclick = this.hooks.onMenu;
    const again = document.createElement('button');
    again.className = 'big-btn secondary';
    again.textContent = won ? t('Practise again') : t('Try again');
    again.onclick = this.hooks.onAgain;
    row.append(menu, again);
    this.root.append(h, p, row);
  }
}
