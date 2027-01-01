import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import { BlowMarks } from '../../effects/blow-marks';
import type { Effect } from '../../effects/effect-types';
import { Steel, type Cut, type Manner } from '../../effects/spells/steel';
import { FireParts, type Shown } from '../../effects/spells/fire-parts';
import { Stances } from '../figure/stances';
import { Wields, type Wielding } from '../figure/wielding';
import { HallDangers } from './hall-dangers';

// A stroke that is seen: what it is, which way it is struck, how far it lands, when it does, as its own seconds go, and
// how its steel is seen.
interface Seen { id: number; what: Wielding; aim: number; reach: number; lands: number; manner: Manner }
type Of<K extends Happening['kind']> = Extract<Happening, { kind: K }>;
// Whoever plays, as the page has them now.
interface Goer { at: Point; facing: number }
// Something that is over in a moment, where it was, and how long since, in seconds.
interface Moment { id: number; at: Point; way: Point; wide: number; since: number }

// What whoever plays does with what is in their hand (OR-14369), as the page carries it by the frame: they turn to
// whom they strike, draw back as the rules say that they do, and land as those say that it lands. The bright way that
// the blade has gone is told to a painter of effects.
export class HallWields {
  private does?: Wielding | undefined;
  // How they hold themselves between one stroke and the next, where that is as somebody who fights so.
  private holds?: Extract<Wielding, { does: 'holds' }> | undefined;
  // Which way they strike, by the compass.
  aim = 0;
  private cuts: Seen[] = [];
  private many = 0;
  private turned = false;
  // Where blades have met; where one has come down on the floor; and the dust that their heels have left.
  private clashes: Moment[] = [];
  private treads: Moment[] = [];
  private heels: Moment[] = [];
  private static readonly lasts = { clash: 0.3, tread: 0.48, heel: 0.42, steps: 0.075 } as const;
  clear(): void {
    [this.does, this.holds, this.cuts, this.turned] = [undefined, undefined, [], false];
    [this.clashes, this.treads, this.heels] = [[], [], []];
  }
  get now(): Wielding | undefined { return this.does ?? this.holds; }
  // How much further round than they face all of them is, who go round with a blade.
  get spun(): number { return Wields.spun(this.does); }
  // Whether they turn to it, who stand.
  get turns(): boolean { return this.does?.does === 'strokes' && this.does.since < this.does.up + 0.1; }
  on(ms: number, you: Goer): void {
    const { does, holds } = this, s = ms / 1000, { clash, tread, heel } = HallWields.lasts;
    if (does && (does.since += s) >= Wields.lasts(does)) { this.does = undefined; }
    if (holds) { holds.since += s; }
    for (const one of this.cuts) { if (one.what !== does) { one.what.since += s; } }
    this.cuts = this.cuts.filter(({ what, lands }) => what.since < lands + Steel.lasts);
    if (holds?.how === 'charges') { this.kicks(you); }
    this.clashes = HallWields.goes(this.clashes, s, clash);
    this.treads = HallWields.goes(this.treads, s, tread);
    this.heels = HallWields.goes(this.heels, s, heel);
  }
  private static goes(all: Moment[], s: number, lasts: number): Moment[] {
    for (const one of all) { one.since += s; }
    return all.filter(one => one.since < lasts);
  }
  // Dust from under the heels of one who runs as fast as they can, now from the one and now from the other.
  private kicks({ at: [x, y], facing }: Goer): void {
    if ((this.heels.at(-1)?.since ?? 1) < HallWields.lasts.steps) { return; }
    const id = ++this.many, way: Point = [-Math.cos(facing), -Math.sin(facing)], side = id % 2 ? 0.1 : -0.1;
    this.heels.push({ id, way, wide: 0.3, since: 0,
      at: [x + way[0] * 0.28 - way[1] * side, y + way[1] * 0.28 + way[0] * side] });
  }
  told(r: Happening): void {
    if (r.kind === 'winds') { this.winds(r); }
    if (r.kind === 'strokes') { this.lands(r); }
    if (r.kind === 'braces' || r.kind === 'charges') { this.stands(r); }
    if (r.kind === 'circles') { this.circles(r); }
    if (r.kind === 'parries') { this.parries(r); }
    if (r.kind === 'leaps') { this.leaps(r); }
    if (r.kind === 'treads') {
      this.treads.push({ id: ++this.many, at: r.at, way: [0, 0], wide: r.far * 0.55, since: 0 });
    }
    if (r.kind === 'seizes') { this.begins({ does: 'seizes', lasts: r.lasts, since: 0 }); }
    if (r.kind === 'heaves') {
      this.toward(r.way);
      this.begins({ does: 'heaves', since: 0 });
    }
  }
  private toward([x, y]: Point): void { this.aim = Math.atan2(y, x); }
  // Out of whatever they were at, and back to how they stand.
  private begins(what: Wielding): Wielding {
    const was = this.now && Wields.held(this.now), rests = this.holds && Wields.held({ ...this.holds, was: undefined });
    return this.does = { ...what, was, rests };
  }
  private cut(what: Wielding, lands: number, reach: number, manner: Manner): void {
    this.cuts.push({ id: ++this.many, what, aim: this.aim, reach, lands, manner });
  }
  private winds({ way, side, beat, up, arc }: Of<'winds'>): void {
    const charges = this.holds?.how === 'charges', { turned } = this;
    this.toward(way);
    this.turned = false;
    if (arc > 6) { this.rounds({ up, rounds: 1, again: 0, far: 1.6 }); return; }
    const what = this.begins({ does: 'strokes', side, beat, up, charges, turned, since: 0 });
    this.cut(what, up, 1.3, beat > 1 || charges ? 'great' : 'bare');
  }
  // What it was seen to begin is brought to where it is as the rules have it land.
  private lands({ way, reach, arc }: Of<'strokes'>): void {
    const last = this.cuts.at(-1);
    this.toward(way);
    if (!last) { return; }
    Object.assign(last, { aim: this.aim, reach });
    if (arc <= 6) { last.what.since = Math.max(last.what.since, last.lands); }
  }
  private stands({ kind, set }: Of<'braces' | 'charges'>): void {
    const was = this.now && Wields.held(this.now), how = kind === 'braces' ? 'planted' : 'charges';
    if (set) { this.holds = { does: 'holds', how, since: 0, was }; } else if (this.holds?.how === how) {
      this.holds = undefined;
    }
  }
  private circles({ up, rounds, again, far }: Of<'circles'>): void { this.rounds({ up, rounds, again, far }); }
  private rounds({ up, rounds, again, far }: Record<'up' | 'rounds' | 'again' | 'far', number>): void {
    const what = this.begins({ does: 'circles', up, rounds, again, since: 0 });
    for (let n = 0; n < rounds; n++) { this.cut(what, up + n * again, far, 'round'); }
  }
  private parries({ at, way }: Of<'parries'>): void {
    this.turned = true;
    this.clashes.push({ id: ++this.many, at: [at[0] + way[0] * 0.42, at[1] + way[1] * 0.42], way, wide: 1, since: 0 });
  }
  private leaps({ at, to, lasts }: Of<'leaps'>): void {
    this.toward([to[0] - at[0], to[1] - at[1]]);
    this.cut(this.begins({ does: 'leaps', lasts, since: 0 }), lasts, 1.5, 'great');
  }
  // Whether they have hold of somebody, or throw them, and so face the way that they will go.
  get throwing(): boolean { return this.does?.does === 'heaves' && this.does.since < 0.3; }
  private static readonly free = Stances.at('square free blade shield', 'stand', 0);
  // at, facing: of whoever plays.
  shown(at: Point, facing: number, still: boolean): Shown {
    if (still) { return FireParts.nothing; }
    const cuts = this.cuts.map(({ id, manner, lands, what, ...one }) => Steel.cut({ key: `cut/${id}`, manner,
      since: what.since - lands, blade: HallWields.blade.bind(undefined, { ...one, what, lands }, at, facing) }));
    const met = this.clashes.map(one => Steel.clash({ key: `clash/${one.id}`, at: one.at, up: 0.85, way: one.way,
      since: one.since }));
    return [...cuts, ...met].reduce(FireParts.both, FireParts.nothing);
  }
  // Dust that goes out along the floor from where they came down, and that their heels have left.
  marks(still: boolean): Effect[] {
    const heels = still ? [] : this.heels.flatMap(({ id, at, way, wide, since }) =>
      BlowMarks.puff({ key: `heel/${id}`, at, up: 0.05, way, wide, since, lies: 0.5 }) ?? []);
    return [...heels, ...this.treads.flatMap(({ id, at, wide, since }) =>
      HallDangers.dust(`treads/${id}`, at, { wide, since: since * 1000, still }))];
  }
  // Where the blade is so many seconds after it landed, or before: as far out as the stroke reaches, and not only as
  // long as the blade is.
  private static blade(this: void, { what, reach, lands }: Pick<Seen, 'what' | 'reach' | 'lands'>, [x, y]: Point,
    facing: number, after: number): Cut {
    const now = { ...what, since: after + lands, was: undefined }, turned = facing + Wields.spun(now);
    const c = Math.cos(turned), s = Math.sin(turned), more = reach - 0.29;
    const all = Wields.blade(HallWields.free, now);
    const [hilt, point] = all.map(([right, before, up]) => {
      const far = Math.hypot(right, before) / 100;
      const by = far > 0.2 ? 1 + more * Math.max(0, (far - 0.3) / 0.54) / far : 1;
      const [r, f] = [right / 100 * by, before / 100 * by];
      return { at: [x + c * f - s * r, y + s * f + c * r] as const, up: up / 100 };
    });
    return { hilt: hilt!, point: point! };
  }
}
