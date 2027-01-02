import type { Point } from 'kyr-cartographer';
import type { Arena, Way } from './arena-types';

// The ways of an arena that are gone by in walking on to them, a stair's among them, with nothing pressed (DR-703).
export class ArenaLeads {
  private readonly ways: readonly Way[];
  // The one that was come in by, which takes nobody back who has not stood still or gone off from it: whoever holds a
  // key down through a door would be back where they were.
  private came?: string | undefined;
  // had: whether whoever goes there has had a thing, by what that is called.
  constructor({ spawns = [] }: Arena, private readonly had: (key: string) => boolean) {
    this.ways = spawns.filter(w => w.to && w.through);
  }
  from(way?: string): void { this.came = way; }
  // Half way along it there is no more turning back; but down a stair whoever goes is seen to go, until the floor is
  // over their shoulders.
  private static readonly far = { level: 0.5, down: 0.8 } as const;
  at(at: Point, still: boolean): Way | undefined {
    const on = this.ways.find(w => ArenaLeads.along(w, at) >= ArenaLeads.far[w.steps && !w.up ? 'down' : 'level']
      && (!w.key || this.had(w.key)));
    const came = this.ways.find(w => w.id === this.came);
    if (came && (still || Math.hypot(at[0] - came.at[0], at[1] - came.at[1]) > 3)) { this.came = undefined; }
    if (!on || on.id === this.came) { return undefined; }
    // Told once, should it lead to nowhere that there is.
    this.came = on.id;
    return on;
  }
  // The nearest that is open to them, so many squares off at the most.
  near(at: Point, far: number): Way | undefined {
    let best: Way | undefined, least = far;
    for (const w of this.ways) {
      const off = Math.hypot(at[0] - w.at[0], at[1] - w.at[1]);
      if (off < least && (!w.key || this.had(w.key))) { [best, least] = [w, off]; }
    }
    return best;
  }
  // How far along it somebody is, from 0 where it is come on to, to 1 at its end; and under 0 off it.
  private static along({ through, facing }: Way, [x, y]: Point): number {
    const [l, t, w, h] = through!;
    if (x < l || x > l + w || y < t || y > t + h) { return -1; }
    return [(l + w - x) / w, (t + h - y) / h, (x - l) / w, (y - t) / h][facing]!;
  }
}
