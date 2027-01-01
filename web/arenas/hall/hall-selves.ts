import type { Point } from 'kyr-cartographer';
import type { Happening, Likeness, Standing } from '../../../src/survival/hall-types';
import { ArenaGait } from '../arena-gait';

// One who looks like whoever plays, as they are seen now: where, which way they face, how many double steps they have
// gone and at how much of their pace, and how long since they came, in milliseconds.
export interface Alike { id: string; as: Likeness['as'] | 'image'; at: Point; facing: number; gone: number; pace: number;
  since: number }

// All who look like whoever plays (DR-727): the likenesses that run from them, the double that casts, and the mirror
// images about them; and the panes of force that stand up at a blow. The rules say where each is; the page carries them
// from one word of theirs to the next.
export class HallSelves {
  // How far off the images stand, and how far round they go in a second; and how long a pane is lit by a blow.
  private static readonly about = { off: 0.85, turns: 0.7, most: 5 } as const;
  static readonly lit = 260;
  static readonly shared = 320;
  all: Alike[] = [];
  images = 0;
  // Which way each pane stands from whoever plays, and how long since it took a blow.
  panes: { way: number; since: number }[] = [];
  // To where a blow has gone on from whoever plays, and how long since.
  shares: { to: Point; since: number }[] = [];
  private time = 0;
  clear(): void { [this.all, this.images, this.panes, this.shares] = [[], 0, [], []]; }
  // A pane may stand up at the blow that it takes, and so is told of it before it is there.
  private readonly struck = new Set<number>();
  told(r: Happening): void {
    if (r.kind === 'turned') { this.struck.add(r.pane); }
    if (r.kind === 'shared') { this.shares.push({ to: r.at, since: 0 }); }
  }
  on(ms: number, { likenesses = [], images = 0, panes = [] }: Partial<Standing> = {}): void {
    const had = new Map(this.all.map(a => [a.id, a]));
    this.time += ms;
    this.images = images;
    this.panes = panes.map((way, n) => ({ way,
      since: this.struck.has(n) ? 0 : (this.panes[n]?.since ?? HallSelves.lit) + ms }));
    this.struck.clear();
    for (const one of this.shares) { one.since += ms; }
    this.shares = this.shares.filter(s => s.since < HallSelves.shared);
    this.all = likenesses.map(({ id, as, at, faces }) => {
      const was = had.get(id) ?? { id, as, at, facing: Math.PI / 2, gone: 0, pace: 0, since: 0 };
      const near = 1 - Math.exp(-ms / 60), dx = (at[0] - was.at[0]) * near, dy = (at[1] - was.at[1]) * near;
      const went = Math.hypot(dx, dy), pace = went > 0.003 ? 1 : 0;
      return { ...was, at: [was.at[0] + dx, was.at[1] + dy], facing: faces ?? (pace ? Math.atan2(dy, dx) : was.facing),
        pace,
        gone: was.gone + went / ArenaGait.of(pace).whole, since: was.since + ms };
    });
  }
  // The images, each where it is now about a place, doing as whoever plays does.
  around([x, y]: Point, how: Pick<Alike, 'facing' | 'gone' | 'pace'>): Alike[] {
    const { off, turns, most } = HallSelves.about, many = Math.min(most, this.images);
    return Array.from({ length: many }, (_, n) => {
      const turn = this.time / 1000 * turns + n / many * 2 * Math.PI;
      return { ...how, id: `image-${n}`, as: 'image', since: Infinity,
        at: [x + Math.cos(turn) * off, y + Math.sin(turn) * off * 0.8] };
    });
  }
}
