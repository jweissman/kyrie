import { ArenaBlows } from '../arenas/arena-blows';
import type { Frame, Thing } from '../arenas/arena-painter';
import type { EffectPainter } from './effect-painter';
import type { Cell } from './effect-plan';
import type { Point } from './effect-types';
import type { Placed } from './figure-sheet';
import { GlCard, type Kept } from './gl-card';
import type { HallFloor } from './hall-floor';
import type { Ready } from './hall-making';
import type { HallMarks } from './hall-marks';
import { picture } from './hall-shader';
import type { Hall, HallThings } from './hall-things';
import { Mingled } from './mingled';
import type { PoolPainter } from './pool-painter';
import { PoolView } from './pool-view';
import type { Piece, Pieces } from './spells/piece';
import { PiecePainter } from './spells/piece-painter';

// What there is besides the frame: who draws things, the water and the flames; the flames in view; and the mist, drawn
// small, where there is any.
interface With {
  floor: HallFloor; things: HallThings; pools: PoolView; effects: EffectPainter; flames: readonly Cell[];
  mist?: WebGLTexture; has: Ready;
}

// All that is on an arena's floor, once that is drawn and lit, in the order that the eye has it (OR-14180).
export class HallStanding {
  // How far off a thing is for the card: what stands, by how far down the floor its foot is, from 0.8 to -0.8; and past
  // all of that whatever lies.
  static readonly deeps = { floor: 0.9, water: 0.85, marks: 0.82 } as const;
  private readonly pieces: PiecePainter;
  constructor(private readonly card: GlCard, private readonly marks: HallMarks, private readonly water: PoolPainter) {
    this.pieces = new PiecePainter(card);
  }
  get ground(): HallMarks['ground'] { return this.marks.ground; }
  draw(frame: Frame, hall: Hall, by: With): void {
    const { marks, card: { gl } } = this, { view, deep } = hall, { points } = frame, { deeps } = HallStanding;
    const { things: { sheet } } = by, all = frame.things.map(t => sheet.raised(t, view)), { clock } = this.card;
    clock.at('people');
    // Until the card can draw flames, whatever has a picture besides is seen by that, or it would not be seen at all.
    const seen = all.filter(t => 'draw' in t || !(t.mark && by.has.flames));
    const lit = seen.filter((t): t is Thing => !('draw' in t)), loose = lit.filter(t => !t.glows);
    const people = sheet.place(seen.filter(t => 'draw' in t || t.glows), view, frame.seconds);
    clock.at('marks');
    marks.holes(frame.holes, view, deeps.floor);
    clock.at('things');
    by.things.things(lit, hall, deeps.floor);
    if (frame.spells) { this.pieces.draw(frame.spells.under, view, () => deeps.marks); }
    clock.at('people');
    by.things.shadows(people, hall, deeps.floor);
    clock.at('water');
    this.pools(frame, hall, people, by);
    clock.at('mist');
    if (by.mist) { this.misted(hall, by.mist); }
    by.floor.hides(hall);
    clock.at('marks');
    marks.rings(frame.rings.filter(r => !r.through), view, { points, deep: deeps.marks });
    if (frame.swing) { marks.swept(frame.swing, view, { round: ArenaBlows, deep: deeps.marks }); }
    // A ring that is seen through whatever hides it is drawn again there, and there alone.
    const through = frame.rings.filter(r => r.through);
    marks.rings(through, view, { points, deep });
    this.stood(hall, { loose, people }, by, frame.spells);
    if (frame.spells) { this.pieces.draw(frame.spells.over, view, deep); }
    clock.at('marks');
    gl.depthFunc(gl.GREATER);
    marks.rings(through, view, { points, hidden: true, deep });
    gl.depthFunc(gl.LEQUAL);
  }
  private pools(frame: Frame, hall: Hall, people: readonly Placed[], { pools, things, has }: With): void {
    const { card: { gl } } = this, { view, field } = hall, deep = HallStanding.deeps.water;
    const all = pools.see(frame, view);
    if (!all.length || !has.water) { return; }
    gl.depthMask(true);
    for (const s of all) { this.water.draw(s, field, { view, deep }); }
    gl.depthMask(false);
    if (!has.mirror) { return; }
    // Whoever is near is seen in the water, and nowhere but there.
    gl.depthFunc(gl.EQUAL);
    things.mirrors(people.filter(p => !p.glows && all.some(s => PoolView.near(s.pool, p.one.at))), hall,
      { deep, sunk: pools.pools.sunk.bind(pools.pools) });
    gl.depthFunc(gl.LEQUAL);
  }
  // The whole of the view, as far off as the mist.
  private whole?: Kept;
  private misted({ sky, field }: Hall, shown: WebGLTexture): void {
    const { card } = this;
    this.whole ??= card.keep(GlCard.six.flatMap(([a, b]) => [a * 2 - 1, b * 2 - 1, a, b, 1, 1, 0.5,
      ...Array<number>(9).fill(0), a, b, 0, HallStanding.deeps.marks]));
    card.use(picture, { sky }, { shown, field });
    card.again(this.whole);
  }
  // Whatever is just behind a flame, before it; then the flames, all at once; and then the rest, the nearest last.
  private stood(hall: Hall, { loose, people }: { loose: readonly Thing[]; people: readonly Placed[] }, by: With,
    spells?: Pieces): void {
    if (spells?.among.length) { this.amid(hall, { loose, people }, by, spells); return; }
    const far = { loose: [] as Thing[], people: [] as Placed[] };
    const near = { loose: [] as Thing[], people: [] as Placed[] };
    for (const t of loose) { (HallStanding.behind(by.flames, t.at) ? far : near).loose.push(t); }
    for (const p of people) { (HallStanding.behind(by.flames, p.one.at) ? far : near).people.push(p); }
    const { clock } = this.card;
    clock.at('things');
    this.mingled(hall, far, by);
    by.effects.cells(by.flames, c => hall.deep(c.of.at[1]));
    clock.at('things');
    this.mingled(hall, near, by);
  }
  // Where there is a spell among them: each piece of it in its turn, by its own row; and all those at once that have
  // nobody between them, for a card minds many small goes more than all that is in them.
  private amid(hall: Hall, { loose, people }: { loose: readonly Thing[]; people: readonly Placed[] }, by: With,
    { among, thins }: Pieces): void {
    by.effects.cells(by.flames, c => hall.deep(c.of.at[1]));
    const { row } = HallStanding;
    const rows = [...loose.map(t => t.at[1]), ...people.map(p => p.one.at[1])].sort((a, b) => a - b);
    let past = -Infinity, next = 0;
    for (let i = 0; i < among.length;) {
      const from = i, to = row(among[i]!);
      while (next < rows.length && rows[next]! <= to) { next++; }
      const until = rows[next] ?? Infinity;
      while (i < among.length && row(among[i]!) < until) { i++; }
      this.between(hall, { loose, people }, by, [past, to]);
      this.pieces.draw(among.slice(from, i), hall.view, hall.deep, thins);
      past = to;
    }
    this.between(hall, { loose, people }, by, [past, Infinity]);
  }
  // Whoever stands past one row of the floor, and no further than another.
  private between(hall: Hall, { loose, people }: { loose: readonly Thing[]; people: readonly Placed[] }, by: With,
    [past, to]: readonly [number, number]): void {
    const mine = { loose: loose.filter(t => t.at[1] > past && t.at[1] <= to),
      people: people.filter(({ one: { at: [, y] } }) => y > past && y <= to) };
    if (mine.loose.length || mine.people.length) { this.mingled(hall, mine, by); }
  }
  private static row(this: void, { row, at }: Piece): number { return row ?? at[1]; }
  // Asked of every loose thing in view at every fire: so nothing is made here, a point taken apart being thrown away.
  private static behind(flames: readonly Cell[], at: Point): boolean {
    for (const { of: { at: fire } } of flames) {
      const under = fire[1] - at[1];
      if (under > 0 && under < 6 && Math.abs(at[0] - fire[0]) < 3) { return true; }
    }
    return false;
  }
  private mingled(hall: Hall, { loose, people }: { loose: readonly Thing[]; people: readonly Placed[] },
    { things, pools }: With): void {
    for (const go of Mingled.goes(loose, people, hall.view)) {
      things.things(go.loose, hall);
      things.figures(go.people, hall, pools.pools);
    }
  }
}
