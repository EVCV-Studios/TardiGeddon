import { CUSTOM_MAX_W, CUSTOM_MAX_H } from '../src/sim/terrain/custom';
import type { Room } from './room';

// Leave space for a maximum-size world, the replay worker and the Node heap.
export function terrainAvailable(rooms: Iterable<Room>): boolean {
  let bytes = CUSTOM_MAX_W * CUSTOM_MAX_H;
  for (const room of rooms) bytes += room.world?.terrain.mask.byteLength ?? 0;
  return bytes <= 96 * 1024 * 1024;
}

export class SocketWork {
  private pending = 0;
  private lookups = new Map<string, number>();
  private bytes = new Map<string, number>();
  private total = 0;
  private second = -1;

  begin(ip: string): boolean {
    const n = this.lookups.get(ip) ?? 0;
    if (n >= 4 || this.pending >= 16) return false;
    this.pending++;
    this.lookups.set(ip, n + 1);
    return true;
  }

  finish(ip: string): void {
    const n = this.lookups.get(ip)! - 1;
    if (n) this.lookups.set(ip, n);
    else this.lookups.delete(ip);
    this.pending--;
  }

  accept(ip: string, size: number, now = Date.now()): boolean {
    const second = Math.floor(now / 1000);
    if (second !== this.second) {
      this.second = second;
      this.bytes.clear();
      this.total = 0;
    }
    const n = (this.bytes.get(ip) ?? 0) + size;
    if (n > 512 * 1024 || this.total + size > 4 * 1024 * 1024) return false;
    this.bytes.set(ip, n);
    this.total += size;
    return true;
  }
}
