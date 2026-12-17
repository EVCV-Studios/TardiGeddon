// Online play: create or join a room by code, wait in the lobby, and start
// a match. The match itself runs in main.ts (Match in online mode).

import { onlineGuide } from './guide';
import { otherPlayer, playerActions, slotName } from './safety';
import { mascotSvg } from './mascot';
import { emblemSvg } from '../render/emblems';
import { hex, shown, teamSymbol } from '../render/palette';
import { SCHEME_PRESETS } from '../sim/schemes';
import { MAX_TEAMS } from '../sim/rosters';
import { loadProfiles, matchNames } from './teams';
import { chargeStyle, controls } from '../input/controls';
import { savedScheme } from './menu';
import { NetClient, serverUrl } from '../net/client';
import { account, refreshAccount, usableArenas, wornLooks } from '../account/session';
import { markOnlineTry, noteSpotted, onlineTry, onlineTryStarted } from '../account/tryOn';
import { theirStyle } from './theirStyle';
import { tierFor } from '../stats/rank';
import { friendsPanel, showInvite } from './friends';
import { myMaps } from './myMaps';
import { MAP_STYLES } from '../sim/terrain/generate';
import { arenaTheme } from '../render/arenas';
import { Lockstep } from '../net/lockstep';
import type { LobbyTeam, ServerMsg } from '../net/protocol';
import { webGameUrl } from '../native';
import { pendingFriend } from '../account/links';
import { t } from '../i18n/i18n';

const REJOIN_KEY = 'tardigeddon.rejoin';

export interface OnlineHooks {
  onBack: () => void;
  onStart: (client: NetClient, ls: Lockstep) => void;
  /** Open a look from "Their style" on the Shop's item page (the room waits, and comes back with Back). */
  onLook?: (client: NetClient, itemId: string) => void;
}

/** What the online screen gives back: the phone's back button, and ways for the page to let go of it. */
export interface OnlineScreen {
  back: () => void;
  /** Stop listening to the room (the connection stays: another screen takes it over). */
  detach: () => void;
  /** Leave the room without going to the menu (the Shop took over from it). */
  close: () => void;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** The host's map and world picks for the room (kept while the page is open). */
const roomPick = { map: 'random', world: '' };

/** Our team (the first saved team profile), as sent to the server, wearing the look marked for an online try (the server checks it). */
function myTeam(): LobbyTeam {
  const p = loadProfiles()[0];
  const team: LobbyTeam = { name: p.name, color: p.color, ...wornLooks(p), names: matchNames(p, 0), charge: chargeStyle(controls()) };
  const tried = onlineTry();
  if (tried) (team as unknown as Record<string, string>)[tried.kind] = tried.ref;
  return team;
}

/** The look marked for an online try, to send along with the team. */
const tryId = (): string | undefined => onlineTry()?.id;

/** Remember the room so a dropped connection (or reload) can rejoin our slot. */
export function saveRejoin(code: string, token: string): void {
  try {
    sessionStorage.setItem(REJOIN_KEY, JSON.stringify({ code, token }));
  } catch {
    /* ignore */
  }
}

export function loadRejoin(): { code: string; token: string } | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(REJOIN_KEY) ?? 'null') as { code: string; token: string } | null;
    return v && typeof v.code === 'string' && typeof v.token === 'string' ? v : null;
  } catch {
    return null;
  }
}

/**
 * Show the online screen. Pass `client` to return to an existing room's
 * lobby after a match; pass `code` to pre-fill (e.g. from a share link).
 */
export function showOnline(
  root: HTMLElement,
  hooks: OnlineHooks,
  opts: { client?: NetClient; code?: string; room?: Extract<ServerMsg, { t: 'room' }> } = {},
): OnlineScreen {
  root.innerHTML = '';
  const menu = el('div', 'menu');
  const card = el('div', 'menu-card online');
  menu.append(card);
  root.append(menu);

  const url = serverUrl();
  let client = opts.client ?? null;
  let off: (() => void) | null = null;
  const status = el('p', 'online-status');

  /** Let go of the room (no menu): the connection closes and the rejoin is forgotten. */
  const close = () => {
    stopQueueClock();
    off?.();
    off = null;
    client?.close();
    try {
      sessionStorage.removeItem(REJOIN_KEY);
    } catch {
      /* ignore */
    }
  };
  const leave = () => {
    close();
    hooks.onBack();
  };
  /** What the phone's back button does on the current screen. */
  let backAction = leave;
  /** The slot whose style is on show (-1: the room itself). */
  let styling = -1;

  const listen = (c: NetClient) => {
    off?.();
    off = c.on((msg: ServerMsg) => {
      if (msg.t === 'error') status.textContent = t(msg.msg);
      else if (msg.t === 'invite') showInvite(msg.from, () => void joinRoom(msg.code));
      else if (msg.t === 'queue') renderQueue(msg.waiting);
      else if (msg.t === 'room') {
        stopQueueClock();
        // Watchers have no slot to come back to.
        if (msg.you >= 0) saveRejoin(msg.code, msg.token);
        // (Someone joining while you look at a player's style doesn't throw you out of it.)
        if (!msg.started) {
          if (styling >= 0) renderStyle(msg, styling);
          else renderLobby(msg);
        }
      } else if (msg.t === 'start') {
        stopQueueClock();
        off?.();
        // The match is on: an online try is used (the server counts it), and the looks others wear are kept for the Shop.
        noteSpotted(msg.teams, msg.you);
        if (onlineTry()) {
          onlineTryStarted();
          void refreshAccount();
        }
        hooks.onStart(c, Lockstep.start(msg.seed, msg.scheme, msg.teams, msg.you));
      } else if (msg.t === 'snapshot') {
        // Rejoined a match in progress.
        off?.();
        hooks.onStart(c, Lockstep.fromSnapshot(msg.state, msg.you));
      }
    });
    c.onDrop = () => {
      status.textContent = t('Lost connection to the game server.');
    };
  };

  /** Join a room by its code (a friend's, or an invite). */
  const joinRoom = async (code: string) => {
    const c = await connect();
    const re = loadRejoin();
    c?.join(code, myTeam(), re && re.code === code ? re.token : undefined, tryId());
  };

  const connect = async (): Promise<NetClient | null> => {
    if (client?.connected) return client;
    if (!url) return null;
    status.textContent = t('Connecting…');
    const c = new NetClient(url);
    try {
      await c.connect();
    } catch (e) {
      status.textContent = t((e as Error).message);
      return null;
    }
    status.textContent = '';
    client = c;
    listen(c);
    return c;
  };

  /**
   * Two columns for phones, side by side in landscape (CSS: .online-col). On
   * bigger screens they don't exist as boxes (display: contents): one column.
   */
  const columns = (): [HTMLElement, HTMLElement] => {
    const a = el('div', 'online-col');
    const b = el('div', 'online-col');
    card.append(a, b);
    return [a, b];
  };

  const renderEntry = () => {
    backAction = leave;
    card.innerHTML = '';
    card.dataset.screen = 'entry';
    card.append(el('h1', 'title-small', t('Play online')));
    if (!url) {
      card.append(el('p', 'online-note', t('Online play isn’t switched on for this version of the game yet.')));
      const back = el('button', 'big-btn secondary', t('Back'));
      back.onclick = leave;
      card.append(back);
      return;
    }
    const team = myTeam();
    const who = el('div', 'online-me');
    who.innerHTML = mascotSvg(shown(team.color), team.hat, team.skin, team.face);
    const name = el('span', 'online-me-name', team.name);
    name.style.color = hex(team.color);
    who.append(name);
    const heading = card.firstElementChild!;
    const [colA, colB] = columns();
    colA.append(heading, who, el('p', 'online-note', t('You play as your first team. Edit it from the main menu.')));
    // A look marked in the Shop ("Wear it online"): said here, where it matters, with a way out.
    const trying = onlineTry();
    if (trying) {
      const note = el('p', 'online-note online-try', t('Trying {name} this match. Everyone sees it.', { name: t(trying.name) }));
      const no = el('button', 'hud-btn online-try-off', t('Not this time'));
      no.onclick = () => {
        markOnlineTry(null);
        renderEntry();
      };
      colA.append(note, no);
    }

    const quick = el('button', 'big-btn', t('⚡ Quick play'));
    quick.onclick = async () => {
      const c = await connect();
      c?.quick(myTeam(), tryId());
    };
    const or = el('p', 'online-note', t('or play with friends:'));
    const create = el('button', 'big-btn secondary', t('Create a room'));
    create.onclick = async () => {
      const c = await connect();
      c?.create(myTeam(), tryId());
    };
    const joinRow = el('div', 'join-row');
    const code = el('input', 'code-input');
    code.placeholder = t('Room code');
    code.maxLength = 8;
    code.autocapitalize = 'characters';
    code.value = opts.code ?? '';
    const join = el('button', 'big-btn secondary', t('Join'));
    join.onclick = async () => {
      const v = code.value.trim().toUpperCase();
      if (v.length !== 8) {
        status.textContent = t('Enter the 8-letter room code.');
        return;
      }
      const c = await connect();
      const re = loadRejoin();
      c?.join(v, myTeam(), re && re.code === v ? re.token : undefined, tryId());
    };
    code.onkeydown = (e) => {
      if (e.key === 'Enter') join.click();
    };
    // Spectate: watch a room's match without playing in it.
    const watch = el('button', 'hud-btn', t('👀 Watch'));
    watch.title = t('Watch this room’s match without playing');
    watch.onclick = async () => {
      const v = code.value.trim().toUpperCase();
      if (v.length !== 8) {
        status.textContent = t('Enter the 8-letter room code.');
        return;
      }
      const c = await connect();
      c?.watch(v);
    };
    joinRow.append(code, join, watch);
    const back = el('button', 'hud-btn online-back', t('← Back'));
    back.onclick = leave;
    const help = el('button', 'hud-btn', t('❓ How online play works'));
    help.onclick = () => {
      const overlay = el('div', 'editor-overlay');
      const box = el('div', 'editor guide-box');
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-label', t('How online play works'));
      const done = el('button', 'big-btn', t('Got it'));
      const close = () => overlay.remove();
      done.onclick = close;
      overlay.onclick = (e) => {
        if (e.target === overlay) close();
      };
      box.append(onlineGuide(), done);
      overlay.append(box);
      root.append(overlay);
      done.focus();
    };
    colA.append(help, back);
    colB.append(quick, or, create, joinRow, status);
    // Signed in: friends, and a connection so friends see you online and can invite you.
    // (Its own part of the card: on phones it's a third column, so the screen fits without scrolling.)
    if (account().me?.user) {
      card.append(friendsPanel({ inRoom: false, onJoin: (c) => void joinRoom(c) }));
      void connect();
    } else if (pendingFriend()) {
      // Came from a friend's link, signed out: friends need an account (the code waits until then).
      status.textContent = t('To add your friend, sign in first (Account). Their code will be waiting.');
    }
    if (opts.code) join.click();
  };

  // Quick play: waiting to be matched.
  let queueClock = 0;
  let queueSince = 0;
  const stopQueueClock = () => {
    clearInterval(queueClock);
    queueClock = 0;
  };
  const renderQueue = (waiting: number) => {
    if (!queueClock) {
      queueSince = performance.now();
      queueClock = window.setInterval(() => {
        const secs = Math.floor((performance.now() - queueSince) / 1000);
        const el2 = card.querySelector('.queue-time');
        if (el2) el2.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
        else stopQueueClock();
      }, 500);
    }
    card.innerHTML = '';
    card.dataset.screen = 'queue';
    card.append(el('h1', 'title-small', t('Quick play')));
    const spin = el('div', 'queue-spin');
    spin.innerHTML = mascotSvg(shown(myTeam().color), myTeam().hat, myTeam().skin, myTeam().face);
    card.append(spin, el('p', 'online-note', waiting > 1 ? t('{n} players waiting… starting soon!', { n: waiting }) : t('Looking for players…')), el('div', 'queue-time', '0:00'));
    const stats = account().me?.user ? account().me?.stats : null;
    if (stats?.ratedGames) {
      const tier = tierFor(stats.rating);
      card.append(el('p', 'online-note', t('Looking for players near your rank ({tier}) first.', { tier: `${tier.emoji} ${t(tier.name)}` })));
    }
    const cpu = el('button', 'big-btn secondary', t('Play a CPU instead'));
    cpu.onclick = () => client?.send({ t: 'quickCpu' });
    const cancel = el('button', 'hud-btn', t('Cancel'));
    cancel.onclick = () => {
      client?.send({ t: 'quickCancel' });
      stopQueueClock();
      renderEntry();
    };
    backAction = () => cancel.click();
    card.append(cpu, status, cancel);
  };

  /** "Their style": every look a player's team wears, each one a tap away from the Shop's page for it. */
  const renderStyle = (room: Extract<ServerMsg, { t: 'room' }>, idx: number) => {
    const slot = room.slots[idx];
    if (!slot) return renderLobby(room);
    styling = idx;
    const toRoom = () => renderLobby(client?.room ?? room);
    backAction = toRoom;
    card.innerHTML = '';
    card.dataset.screen = 'style';
    const head = el('div', 'their-head');
    const pic = el('span', 'their-pic');
    pic.innerHTML = mascotSvg(shown(slot.team.color), slot.team.hat, slot.team.skin, slot.team.face);
    const name = el('h1', 'title-small', t('{name}’s style', { name: slotName(slot) })); // player text: never innerHTML
    const back = el('button', 'hud-btn', t('← Back to the room'));
    back.onclick = toRoom;
    head.append(pic, name, back);
    const grid = theirStyle(slot.team, (id) => client && hooks.onLook?.(client, id));
    card.append(head, grid, el('p', 'online-note', t('Tap a look to see it in the Shop, and try it on.')));
  };

  const renderLobby = (room: Extract<ServerMsg, { t: 'room' }>) => {
    styling = -1;
    backAction = leave;
    card.innerHTML = '';
    card.dataset.screen = 'room';
    const isHost = room.slots[room.you]?.host === true;
    const [colA, colB] = columns();
    colA.append(el('h1', 'title-small', t('Room')));
    const codeBox = el('div', 'room-code', room.code);
    // Phones: the share sheet (Messages, WhatsApp…); tapped there with the app installed, the link opens the app.
    const sheet = 'share' in navigator && matchMedia('(pointer: coarse)').matches;
    const share = el('button', 'hud-btn', sheet ? t('🔗 Share invite link') : t('🔗 Copy invite link'));
    share.onclick = async () => {
      const link = `${webGameUrl()}?room=${room.code}`;
      try {
        if (sheet) {
          await navigator.share({ text: t('Come and play TardiGeddon with me! Room {code}: {link}', { code: room.code, link }) });
          return;
        }
        await navigator.clipboard.writeText(link);
        share.textContent = t('✓ Link copied');
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') share.textContent = link;
      }
    };
    colA.append(codeBox, share);

    const list = el('div', 'lobby-slots');
    room.slots.forEach((s, i) => {
      const row = el('div', 'lobby-slot' + (s.connected ? '' : ' gone'));
      row.style.setProperty('--team', hex(shown(s.team.color)));
      // Tap the tardigrade to see each look the team wears ("Their style").
      const pic = el('button', 'lobby-pic');
      pic.innerHTML = mascotSvg(shown(s.team.color), s.team.hat, s.team.skin, s.team.face);
      pic.setAttribute('aria-label', t('See the style of {name}', { name: slotName(s) }));
      pic.onclick = () => renderStyle(room, i);
      const name = el('span', 'lobby-name', slotName(s)); // player text: never innerHTML
      const tag = el('span', 'lobby-tag', s.cpu ? t('🤖 CPU') : s.host ? t('👑 Host') : i === room.you ? t('You') : '👤');
      if (i === room.you && !s.cpu) tag.textContent = s.host ? t('👑 You') : t('You');
      const badge = el('span', 'team-emblem');
      badge.innerHTML = emblemSvg(s.team.emblem, t('{name} emblem', { name: slotName(s) }));
      const sym = teamSymbol(s.team.color).trim();
      if (sym) {
        const mark = el('span', 'lobby-sym', sym);
        mark.setAttribute('aria-hidden', 'true');
        row.append(pic, badge, mark, name);
      } else row.append(pic, badge, name);
      if (s.badge) {
        const BADGES = {
          creator: ['⭐', t('Creator: makes videos or streams about TardiGeddon')],
          winner: ['🏆', t('Launch Winner: won the 2026–27 launch giveaway')],
          patron: ['💖', t('Patron: backed TardiGeddon at launch')],
          supporter: ['💛', t('Supporter: backed TardiGeddon at launch')],
          founder: ['🌱', t('Founder: here from the start')],
          earlybird: ['🐣', t('Early bird: joined in the first months')],
        } as const;
        const [mark, why] = BADGES[s.badge];
        const f = el('span', 'founder-badge', mark);
        f.title = why;
        f.setAttribute('aria-label', f.title);
        row.append(f);
      }
      if (s.level) {
        const lv = el('span', 'lobby-level', t('Lv {n}', { n: s.level }));
        lv.title = t('Player level: earned by playing');
        row.append(lv);
      }
      row.append(tag);
      if (otherPlayer(s, i, room.you)) row.append(playerActions(root, s, (reason) => client?.report(i, reason), () => renderLobby(client?.room ?? room)));
      if (isHost && s.cpu) {
        const rm = el('button', 'slot-edit', '✕');
        rm.setAttribute('aria-label', t('Remove CPU'));
        rm.onclick = () => client?.send({ t: 'removeSlot', idx: i });
        row.append(rm);
      }
      list.append(row);
    });
    colB.append(list);

    if (isHost) {
      const add = el('button', 'hud-btn', t('+ Add CPU'));
      add.disabled = room.slots.length >= MAX_TEAMS;
      add.onclick = () => client?.send({ t: 'addCpu' });
      const styleRow = el('label', 'online-style', t('Game style') + ' ');
      const sel = el('select');
      const saved = savedScheme();
      for (const p of SCHEME_PRESETS) sel.append(new Option(t(p.name), p.id));
      sel.append(new Option(t('My custom style'), 'custom'));
      sel.value = saved.style;
      styleRow.append(sel);
      // The map and the world everyone in the room sees (a free world, or one the host owns).
      const mapRow = el('label', 'online-style', t('Map') + ' ');
      const mapSel = el('select');
      mapSel.append(new Option(t('Surprise me'), 'random'));
      for (const m of MAP_STYLES) mapSel.append(new Option(t(m.name), m.id));
      // Maps from the host's map editor travel with the rules (the server checks them).
      const mine = myMaps();
      for (const m of mine) mapSel.append(new Option(`🗺️ ${m.name}`, `my:${m.name}`));
      if (![...mapSel.options].some((o) => o.value === roomPick.map)) roomPick.map = 'random';
      mapSel.value = roomPick.map;
      mapSel.onchange = () => (roomPick.map = mapSel.value);
      mapRow.append(mapSel);
      const worldRow = el('label', 'online-style', t('World') + ' ');
      const worldSel = el('select');
      worldSel.append(new Option(t('Each player’s own'), ''));
      for (const id of usableArenas()) worldSel.append(new Option(t(arenaTheme(id).name), id));
      worldSel.value = usableArenas().includes(roomPick.world) ? roomPick.world : '';
      worldSel.onchange = () => (roomPick.world = worldSel.value);
      worldRow.append(worldSel);
      const start = el('button', 'big-btn', t('Start match'));
      start.disabled = room.slots.length < 2;
      start.onclick = () => {
        const base = sel.value === 'custom' ? saved.custom : SCHEME_PRESETS.find((p) => p.id === sel.value)!.scheme;
        const custom = roomPick.map.startsWith('my:') ? mine.find((m) => `my:${m.name}` === roomPick.map)?.map : undefined;
        const scheme = { ...base, mapStyle: roomPick.map === 'random' || custom ? undefined : roomPick.map, customMap: custom, arena: roomPick.world || undefined };
        client?.send({ t: 'start', scheme });
      };
      colB.append(add, styleRow, mapRow, worldRow, start);
      if (room.slots.length < 2) colB.append(el('p', 'online-note', t('Share the code, or add a CPU, to start.')));
    } else {
      colB.append(el('p', 'online-note', room.you < 0 ? t('👀 You’re watching. The match shows here when the host starts it.') : t('Waiting for the host to start the match…')));
    }
    if (room.slots.length > 1) colB.append(el('p', 'online-note online-hint', t('Tap a tardigrade to see their style.')));
    if (room.you >= 0 && account().me?.user) colB.append(friendsPanel({ inRoom: true, onJoin: (c) => void joinRoom(c) }));
    const back = el('button', 'hud-btn online-back', room.you < 0 ? t('Stop watching') : t('Leave room'));
    back.onclick = leave;
    colA.append(status, back);
  };

  if (client) {
    // Back from a match to the same room.
    listen(client);
    if (opts.room && !opts.room.started) renderLobby(opts.room);
    else card.append(el('p', 'online-note', t('Back to the room…')));
  } else {
    renderEntry();
  }
  return {
    back: () => backAction(),
    detach: () => {
      stopQueueClock();
      off?.();
      off = null;
    },
    close,
  };
}
