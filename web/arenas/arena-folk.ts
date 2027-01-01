import type { Point } from 'kyr-cartographer';
import type { Round } from './arena-ground';
import type { Arena, Person, Standing } from './arena-types';

// Somebody who stands there: which way they face now, and a tick ago.
export interface Folk { person: Person; facing: number; was: number }

// Those who stand in an arena at their work (OR-14146). Each turns to whoever comes near, and back again. They go
// nowhere, and so are a part of its floor for whoever walks on it.
export class ArenaFolk {
  // How near somebody is looked at from, in squares; how much of the way round they turn in a tick, and the most.
  private static readonly near = 4.5;
  private static readonly turns = { part: 0.22, most: 0.2 } as const;
  private static readonly round = 0.3;
  // What any of them is called by (Standing.name).
  private static readonly of = 'person/';
  readonly all: readonly Folk[];
  readonly pointed: readonly Standing[];
  turning = false;
  constructor({ people = [] }: Pick<Arena, 'people'>) {
    this.all = people.map((person): Folk => {
      const facing = person.facing * Math.PI / 2;
      return { person, facing, was: facing };
    });
    this.pointed = people.map(p => ArenaFolk.standing(p));
  }
  static rounds({ people = [] }: Pick<Arena, 'people'>): Round[] {
    return people.map(({ at: [x, y] }): Round => [x, y, this.round]);
  }
  // How somebody who is pointed at is shown to be: by a ring about their feet, which leaves them as they are.
  ringed(at?: Standing): Standing | undefined {
    const one = at && this.all.find(({ person }) => at.name === ArenaFolk.of + person.id);
    if (!one) { return at; }
    const [x, y] = one.person.at;
    return this.rings[at.name] ??= { ...at, outline: Array.from({ length: 28 }, (_, i): Point =>
      [x + 0.5 * Math.cos(i * Math.PI / 14), y + 0.3 * Math.sin(i * Math.PI / 14)]) };
  }
  private readonly rings: Record<string, Standing> = {};
  tick([x, y]: Point): void {
    const { near, turns: { part, most } } = ArenaFolk;
    this.turning = false;
    for (const f of this.all) {
      const { at, facing } = f.person, dx = x - at[0], dy = y - at[1];
      const to = Math.hypot(dx, dy) < near ? Math.atan2(dy, dx) : facing * Math.PI / 2;
      const off = Math.atan2(Math.sin(to - f.facing), Math.cos(to - f.facing));
      f.was = f.facing;
      if (Math.abs(off) < 0.01) { continue; }
      f.facing += Math.max(-most, Math.min(most, off * part));
      this.turning = true;
    }
  }
  // Outlined about the whole of them as they are seen.
  private static standing({ id, at: [x, y], room }: Person): Standing {
    const { round } = this, outline = Array.from({ length: 20 }, (_, i): Point => {
      const turn = i / 20 * 2 * Math.PI;
      return [x + 0.42 * Math.cos(turn), y + (Math.sin(turn) > 0 ? 0.24 * Math.sin(turn) : 1.1 * Math.sin(turn) - 0.4)];
    });
    return { name: this.of + id, what: 'thing', kind: 'person', room, outline,
      at: [x - round, y - round, 2 * round, 2 * round], high: 1.4 };
  }
}
