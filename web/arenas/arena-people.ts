import type { Point } from 'kyr-cartographer';
import { ArenaFigure } from './arena-figure';
import type { Round } from './arena-ground';
import { ArenaGround } from './arena-ground';
import type { Body, Stood } from './arena-painter';
import type { Arena, Somebody, Standing } from './arena-types';

// Whoever else is in an arena, given to it from outside (Arena.people, OR-14352): each stands where a stand of it is,
// stops a step as what is there does, is pointed at as a thing is, and is drawn in the round as whoever plays is.
export class ArenaPeople {
  // The line about somebody, from the middle of their feet, in squares.
  private static readonly about: readonly Point[] = [[-0.2, 0.1], [-0.3, -0.3], [-0.3, -0.85], [-0.2, -1.05],
    [-0.17, -1.35], [0, -1.47], [0.17, -1.35], [0.2, -1.05], [0.3, -0.85], [0.3, -0.3], [0.2, 0.1]];
  private of?: readonly Somebody[] | undefined;
  private all: readonly Standing[] = [];
  private rounds: readonly Round[] = [];
  constructor(private readonly arena: Arena, ground: ArenaGround) {
    ground.else = this.out.bind(this, ground.else);
    ground.heavy = this.heavy.bind(this, ground.heavy);
  }
  // Those who have a place to stand here, and it.
  private get here(): { one: Somebody; at: Point; facing: number }[] {
    const { stands = [], people = [] } = this.arena;
    return people.flatMap(one => stands.filter(s => s.id === one.stand).map(({ at, facing }) =>
      ({ one, at, facing: facing * Math.PI / 2 })));
  }
  private told(): void {
    if (this.of === this.arena.people) { return; }
    this.of = this.arena.people;
    const { wide, tall } = ArenaFigure, { round } = ArenaGround, { here } = this;
    this.rounds = here.map(({ at: [x, y] }): Round => [x, y, round]);
    this.all = here.map(({ one, at: [x, y] }): Standing => ({ name: one.id, kind: 'somebody', what: 'thing', high: tall,
      at: [x - wide, y - wide, 2 * wide, 2 * wide],
      outline: ArenaPeople.about.map(([dx, dy]) => [x + dx, y + dy] as const) }));
  }
  get pointed(): readonly Standing[] { this.told(); return this.all; }
  // Who is so near a place that they can be spoken to from there, whichever way one faces: the nearest.
  private static readonly near = 3;
  by([x, y]: Point): Standing | undefined {
    this.told();
    let best: Standing | undefined, least = ArenaPeople.near;
    for (const [i, [px, py]] of this.rounds.entries()) {
      const far = Math.hypot(px - x, py - y);
      if (far < least) { [best, least] = [this.all[i], far]; }
    }
    return best;
  }
  private out(things: ArenaGround['else'], at: [number, number], wide: number): [number, number] {
    let [x, y] = things?.(at, wide) ?? at;
    this.told();
    for (const [fx, fy, round] of this.rounds) {
      const far = Math.hypot(x - fx, y - fy), want = wide + round;
      if (far >= want) { continue; }
      const [dx, dy] = far > 1e-6 ? [(x - fx) / far, (y - fy) / far] : [0, 1];
      [x, y] = [fx + dx * want, fy + dy * want];
    }
    return [x, y];
  }
  // The same rounds again for as long as none of either has changed.
  private kept?: { from: readonly Round[]; rounds: readonly Round[]; all: readonly Round[] };
  private static readonly none: readonly Round[] = [];
  private heavy(things: ArenaGround['heavy']): readonly Round[] {
    const from = things?.() ?? ArenaPeople.none;
    this.told();
    const { kept, rounds } = this;
    if (kept?.from === from && kept.rounds === rounds) { return kept.all; }
    this.kept = { from, rounds, all: rounds.length ? [...from, ...rounds] : from };
    return this.kept.all;
  }
  // put: where a place is on the canvas; unit: how many of its points there are to a square.
  stood(put: (at: Point) => [number, number], unit: number): Stood[] {
    return this.here.map(({ one: { id, looks: [of, who] }, at, facing }) => {
      const body: Body = { of, who, facing, gone: 0, pace: 0 };
      return { id, at, put: put(at), unit, tall: ArenaFigure.tall, wide: ArenaFigure.wide, body,
        draw: ArenaFigure.as.bind(ArenaFigure, { facing, gone: 0, pace: 0 }) };
    });
  }
}
