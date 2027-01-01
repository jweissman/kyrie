import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';

// How many paint a floor's tiles at once: as many as half of the memory that there is now will hold, since whoever else
// is at work on the machine goes on; one always; and no more than there are to do the work.
export class TileHands {
  static readonly most = 4;
  // In megabytes: the most that one of them has been seen to take, with something over; and whoever sets them to work.
  static readonly each = 700;
  static readonly first = 450;
  static of(most: number, there = this.there(), workers = availableParallelism()): number {
    return Math.max(1, Math.min(most, workers, Math.floor((there / 2 - this.first) / this.each)));
  }
  // What is free in megabytes, or what this may take at the most, where it was told (scripts/machine/heavy.sh).
  private static there(): number {
    const free = Number(/^MemAvailable:\s+(\d+)/m.exec(this.read('/proc/meminfo'))?.[1] ?? 4e6) / 1024;
    const group = /^0::(.*)$/m.exec(this.read('/proc/self/cgroup'))?.[1] ?? '/';
    const told = Number(this.read(`/sys/fs/cgroup${group}/memory.max`) || NaN) / 2 ** 20;
    return told > 0 ? Math.min(free, told) : free;
  }
  private static read(file: string): string {
    try { return readFileSync(file, 'utf8'); } catch { return ''; }
  }
}
