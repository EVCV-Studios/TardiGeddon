// Deploys the online game server to Fly.io: npm run deploy:server
//
// Always the latest merged code (origin/main), from a clean copy made for the
// purpose, so it doesn't matter which branch this folder is on or what's being
// edited in it: `fly deploy` by hand sends whatever the folder holds, and has
// put an old server live that way.
//
//   npm run deploy:server -- --dry-run   everything but the deploy itself

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dryRun = process.argv.includes('--dry-run');
/** What the image is built from (Dockerfile), and Fly's own settings. */
const PARTS = ['fly.toml', 'Dockerfile', '.dockerignore', 'package.json', 'package-lock.json', 'tsconfig.json', 'src', 'server'];

const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const fly = (args, cwd = root) => spawnSync('fly', args, { cwd, stdio: 'inherit' }).status === 0;

function deploy() {
  console.log('Getting the latest merged code…');
  try {
    git('fetch', '--quiet', 'origin', '+refs/heads/main:refs/remotes/origin/main');
  } catch {
    console.error('Could not reach GitHub, so nothing was deployed.');
    return false;
  }
  const commit = git('rev-parse', 'refs/remotes/origin/main');

  const tmp = mkdtempSync(join(tmpdir(), 'tardigeddon-server-'));
  try {
    const copy = join(tmp, 'app');
    mkdirSync(copy);
    git('archive', '--format=tar', `--output=${join(tmp, 'app.tar')}`, commit, ...PARTS);
    // (A relative name: some versions of tar read "C:" as another computer.)
    execFileSync('tar', ['-xf', '../app.tar'], { cwd: copy });
    const { version } = JSON.parse(readFileSync(join(copy, 'package.json'), 'utf8'));
    console.log(`\nServer ${version}: ${git('log', '-1', '--format=%h %s', commit)}\n`);

    if (dryRun) {
      console.log('Dry run: nothing was deployed.');
      return true;
    }
    if (spawnSync('fly', ['auth', 'whoami'], { stdio: 'ignore' }).status !== 0) {
      console.log('Signing in to Fly.io first (it opens your browser)…');
      if (!fly(['auth', 'login'])) {
        console.error('Could not sign in to Fly.io, so nothing was deployed.');
        return false;
      }
    }
    // One machine only: rooms live in its memory (docs/ONLINE.md).
    if (!fly(['deploy', '--ha=false'], copy)) {
      console.error('\nThe deploy did not finish: see the messages above.');
      return false;
    }
    console.log(`\nServer ${version} is live.`);
    return true;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

process.exitCode = deploy() ? 0 : 1;
