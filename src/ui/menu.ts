// The Lobby page of the menu hub (ui/hub.ts): a hero card with your team,
// match setup (teams, CPU skill, game style plus a Customise panel), the
// Play buttons and the career panel.

import { keepPlaceAfter } from './scroll';
import { mascotSvg } from './mascot';
import { emblemSvg } from '../render/emblems';
import { CPU_SKILLS, type CpuSkill } from '../ai/skills';
import { SCHEME_PRESETS, presetScheme } from '../sim/schemes';
import { DEFAULT_SCHEME, type Scheme } from '../sim/types';
import { FIELDS, RULE_GROUPS, optionFor, ruleChanges, sameAsStyle, type Field } from './rules';
import { chooseStyle, styleCard, STYLE_IDS } from './styleCards';
import { MAX_TEAMS } from '../sim/rosters';
import { hex, shown, teamSymbol } from '../render/palette';
import { loadProfiles, nextColor, saveProfiles, updateProfile, type TeamProfile } from './teams';
import { openTeamEditor } from './teamEditor';
import { arenaLabel, openLooks } from './looks';
import { findEgg } from './eggs';
import { Tickles } from '../eggRules';
import { currentSeason, seasonEndDate, seasonEnds } from '../render/seasons';
import { arenaTheme } from '../render/arenas';
import { renderDashboard } from './dashboard';
import { account, wearFace, wearHat, wearSkin } from '../account/session';
import type { HubTab } from './hub';
import { tutorialSeen } from './learn';
import { mountToday } from './today';
import { schoolToday } from './lessons';
import { myMaps } from './myMaps';
import { featuredMap } from '../maps/rotation';
import { mapStyleName } from '../sim/terrain/generate';
import { lang, t } from '../i18n/i18n';
import { newsUnread } from '../news/feed';
import { usage } from '../usage/usage';
import { eventPerks } from './drops';

export interface MatchSetup {
  /** One entry per team: true = CPU, false = human. */
  players: boolean[];
  /** Team profiles for the slots in play (same length as players). */
  teams: TeamProfile[];
  scheme: Scheme;
  seed: number;
  /** How well CPU teams play. */
  cpuSkill: CpuSkill;
  /** Best of three: games won so far, per team (stats/series.ts). */
  series?: number[];
}

const STORE_KEY = 'tardigeddon.menu';

interface Saved {
  style: string;
  /** The game style custom rules started from (for "changed from" and Reset). */
  base?: string;
  custom: Scheme;
  players: boolean[];
  cpuSkill: CpuSkill;
}

const PLAYER_COUNTS = [2, 3, 4, 6, 8, 10];
const DEFAULT_PLAYERS = [false, true];

// Per-device convenience only: storage can be missing or blocked.
function load(): Saved {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const v = JSON.parse(raw) as Saved;
      const players = Array.isArray(v.players) && v.players.length >= 2 && v.players.length <= MAX_TEAMS ? v.players : DEFAULT_PLAYERS;
      const cpuSkill = CPU_SKILLS.some((k) => k.id === v.cpuSkill) ? v.cpuSkill : 'normal';
      return { style: v.style ?? 'standard', base: v.base, custom: { ...DEFAULT_SCHEME, ...v.custom }, players, cpuSkill };
    }
  } catch {
    /* ignore */
  }
  return { style: 'standard', custom: { ...DEFAULT_SCHEME }, players: DEFAULT_PLAYERS, cpuSkill: 'normal' };
}

function save(v: Saved): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

/** The game style last chosen in the menu (used by the online lobby). */
export function savedScheme(): { style: string; custom: Scheme } {
  const v = load();
  return { style: v.style, custom: v.custom };
}

/** A quick match in one game style, you against the computer (the Guide's "Try it"). */
export function trySetup(style: string): MatchSetup {
  return { players: [...DEFAULT_PLAYERS], teams: loadProfiles().slice(0, 2), scheme: presetScheme(style), seed: (Math.random() * 1e9) | 0, cpuSkill: load().cpuSkill };
}

/** Pop-ups go above the whole menu (top bar and footer included), not inside the page. */
const overlayHost = (fallback: HTMLElement): HTMLElement => document.getElementById('ui') ?? fallback;

export interface Lobby {
  el: HTMLElement;
  /** Redraw what depends on the account (hats owned, stats). */
  refresh: () => void;
  /** Phones: back from a sub-screen (match setup) to the lobby's home screen; false if already there. */
  back: () => boolean;
  /** Open the World, music and sounds picker. */
  looks: () => void;
}

export function buildLobby(
  onStart: (s: MatchSetup) => void,
  onOnline: (() => void) | undefined,
  go: (tab: HubTab) => void,
  onTutorial: () => void,
  onPractice: () => void,
  onChallenge: () => void,
  onReplays: () => void,
  onMapEditor: () => void,
  /** The shop, at the coin packs. */
  onCoins: () => void = () => go('shop'),
): Lobby {
  const root = document.createElement('div');
  const saved = load();
  root.className = 'page lobby';
  root.innerHTML = `
      <section class="card lobby-hero">
        <div class="hero-art">
          <div class="mascot"></div>
          <button class="chip hero-edit">✎ ${t('Customise team')}</button>
          <button class="chip hero-looks" title="${t('The world you play in, your match music and sounds')}">🏞️ ${t('World: {name}', { name: '<span class="looks-now"></span>' })}</button>
          <button class="chip hero-coins" hidden>${t('🪙 Get coins')}</button>
        </div>
        <div class="hero-text">
          <h1 class="title">Tardi<span>Geddon</span></h1>
          <p class="tagline">${t('Tiny. Indestructible. Armed.')}</p>
          <p class="hero-team"></p>
          <p class="hero-season" hidden></p>
          <button class="hero-coins-banner" hidden><span>${t('🪙 Coin packs: new hats, skins, worlds and more for your team.')}</span> <b>${t('Get coins')} →</b></button>
        </div>
      </section>
      <section class="card lobby-setup">
        <div class="setup-head phone-only">
          <button class="hud-btn setup-back">${t('← Back')}</button>
          <h2 class="card-title">${t('Match setup')}</h2>
          <button class="big-btn play setup-play">${t('Play')} ▶</button>
        </div>
        <h2 class="card-title setup-title">${t('Match setup')}</h2>
        <div class="players-row">
          <label>${t('Players')}
            <select name="players">${PLAYER_COUNTS.map((n) => `<option value="${n}">${n}</option>`).join('')}</select>
          </label>
          <label>${t('CPU skill')}
            <select name="cpuSkill">${CPU_SKILLS.map((k) => `<option value="${k.id}">${t(k.name)}</option>`).join('')}</select>
          </label>
        </div>
        <div class="slots"></div>
        <p class="players-hint">${t('Tap a team to switch Human / CPU · the colour dot to change its colour · ✎ to edit. Humans share this device and take turns.')}</p>
        <div class="style-row">
          <div class="style-head">
            <b id="style-label">${t('Game style')}</b>
            <button class="hud-btn customise">${t('Customise')}</button>
          </div>
          <div class="style-cards" role="radiogroup" aria-labelledby="style-label"></div>
          <button class="style-current"></button>
        </div>
        <p class="style-blurb"></p>
        <div class="custom-panel hidden"></div>
      </section>
      <section class="card lobby-play">
        <div class="menu-buttons">
          <button class="big-btn play">${t('Play')}<span class="play-sum phone-only" aria-hidden="true"></span></button>
          <div class="menu-row">
            <button class="big-btn secondary online-btn">${t('Play online')}</button>
            <button class="big-btn secondary setup-btn phone-only">${t('Match setup')}</button>
          </div>
        </div>
        <div class="today-card"></div>
        <p class="week-map"></p>
        <div class="lobby-learn">
          <button class="hud-btn learn-btn">🎓 ${t('Tardi School')}</button>
          <button class="hud-btn practice-btn">🎯 ${t('Practice')}</button>
          <button class="hud-btn challenge-btn">🏆 ${t('Daily challenge')}</button>
          <button class="hud-btn replays-btn">🎬 ${t('Replays')}</button>
          <button class="hud-btn mapeditor-btn">🗺️ ${t('Map editor')}</button>
          <button class="hud-btn guide-btn">📖 ${t('Guide')}</button>
          <button class="hud-btn news-btn">📰 ${t('News')}<span class="news-dot" hidden></span></button>
          <button class="hud-btn controls-btn">⚙️ ${t('Controls')}</button>
        </div>
      </section>
      <aside class="card dash hidden" aria-label="${t('Your career')}"></aside>
      <nav class="lobby-nav phone-only" aria-label="${t('Menu')}"></nav>`;
  // Phones: the lobby is screens you tap through (home, match setup) instead of one long page.
  root.dataset.view = 'home';
  const show = (view: 'home' | 'setup') => {
    root.dataset.view = view;
    root.scrollTop = 0;
    root.closest('.menu')?.scrollTo({ top: 0 }); // with big text the whole screen scrolls
  };

  const cards = root.querySelector<HTMLDivElement>('.style-cards')!;
  const currentBtn = root.querySelector<HTMLButtonElement>('.style-current')!;
  let style = STYLE_IDS.includes(saved.style) ? saved.style : 'standard';
  const isPreset = (id: string | undefined): id is string => SCHEME_PRESETS.some((p) => p.id === id);
  let base = isPreset(saved.base) ? saved.base : isPreset(style) ? style : 'standard';
  const blurb = root.querySelector<HTMLParagraphElement>('.style-blurb')!;
  const panel = root.querySelector<HTMLDivElement>('.custom-panel')!;
  const customiseBtn = root.querySelector<HTMLButtonElement>('.customise')!;
  let custom: Scheme = { ...saved.custom };
  let players = [...saved.players];
  const countSel = root.querySelector<HTMLSelectElement>('select[name=players]')!;
  const slots = root.querySelector<HTMLDivElement>('.slots')!;

  let profiles = loadProfiles();
  const renderSlots = () => {
    keepPlaceAfter(root);
    slots.innerHTML = '';
    players.forEach((cpu, i) => {
      const p = profiles[i];
      const slot = document.createElement('div');
      slot.className = 'slot' + (cpu ? ' cpu' : '');
      slot.style.setProperty('--team', hex(shown(p.color)));
      // Main area toggles Human/CPU; the pencil opens the team editor.
      const toggle = document.createElement('button');
      toggle.className = 'slot-main';
      toggle.setAttribute('aria-label', cpu ? t('{name}: CPU (tap to switch)', { name: p.name }) : t('{name}: Human (tap to switch)', { name: p.name }));
      const pic = document.createElement('span');
      pic.className = 'slot-pic';
      pic.innerHTML = mascotSvg(shown(p.color), wearHat(p.hat), wearSkin(p.skin), wearFace(p.face));
      const name = document.createElement('span');
      name.className = 'slot-name';
      name.textContent = teamSymbol(p.color) + p.name; // player-entered text: never innerHTML
      const kind = document.createElement('span');
      kind.className = 'slot-kind';
      kind.textContent = cpu ? `🤖 ${t('CPU')}` : `👤 ${t('Human')}`;
      const badge = document.createElement('span');
      badge.className = 'team-emblem';
      badge.innerHTML = emblemSvg(p.emblem, t('{name} emblem', { name: p.name }));
      toggle.append(pic, badge, name, kind);
      toggle.onclick = () => {
        players[i] = !players[i];
        renderSlots();
        persist();
      };
      // Colour dot: one tap steps to the next colour (a team that had it gets this one's).
      const colourBtn = document.createElement('button');
      colourBtn.className = 'slot-colour';
      const sym = document.createElement('span');
      sym.className = 'team-sym';
      sym.textContent = teamSymbol(p.color).trim();
      colourBtn.append(sym);
      colourBtn.title = t('Change colour');
      colourBtn.setAttribute('aria-label', t("Change {name}'s colour", { name: p.name }));
      colourBtn.onclick = () => {
        profiles = updateProfile(profiles, i, { ...p, color: nextColor(p.color) });
        saveProfiles(profiles);
        renderSlots();
        renderHero();
      };
      const editBtn = document.createElement('button');
      editBtn.className = 'slot-edit';
      editBtn.textContent = '✎';
      editBtn.setAttribute('aria-label', t('Edit {name}', { name: p.name }));
      editBtn.onclick = () =>
        openTeamEditor(overlayHost(root), i, p, (next) => {
          profiles = updateProfile(profiles, i, next);
          saveProfiles(profiles);
          renderSlots();
          renderHero();
        });
      slot.append(toggle, colourBtn, editBtn);
      slots.append(slot);
    });
  };
  const skillSel = root.querySelector<HTMLSelectElement>('select[name=cpuSkill]')!;
  skillSel.value = saved.cpuSkill;
  skillSel.onchange = () => persist();
  const playSum = root.querySelector<HTMLElement>('.play-sum')!;
  const persist = () => {
    save({ style, base, custom, players, cpuSkill: skillSel.value as CpuSkill });
    // Phones: what PLAY will start, under the button.
    const humans = players.filter((cpu) => !cpu).length;
    const preset = SCHEME_PRESETS.find((p) => p.id === style);
    const styleName = style === 'custom' ? t('Custom rules') : preset ? t(preset.name) : '';
    const who =
      humans === players.length
        ? t('{n} players', { n: humans })
        : humans === 1
          ? t('vs {n} CPU', { n: players.length - 1 })
          : t('{n} teams', { n: players.length });
    playSum.textContent = `${who} · ${styleName}`;
  };
  countSel.value = String(PLAYER_COUNTS.includes(players.length) ? players.length : 2);
  if (players.length !== Number(countSel.value)) players = players.slice(0, Number(countSel.value));
  countSel.onchange = () => {
    const n = Number(countSel.value);
    // Keep existing choices; new slots default to CPU.
    players = Array.from({ length: n }, (_, i) => players[i] ?? true);
    renderSlots();
    persist();
  };
  renderSlots();

  const current = (): Scheme => (style === 'custom' ? { ...custom } : presetScheme(style));

  const renderPanel = () => {
    const sc = current();
    keepPlaceAfter(root);
    panel.innerHTML = '';
    if (style === 'custom') panel.append(changesSummary());
    for (const group of RULE_GROUPS) {
      const h = document.createElement('h3');
      h.className = 'custom-group';
      h.textContent = t(group.name);
      panel.append(h);
      for (const key of group.keys) renderField(sc, FIELDS.find((f) => f.key === key)!);
    }
    if (sc.weapons) {
      const note = document.createElement('p');
      note.className = 'custom-note';
      note.textContent = t('This style limits the weapons available.');
      panel.append(note);
    }
  };

  /** What's been changed from the style the rules started from, and a way back. */
  const changesSummary = (): HTMLElement => {
    const box = document.createElement('div');
    box.className = 'custom-changes';
    const preset = SCHEME_PRESETS.find((p) => p.id === base)!;
    const list = ruleChanges(custom, base).map((c) => `${t(c.field.label)}: ${c.value === undefined ? t('Your map') : t(c.value)}`);
    const text = document.createElement('span');
    const head = document.createElement('b');
    head.textContent = t('Changed from {style}', { style: t(preset.name) });
    text.append(head, list.length ? ` · ${list.join(' · ')}` : '');
    const reset = document.createElement('button');
    reset.className = 'hud-btn custom-reset';
    reset.textContent = t('Reset');
    reset.onclick = () => {
      custom = presetScheme(base);
      pickStyle(base);
    };
    box.append(text, reset);
    return box;
  };

  const renderField = (sc: Scheme, field: Field) => {
      if (field.raceOnly && !sc.race) return;
      const label = document.createElement('label');
      label.textContent = t(field.label);
      if (field.hint) label.title = t(field.hint);
      const sel = document.createElement('select');
      // The Map list also has the maps made in the map editor (the map itself goes in customMap).
      const mine = field.key === 'mapStyle' ? myMaps() : [];
      if (sc.customMap && field.key === 'mapStyle' && !mine.some((m) => m.map === sc.customMap)) mine.push({ name: t('Your map'), map: sc.customMap, at: 0 });
      const f: Field = mine.length ? { ...field, options: [...field.options, ...mine.map((m): [string, string] => [`🗺️ ${m.name}`, `my:${m.name}`])] } : field;
      const value = field.key === 'mapStyle' && sc.customMap ? `my:${mine.find((m) => m.map === sc.customMap)!.name}` : sc[f.key];
      f.options.forEach(([text], i) => {
        const o = document.createElement('option');
        o.textContent = t(text);
        o.value = String(i);
        sel.append(o);
      });
      // (A preset may use a value not in the list: the nearest one shows.)
      sel.value = String(optionFor(f, value));
      sel.onchange = () => {
        // Editing any field switches to Custom, starting from what was shown.
        const v = f.options[Number(sel.value)][1];
        const my = typeof v === 'string' && v.startsWith('my:') ? mine.find((m) => `my:${m.name}` === v) : undefined;
        if (style !== 'custom') base = style;
        custom = field.key === 'mapStyle' ? { ...current(), mapStyle: my ? undefined : (v as string), customMap: my?.map } : { ...current(), [f.key]: v };
        // Changed back to just what the style was? Then it is that style.
        style = sameAsStyle(custom, base) ? base : 'custom';
        refresh();
      };
      label.append(sel);
      panel.append(label);
  };

  const pickStyle = (id: string) => {
    style = id;
    if (id !== 'custom') base = id;
    refresh();
  };

  /** The style cards (and on phones, the one chosen, which opens them all). */
  const renderStyles = () => {
    const focused = cards.contains(document.activeElement);
    cards.replaceChildren(
      ...STYLE_IDS.map((id) => {
        const b = styleCard(id);
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(id === style));
        b.onclick = () => pickStyle(id);
        return b;
      }),
    );
    if (focused) cards.querySelector<HTMLButtonElement>('[aria-checked=true]')?.focus();
    const now = styleCard(style);
    const more = document.createElement('span');
    more.className = 'style-more';
    more.textContent = t('Change');
    currentBtn.replaceChildren(...now.childNodes, more);
    currentBtn.dataset.style = style;
  };
  currentBtn.onclick = () => chooseStyle(overlayHost(root), style, pickStyle);

  const refresh = (rebuild = true) => {
    const id = style;
    renderStyles();
    // Friendly fire surprises new players: always say whether it's on.
    const ff = current().friendlyFire
      ? t('Friendly fire on: your own blasts can hurt your team, and you.')
      : t('Friendly fire off: your blasts only hurt the other teams.');
    const presetBlurb = SCHEME_PRESETS.find((p) => p.id === id)?.blurb;
    blurb.textContent = (id === 'custom' ? t('Your own rules: change anything below.') : presetBlurb ? t(presetBlurb) : '') + ' ' + ff;
    if (rebuild || !panel.classList.contains('hidden')) renderPanel();
    persist();
  };

  customiseBtn.onclick = () => {
    panel.classList.toggle('hidden');
    root.classList.toggle('rules-open', !panel.classList.contains('hidden'));
    customiseBtn.textContent = panel.classList.contains('hidden') ? t('Customise') : t('Done');
  };
  refresh();

  const mascot = root.querySelector<HTMLElement>('.mascot')!;
  // Easter egg: the lobby tardigrade is ticklish (TICKLE_POKES pokes and it flips).
  const tickles = new Tickles();
  mascot.onclick = () => {
    if (!tickles.poke()) return;
    mascot.classList.remove('flip');
    void mascot.offsetWidth; // restart the animation
    mascot.classList.add('flip');
    findEgg('tickle');
  };
  const heroTeam = root.querySelector<HTMLElement>('.hero-team')!;
  const renderHero = () => {
    const p = profiles[0];
    mascot.innerHTML = mascotSvg(shown(p.color), wearHat(p.hat), wearSkin(p.skin), wearFace(p.face));
    heroTeam.textContent = t('Your team: {name}', { name: p.name }); // player-entered text: never innerHTML
    heroTeam.style.setProperty('--team', hex(shown(p.color)));
  };
  root.querySelector<HTMLButtonElement>('.hero-edit')!.onclick = () =>
    openTeamEditor(overlayHost(root), 0, profiles[0], (next) => {
      profiles = updateProfile(profiles, 0, next);
      saveProfiles(profiles);
      renderSlots();
      renderHero();
    });
  // Looks (world, music, sounds) right on the lobby, not only in the Shop.
  const looksNow = root.querySelector<HTMLElement>('.looks-now')!;
  const renderLooks = () => (looksNow.textContent = arenaLabel());
  // A seasonal event on now (render/seasons.ts): say so, with its free world.
  const season = currentSeason();
  if (season) {
    const p = root.querySelector<HTMLElement>('.hero-season')!;
    p.hidden = false;
    // The end date in the player's language (English keeps its own short form).
    const ends = lang() === 'en' ? seasonEnds(season) : seasonEndDate(season).toLocaleDateString(lang(), { day: 'numeric', month: 'short', timeZone: 'UTC' });
    p.textContent = `${season.emoji} ${t('{season}! The {world} world is free until {date}.', { season: t(season.name), world: t(arenaTheme(season.arena).name), date: ends })}`;
    p.title = eventPerks(season.hat);
  }
  // The map of the week (maps/rotation.ts): comes up more often, and it's the Daily challenge's map.
  const weekMap = root.querySelector<HTMLElement>('.week-map')!;
  weekMap.textContent = `🗺️ ${t('Map of the week: {map}', { map: t(mapStyleName(featuredMap())) })}`;
  weekMap.title = t('It comes up more often in random matches this week, and it is the Daily challenge map. A new one every Monday.');
  const looks = () => openLooks(overlayHost(root), () => go('shop'), renderLooks, onCoins);
  root.querySelector<HTMLButtonElement>('.hero-looks')!.onclick = looks;
  const nav = root.querySelector<HTMLElement>('.lobby-nav')!;
  const renderNav = () => {
    const { me } = account();
    nav.innerHTML = '';
    const tile = (tab: HubTab, icon: string, label: string, extra = '') => {
      const b = document.createElement('button');
      b.className = 'nav-tile';
      b.dataset.go = tab;
      const i = document.createElement('span');
      i.className = 'nav-icon';
      i.textContent = icon;
      const l = document.createElement('span');
      l.className = 'nav-label';
      l.textContent = label; // may be the player's name: never innerHTML
      b.append(i, l);
      if (extra) {
        const x = document.createElement('span');
        x.className = 'nav-extra';
        x.textContent = extra;
        b.append(x);
      }
      b.onclick = () => go(tab);
      nav.append(b);
    };
    // Coins first and in gold, where they can be bought here.
    if (me?.shop) {
      tile('shop', '🪙', t('Get coins'));
      const coins = nav.lastElementChild as HTMLButtonElement;
      coins.classList.add('nav-coins');
      coins.onclick = () => {
        usage('coinstap', { from: 'nav' });
        onCoins();
      };
    }
    if (me) {
      tile('stats', '📊', t('Stats'));
      tile('shop', '🛍️', t('Shop'), me.user ? `🪙 ${me.wallet.coins} · 🟢 ${me.wallet.slime}` : '');
      tile('account', '👤', me.user ? me.user.name : t('Sign in'));
    }
    // News, with a dot for posts not yet read (on phones it's here, not with the buttons above).
    tile('news', '📰', t('News'));
    const news = nav.lastElementChild as HTMLButtonElement;
    news.classList.add('nav-news');
    const dot = document.createElement('span');
    dot.className = 'news-dot';
    news.append(dot);
    tile('settings', '⚙️', t('Settings'));
  };
  const dash = root.querySelector<HTMLElement>('.dash')!;
  const refreshAccountBits = () => {
    // Hats may have been bought or lost (signed out), or changed in the shop: redraw the team pictures.
    profiles = loadProfiles();
    renderSlots();
    renderHero();
    renderLooks();
    renderDashboard(dash, go);
    root.classList.toggle('solo', !account().me);
    // Get coins: only where coins can be bought (the server's shop is on, and this app or browser can pay).
    const shop = account().me?.shop === true;
    for (const b of root.querySelectorAll<HTMLButtonElement>('.hero-coins, .hero-coins-banner')) {
      b.hidden = !shop;
      b.onclick = () => {
        usage('coinstap', { from: b.classList.contains('hero-coins-banner') ? 'banner' : 'hero' });
        onCoins();
      };
    }
    renderNav();
    // News the player hasn't read yet: a dot on the News button (and on phones, its tile).
    for (const d of root.querySelectorAll<HTMLElement>('.news-dot')) d.hidden = !newsUnread();
  };
  refreshAccountBits();

  const learnBtn = root.querySelector<HTMLButtonElement>('.learn-btn')!;
  // Never tried a lesson on this device: point it out. After that, a dot when
  // there's a new lesson today (it goes once the list has been opened).
  const showSchool = () => {
    if (!tutorialSeen()) {
      learnBtn.textContent = `🎓 ${t('New? Learn to play')}`;
      learnBtn.classList.add('learn-new');
      return;
    }
    const school = schoolToday();
    learnBtn.querySelector('.school-dot')?.remove();
    if (school.offer && !school.seen) {
      const dot = document.createElement('span');
      dot.className = 'school-dot';
      dot.title = t('New today');
      learnBtn.append(dot);
    }
  };
  learnBtn.onclick = () => {
    onTutorial();
    showSchool();
  };
  showSchool();
  mountToday(root.querySelector<HTMLDivElement>('.today-card')!);
  root.querySelector<HTMLButtonElement>('.controls-btn')!.onclick = () => go('settings');
  root.querySelector<HTMLButtonElement>('.practice-btn')!.onclick = onPractice;
  root.querySelector<HTMLButtonElement>('.challenge-btn')!.onclick = onChallenge;
  root.querySelector<HTMLButtonElement>('.replays-btn')!.onclick = onReplays;
  root.querySelector<HTMLButtonElement>('.mapeditor-btn')!.onclick = onMapEditor;
  root.querySelector<HTMLButtonElement>('.guide-btn')!.onclick = () => go('guide');
  const newsBtn = root.querySelector<HTMLButtonElement>('.news-btn')!;
  newsBtn.onclick = () => go('news');
  const onlineBtn = root.querySelector<HTMLButtonElement>('.online-btn')!;
  if (onOnline) onlineBtn.onclick = onOnline;
  else onlineBtn.remove();

  root.querySelector<HTMLButtonElement>('.setup-btn')!.onclick = () => show('setup');
  root.querySelector<HTMLButtonElement>('.setup-back')!.onclick = () => show('home');
  const play = () =>
    onStart({
      players: [...players],
      teams: profiles.slice(0, players.length),
      scheme: current(),
      seed: (Math.random() * 1e9) | 0,
      cpuSkill: skillSel.value as CpuSkill,
    });
  for (const b of root.querySelectorAll<HTMLButtonElement>('.play')) b.onclick = play;
  return {
    el: root,
    refresh: refreshAccountBits,
    back: () => {
      if (root.dataset.view === 'home') return false;
      show('home');
      return true;
    },
    looks,
  };
}

