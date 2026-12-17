// Rooms and accounts share a single game server. Keep quotas across socket lifetimes.
export class ReportLimits {
  private readonly recent = new Map<string, number[]>();
  private sending = 0;

  allow(ip: string, user?: string, now = Date.now()): boolean {
    for (const [key, times] of this.recent) {
      while (times.length && now - times[0] >= 600_000) times.shift();
      if (!times.length) this.recent.delete(key);
    }
    const keys = ['global', 'ip:' + ip];
    if (user) keys.push('user:' + user);
    if (keys.some(key => (this.recent.get(key)?.length ?? 0) >= (key === 'global' ? 50 : 5))) return false;
    for (const key of keys) this.recent.set(key, [...(this.recent.get(key) ?? []), now]);
    return true;
  }

  beginMail(): boolean {
    if (this.sending >= 2) return false;
    this.sending++;
    return true;
  }

  endMail(): void {
    this.sending--;
  }
}
