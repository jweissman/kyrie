import type { Point } from 'kyr-cartographer';
import { FireParts as F } from '../../effects/spells/fire-parts';
import { Facet, type Faceted } from '../../effects/spells/facet';
import type { Down, Flying } from './hall-flights';

// A stone or an arrow that hangs in the air: where, how high, which way it came; since when, in milliseconds; for how
// long it hangs; and which way it lies at the last, in turns of a circle.
export interface Hanging { key: string; what: Flying['what']; at: Point; way: Point; up: number; since: number;
  holds: number; lies: number }

// What a ward has stopped in the air before whoever plays (DR-735): it quivers there, tips over and drops, and lies on
// the floor for a while as anything does that was shot.
export class HallHung {
  // For how long one hangs, at the least, and how much longer some do; and for how long it falls: in milliseconds.
  private static readonly is = { holds: 620, more: 420, falls: 300 } as const;
  all: Hanging[] = [];
  clear(): void { this.all = []; }
  adds(stone: number, { what, way, at }: Flying, up: number): void {
    const key = `hung/${stone}`, part = F.part(key), { holds, more } = HallHung.is;
    this.all.push({ key, what, at, way, up, since: 0, holds: holds + more * part,
      lies: Math.atan2(way[1], way[0]) + (part - 0.5) * 2.6 });
  }
  // What has come down since the last frame.
  on(ms: number): Down[] {
    for (const one of this.all) { one.since += ms; }
    const down = this.all.filter(h => h.since >= h.holds + HallHung.is.falls);
    if (down.length) { this.all = this.all.filter(h => h.since < h.holds + HallHung.is.falls); }
    return down.map(({ what, at, way, lies }): Down => ({ what, at, way, up: 0, in: 'floor', since: 420, lies }));
  }
  // How it is now: how high, and which way, in turns of a circle.
  static now({ up, way, since, holds, lies }: Hanging): { up: number; turn: number } {
    const came = Math.atan2(way[1], way[0]), part = Math.max(0, (since - holds) / HallHung.is.falls);
    const quivers = 0.16 * Math.sin(since * 0.062) * Math.exp(-since / 150);
    return { up: up * (1 - part * part), turn: came + quivers + (lies - came) * part };
  }
  // What it is stopped by: a clear facet at its head, which pales as it begins to drop.
  facets(): Faceted[] {
    return this.all.filter(h => h.since < h.holds + 160).map(({ key, at: [x, y], way, up, since, holds }) => ({
      key, way, at: [x + way[0] * Facet.ahead, y + way[1] * Facet.ahead], up, since: since / 1000,
      much: 1 - F.soft((since - holds + 60) / 220) }));
  }
}
