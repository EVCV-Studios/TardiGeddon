// Best of three: games won per team, carried from one match to the next in the
// match setup. First to two takes it; a drawn game counts for nobody. Pure,
// and free of the sim, so the menu's code can use it.

export const SERIES_WINS = 2;

/** The score after a game (`winner` -1: a draw). */
export function recordWin(wins: readonly number[] | undefined, teams: number, winner: number): number[] {
  return Array.from({ length: teams }, (_, i) => (wins?.[i] ?? 0) + (i === winner ? 1 : 0));
}

/** The team that has taken the series, or -1 while it's still on. */
export function champion(wins: readonly number[]): number {
  return wins.findIndex((w) => w >= SERIES_WINS);
}

/** The score the next match starts with: a finished series doesn't carry over. */
export function carryOn(wins: number[] | undefined): number[] | undefined {
  return wins && champion(wins) < 0 ? wins : undefined;
}
