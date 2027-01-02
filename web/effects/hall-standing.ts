import { ArenaBlows } from '../arenas/arena-blows';
import type { Frame, Stood, Thing } from '../arenas/arena-painter';
import type { EffectPainter } from './effect-painter';
import type { Cell } from './effect-plan';
import type { Point, View } from './effect-types';
import type { Placed } from './figure-sheet';
import { GlCard, type Kept } from './gl-card';
import type { HallFloor } from './hall-floor';
import type { Ready } from './hall-making';
import type { HallMarks } from './hall-marks';
import { picture } from './hall-shader';
import { Press } from './press';
import { HallLedger } from './hall-ledger';
import type { Hall, HallThings } from './hall-things';
import { Mingled } from './mingled';
import type { PoolPainter } from './pool-painter';
import { PoolView } from './pool-view';
import type { Pieces } from './spells/piece';
import { PiecePainter } from './spells/piece-painter';

// What there is besides the frame: who draws things, the water and the flames; the flames in view; and the mist, drawn
// small, where there is any.
interface With {
  floor: HallFloor; things: HallThings; press: Press; pools: PoolView; effects: EffectPainter; flames: readonly Cell[];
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
  draw(frame: Frame, whole: Hall, by: With): void {
    const { marks, card: { gl } } = this, { view, deep } = whole, { points } = frame, { deeps } = HallStanding;
    const { things: { sheet } } = by, { clock } = this.card;
    this.pieces.lies(!frame.dusk);
    clock.at('people');
    const { stood, lit, loose } = HallStanding.sorted(frame, by, view);
    const people = sheet.place(stood, view, frame.seconds);
    const own = frame.opens ? people.filter(p => frame.who.some(w => w.id === p.one.id)) : [];
    const press = by.press.now(own[0], people, frame), hall = HallStanding.veiled(whole, own[0], press);
    clock.at('marks');
    marks.holes(frame.holes, view, deeps.floor);
    clock.at('things');
    by.things.things(lit, hall, deeps.floor);
    if (frame.spells?.under.length) {
      clock.at('spells');
      this.pieces.draw(frame.spells.under, view, () => deeps.marks);
    }
    clock.at('people');
    by.things.shadows(people, hall, deeps.floor);
    clock.at('water');
    this.pools(frame, hall, people, by);
    clock.at('mist');
    if (by.mist) { this.misted(hall, by.mist); }
    // Where the floor is opened about somebody, roots lie lower than any body or spell, and hide none (DR-733).
    if (!frame.opens) { by.floor.hides(hall); }
    clock.at('marks');
    marks.rings(frame.rings.filter(r => !r.through), view, { points, deep: deeps.marks });
    if (frame.swing) { marks.swept(frame.swing, view, { round: ArenaBlows, deep: deeps.marks }); }
    // A ring that is seen through whatever hides it is drawn again there, and there alone.
    const through = frame.rings.filter(r => r.through);
    marks.rings(through, view, { points, deep });
    this.edged(people, hall, { points, by });
    this.stood(hall, { loose, people }, by, frame.spells);
    if (frame.spells?.over.length) {
      clock.at('spells');
      this.pieces.over(frame.spells.over, view, deep);
    }
    clock.at('marks');
    gl.depthFunc(gl.GREATER);
    marks.rings(through, view, { points, hidden: true, deep });
    // And whoever plays, as through a veil, whatever is before them: a wall, a pillar, or the crowd that they are in.
    if (frame.opens) {
      gl.depthFunc(gl.ALWAYS);
      by.things.through(own, hall, press);
      if (press) { by.things.outlined(own, { ...HallStanding.line, wide: HallStanding.line.wide * points,
        colour: frame.opens.line ?? HallStanding.line.colour, part: press }); }
      // What the numbers say is over all of that.
      by.things.things(lit.filter(t => t.says), hall);
    }
    gl.depthFunc(gl.LEQUAL);
  }
  // Whoever is low, by day, with a pale line about them and a dark one about that, beneath their own picture.
  private edged(people: readonly Placed[], { edges, deep }: Hall, { points, by }: { points: number; by: With }): void {
    const low = edges ? people.filter(({ glows, one: { tall, burnt, body } }) =>
      !glows && !burnt && !body?.lies && tall < edges) : [];
    if (low.length) { by.things.outlined(low, { wide: 0.9 * points, colour: [226, 204, 168], part: 0.8, deep }); }
  }
  // Those who have a place on the sheet, and the lights that have; all that has a picture, in which those are too; and
  // of that whatever is drawn among whoever stands there. Late in a run there are a thousand pieces of gold among them,
  // and they are gone through once.
  private static sorted({ things, opens }: Frame, { things: { sheet }, has }: With, view: View):
  { stood: (Stood | Thing)[]; lit: Thing[]; loose: Thing[] } {
    const stood: (Stood | Thing)[] = [], lit: Thing[] = [], loose: Thing[] = [];
    for (const told of things) {
      const t = 'draw' in told || !told.body ? told : sheet.raised(told, view);
      if ('draw' in t) { stood.push(t); continue; }
      // Until the card can draw flames, whatever has a picture besides is seen by that, or it would not be seen at all.
      if (t.mark && has.flames) { continue; }
      // A light has no shadow.
      if (t.shade[2] || t.says) { lit.push(t); }
      if (t.glows) { stood.push(t); } else if (!(t.says && opens)) { loose.push(t); }
    }
    return { stood, lit, loose };
  }
  // How much of those who stand before whoever plays is not seen, just about them, and how far about, in squares.
  private static readonly thins = 0.6;
  private static readonly about = 1.15;
  // How wide their outline is, in points of the page, and its colour where none is told.
  private static readonly line = { wide: 1.4, colour: [255, 236, 200] } as const;
  private static veiled(hall: Hall, own: Placed | undefined, part: number): Hall {
    if (!own || !part) { return hall; }
    const { put: [x, y], tall, unit, at, row = at[1] } = own.one;
    return { ...hall, veil: { at: [x, y - tall * 0.5 * unit], deep: hall.deep(row), part: part * this.thins,
      far: this.about * unit } };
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
    if (spells?.among.length) {
      by.effects.cells(by.flames, c => hall.deep(c.of.at[1]));
      this.mingled(hall, { loose, people }, by, spells);
      return;
    }
    const far = { loose: [] as Thing[], people: [] as Placed[] };
    const near = { loose: [] as Thing[], people: [] as Placed[] };
    for (const t of loose) { (HallStanding.behind(by.flames, t.at) ? far : near).loose.push(t); }
    for (const p of people) { (HallStanding.behind(by.flames, p.one.at) ? far : near).people.push(p); }
    this.mingled(hall, far, by);
    by.effects.cells(by.flames, c => hall.deep(c.of.at[1]));
    this.mingled(hall, near, by);
  }
  // Asked of every loose thing in view at every fire: so nothing is made here, a point taken apart being thrown away.
  private static behind(flames: readonly Cell[], at: Point): boolean {
    for (const { of: { at: fire } } of flames) {
      const under = fire[1] - at[1];
      if (under > 0 && under < 6 && Math.abs(at[0] - fire[0]) < 3) { return true; }
    }
    return false;
  }
  // Each go is timed as what it is of: all of them together had been told as rings and blows wherever a spell was seen.
  // And where there is a spell among them, each piece of it after those who are behind it, and before whoever is drawn
  // over it.
  private mingled(hall: Hall, crowd: { loose: readonly Thing[]; people: readonly Placed[] }, { things, pools }: With,
    { among, thins }: Partial<Pieces> = {}): void {
    for (const go of Mingled.goes(crowd, among ?? [], hall.view)) {
      this.card.clock.at(HallLedger.drawn(go.kind));
      if (go.kind === 'loose') { things.things(go.all, hall); } else if (go.kind === 'people') {
        things.figures(go.all, hall, pools.pools);
      } else { this.pieces.goes(go.all, hall.view, hall.deep, thins); }
    }
  }
}
