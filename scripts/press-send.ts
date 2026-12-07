// Sends the press and creator emails in store/social/outreach/, one at a time,
// from your own mailbox. Without --send or --test it only prints them.
//   npx tsx scripts/press-send.ts [--only id,id]
//   npx tsx scripts/press-send.ts --test you@example.com --only games-press
//   npx tsx scripts/press-send.ts --send (--only id,id | --all)
// Settings come from the environment: SMTP_USER, SMTP_PASS (type it only into
// your own terminal), SMTP_HOST (default smtp.stackmail.com), SMTP_PORT (587),
// MAIL_FROM (default "TardiGeddon <SMTP_USER>").

import nodemailer from 'nodemailer';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = join(root, 'store', 'social', 'outreach');
const logFile = join(dir, 'sent-log.json');
const REPLY_TO = 'support@tardigeddon.com';
const PAUSE_MS = 60_000;

interface Recipient { id: string; to: string; template: 'release' | 'local' | 'creator'; greeting: string; opening: string; subject: string; skip?: boolean }
interface Sent { id: string; to: string; at: string }

/** A release from PRESS_RELEASE.md as plain text: the section under `## A.` or `## B.`. */
function release(letter: 'A' | 'B'): string {
  const doc = readFileSync(join(dir, 'PRESS_RELEASE.md'), 'utf8').replace(/\r\n/g, '\n');
  const part = doc.split(/^## /m).find((s) => s.startsWith(`${letter}.`));
  if (!part) throw new Error(`No release ${letter} in PRESS_RELEASE.md`);
  return part.slice(part.indexOf('\n')).replace(/^---$/gm, '').replace(/\*/g, '').trim();
}

const CREATOR = `TardiGeddon is a free turn-based artillery game starring tardigrades: walk, aim, mind the wind and fire across a landscape that breaks apart. Up to 10 teams can share one device, or play friends online with a room code, which suits a video with other people. No ads, and nothing pay-to-win. So you know before you look: the art is made with AI tools and checked by people.

Browser: https://tardigeddon.com/play
iPhone and iPad: https://apps.apple.com/app/id6826841030
Android: https://play.google.com/store/apps/details?id=com.tardigeddon.app
Press kit with screenshots and clips: https://tardigeddon.com/press

Code for your viewers: WATERBEAR (Shop → Gifts) unlocks the Water Bear Ears hat. You're free to record and monetise videos of the game.

This isn't a paid offer, so cover it only if you enjoy it.`;

function body(r: Recipient): string {
  const main = r.template === 'creator' ? CREATOR : release(r.template === 'local' ? 'B' : 'A');
  return `${r.greeting}\n\n${r.opening}\n\n${main}\n\nThanks,\nRichard\nEVCV Studios\n${REPLY_TO}\n\nIf you'd rather not hear from us, just say and we won't write again.\n`;
}

const args = process.argv.slice(2);
const value = (flag: string) => {
  const i = args.indexOf(flag);
  return i < 0 ? undefined : args[i + 1];
};
const send = args.includes('--send');
const test = value('--test');
const only = value('--only')?.split(',');
if (args.includes('--test') && !test?.includes('@')) throw new Error('--test needs your own email address');
if (send && test) throw new Error('Use --send or --test, not both');
if (send && !only && !args.includes('--all')) throw new Error('Say who: --only id,id or --all');

const all: Recipient[] = JSON.parse(readFileSync(join(dir, 'recipients.json'), 'utf8'));
const unknown = only?.filter((id) => !all.some((r) => r.id === id));
if (unknown?.length) throw new Error(`Unknown id: ${unknown.join(', ')}`);
const log: Sent[] = existsSync(logFile) ? JSON.parse(readFileSync(logFile, 'utf8')) : [];
const chosen = all.filter((r) => {
  if (only && !only.includes(r.id)) return false;
  if (r.skip) { console.log(`skip (marked): ${r.id}`); return false; }
  if (!test && log.some((s) => s.to === r.to)) { console.log(`skip (already sent): ${r.id}`); return false; }
  return true;
});

if (!send && !test) {
  for (const r of chosen) console.log(`\n===== ${r.id}\nTo: ${r.to}\nSubject: ${r.subject}\n\n${body(r)}`);
  console.log(`\n${chosen.length} email(s) shown. Nothing was sent.`);
} else {
  const { SMTP_USER: user, SMTP_PASS: pass, SMTP_HOST: host = 'smtp.stackmail.com' } = process.env;
  if (!user || !pass) throw new Error('Set SMTP_USER and SMTP_PASS in this terminal first');
  const port = Number(process.env.SMTP_PORT) || 587;
  const transport = nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465, auth: { user, pass } });
  const picture = join(root, 'store', 'social', 'reddit', 'promo-square.png');
  const list = test ? chosen.slice(0, 1) : chosen;
  for (const [i, r] of list.entries()) {
    if (i > 0) await new Promise((done) => setTimeout(done, PAUSE_MS));
    await transport.sendMail({
      from: process.env.MAIL_FROM || `TardiGeddon <${user}>`,
      replyTo: REPLY_TO,
      to: test ?? r.to,
      subject: test ? `[TEST for ${r.id}] ${r.subject}` : r.subject,
      text: body(r),
      attachments: [{ filename: 'tardigeddon.png', path: picture }],
    });
    if (!test) {
      log.push({ id: r.id, to: r.to, at: new Date().toISOString() });
      writeFileSync(logFile, `${JSON.stringify(log, null, 2)}\n`);
    }
    console.log(`sent: ${r.id} → ${test ?? r.to}`);
  }
  console.log(`${list.length} email(s) sent.`);
}
