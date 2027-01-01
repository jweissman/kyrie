import { ArenaBlows } from '../arenas/arena-blows';
import type { Frame, Stood, Thing } from '../arenas/arena-painter';
import type { EffectPainter } from './effect-painter';
import type { Cell } from './effect-plan';
import type { Point } from './effect-types';
import type { Placed } from './figure-sheet';
import type { GlCard } from './gl-card';
import type { HallMarks } from './hall-marks';
import { picture } from './hall-shader';
import type { Hall, HallThings } from './hall-things';
import type { PoolPainter } from './pool-painter';
import { PoolView } from './pool-view';

// What there is besides the frame: who draws things, the water and the flames; the flames in view; and the mist, drawn
// small, where there is any.
interface With {
  things: HallThings; pools: PoolView; effects: EffectPainter; flames: readonly Cell[]; mist?: WebGLTexture;
}

// All that is on an arena's floor, once that is drawn and lit, in the order that the eye has it (OR-14180).
export class HallStanding {
  // How far off a thing is for the card: what stands, by how far down the floor its foot is, from 0.8 to -0.8; and past
  // all of that whatever lies.
  static readonly deeps = { floor: 0.9, water: 0.85, marks: 0.82 } as const;
  constructor(private readonly card: GlCard, private readonly marks: HallMarks, private readonly water: PoolPainter) {}
  get ground(): HallMarks['ground'] { return this.marks.ground; }
  draw(frame: Frame, hall: Hall, by: With): void {
    const { marks, card: { gl } } = this, { view, deep } = hall, { points } = frame, { deeps } = HallStanding;
    const loose = frame.things.filter((t): t is Thing => !('draw' in t));
    const people = by.things.sheet.place(frame.things.filter((t): t is Stood => 'draw' in t));
    marks.holes(frame.holes, view, deeps.floor);
    by.things.things(loose, hall, deeps.floor);
    by.things.shadows(people, hall, deeps.floor);
    this.pools(frame, hall, people, by);
    if (by.mist) { this.misted(hall, by.mist); }
    marks.rings(frame.rings.filter(r => !r.through), view, { points, deep: deeps.marks });
    if (frame.swing) { marks.swept(frame.swing, view, { round: ArenaBlows, deep: deeps.marks }); }
    // A ring that is seen through whatever hides it is drawn again there, and there alone.
    const through = frame.rings.filter(r => r.through);
    marks.rings(through, view, { points, deep });
    this.stood(hall, { loose, people }, by);
    gl.depthFunc(gl.GREATER);
    marks.rings(through, view, { points, hidden: true, deep });
    gl.depthFunc(gl.LEQUAL);
  }
  private pools(frame: Frame, hall: Hall, people: readonly Placed[], { pools, things }: With): void {
    const { card: { gl } } = this, { view, field } = hall, deep = HallStanding.deeps.water;
    const all = pools.see(frame, view);
    if (!all.length) { return; }
    gl.depthMask(true);
    for (const s of all) { this.water.draw(s, field, { view, deep }); }
    gl.depthMask(false);
    // Whoever is near is seen in the water, and nowhere but there.
    gl.depthFunc(gl.EQUAL);
    things.mirrors(people.filter(p => all.some(s => PoolView.near(s.pool, p.one.at))), hall,
      { deep, sunk: pools.pools.sunk.bind(pools.pools) });
    gl.depthFunc(gl.LEQUAL);
  }
  private misted({ view: { wide, tall }, sky, field }: Hall, shown: WebGLTexture): void {
    const { card } = this, told = [1, 1, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    card.use(picture, { sky }, { shown, field });
    card.draw(card.box([0, 0, wide, tall], (a, b) => [a, 1 - b, ...told, a, 1 - b, 0, HallStanding.deeps.marks]));
  }
  // Whatever is just behind a flame, before it; then the flames, all at once; and then the rest, the nearest last.
  private stood(hall: Hall, { loose, people }: { loose: readonly Thing[]; people: readonly Placed[] }, by: With): void {
    const fires = by.flames.map(c => c.of.at), { behind } = HallStanding;
    const [far, near] = [true, false].map(is => ({ loose: loose.filter(t => behind(fires, t.at) === is),
      people: people.filter(p => behind(fires, p.one.at) === is) }));
    this.mingled(hall, far!, by);
    by.effects.cells(by.flames, c => hall.deep(c.of.at[1]));
    this.mingled(hall, near!, by);
  }
  private static behind(this: void, fires: readonly Point[], [x, y]: Point): boolean {
    return fires.some(([fx, fy]) => Math.abs(x - fx) < 3 && y < fy && y > fy - 6);
  }
  private mingled(hall: Hall, { loose, people }: { loose: readonly Thing[]; people: readonly Placed[] },
    { things, pools }: With): void {
    let i = 0;
    for (const p of people) {
      const from = i;
      while (i < loose.length && loose[i]!.at[1] <= p.one.at[1]) { i++; }
      things.things(loose.slice(from, i), hall);
      things.figures([p], hall, at => pools.pools.sunk(at));
    }
    things.things(loose.slice(i), hall);
  }
}
