import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import type { Ground } from '../../src/survival/hall-types';
import { ArenaSheets } from '../../src/topology/arenas/arena-sheets';
import { HallRoom, type Floor } from '../../web/arenas/hall/hall-room';
import { ArenaBook } from '../arenas/arena-book';

// What every measure of the hall without a page shares: the hall itself, laid once; and as many programs to play in as
// this machine has room for, since others work on it too.
export class HallWorkers {
  private static readonly halls = {} as Record<string, { room: Floor; ground: Ground } | undefined>;
  // An arena by its kind. What was drawn to lay it is some three hundred megabytes that nothing needs again, and is let
  // go at once.
  static hall(kind: string): { room: Floor; ground: Ground } {
    return this.halls[kind] ??= this.laid(kind);
  }
  private static laid(kind: string): { room: Floor; ground: Ground } {
    const room = HallRoom.told(ArenaSheets.sheet(ArenaBook.all.laid(kind, 'one')));
    Bun.gc(true);
    return { room, ground: HallRoom.ground(room) };
  }
  // How much one program takes, in megabytes, as it was measured; the most there are at once; and what part of the
  // memory that is free they may have together.
  private static readonly takes = 400;
  private static readonly most = 4;
  private static readonly part = 1 / 3;
  static many(free = this.free()): number {
    return Math.max(1, Math.min(this.most, availableParallelism() - 2, Math.floor(free * this.part / this.takes)));
  }
  // In megabytes, what can be had without anything being put out to the disk.
  private static free(): number {
    const told = /^MemAvailable:\s+(\d+)/m.exec(readFileSync('/proc/meminfo', 'utf8'));
    return told ? Number(told[1]) / 1024 : this.takes / this.part;
  }
  // A script of this kind, run by so many of itself, each told which part it has; and what each says, as JSON.
  static async every<T>(script: string, args: readonly string[]): Promise<T[]> {
    const many = this.many();
    console.error(`${many} program${many > 1 ? 's' : ''} at once`);
    const parts = Array.from({ length: many }, (_, n) => Bun.spawn(['bun', '--smol', script, ...args, `${n}`, `${many}`],
      { stdout: 'pipe', stderr: 'inherit' }));
    return (await Promise.all(parts.map(p => new Response(p.stdout).json() as Promise<T[]>))).flat();
  }
}
