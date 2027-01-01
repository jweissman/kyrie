import type { Point } from 'kyr-cartographer';
import type { Happening, SpellId } from '../../../src/survival/hall-types';
import { BlastsSeen } from '../../effects/spells/blasts-seen';
import { FireParts, type Held, type Shown } from '../../effects/spells/fire-parts';
import { GroundsSeen } from '../../effects/spells/grounds-seen';
import type { Went } from '../../effects/spells/many-parts';
import { RaysSeen } from '../../effects/spells/rays-seen';
import type { Ring } from '../arena-painter';
import type { HallRats } from './hall-rats';
import { HallTaken } from './hall-taken';

type Casts = Extract<Happening, { kind: 'casts' }>;
type Gone = Casts & { since: number; gone?: number; burnt?: Point; from: Point };
// How a spell is drawn; for how many seconds it is seen past its own time; the moment of it that is shown whole to
// whoever asks for less motion.
interface Way { draws(this: void, one: Went): Shown; after: number; rests: number }

// The spells that go off by the way of their families (HallRays and the rest), as the page carries them from when the
// rules tell of them to when nothing of them is left.
export class HallCasts {
  private static readonly ways: Readonly<Partial<Record<SpellId, Way>>> = {
    scorching_ray: { draws: RaysSeen.scorching.bind(RaysSeen), after: 0.4, rests: 0.12 },
    ray_of_frost: { draws: RaysSeen.frost.bind(RaysSeen), after: 0.5, rests: 0.1 },
    lightning_bolt: { draws: RaysSeen.lightning.bind(RaysSeen), after: 0.3, rests: 0.05 },
    acid_arrow: { draws: RaysSeen.acid.bind(RaysSeen), after: 2.5, rests: 0.1 },
    cone_of_cold: { draws: BlastsSeen.cold.bind(BlastsSeen), after: 4.4, rests: 0.5 },
    gust_of_wind: { draws: BlastsSeen.wind.bind(BlastsSeen), after: 1, rests: 0.35 },
    shatter: { draws: BlastsSeen.shatter.bind(BlastsSeen), after: 2.4, rests: 0.3 },
    ice_storm: { draws: GroundsSeen.ice.bind(GroundsSeen), after: 1.7, rests: 1 },
    grease: { draws: GroundsSeen.grease.bind(GroundsSeen), after: 4.2, rests: 1 },
  };
  all: Gone[] = [];
  clear(): void { this.all = []; }
  // you: where whoever plays is, out of whose hand most of them go.
  told(r: Happening): void {
    if (r.kind === 'casts') { this.all.push({ ...r, since: 0, from: [...r.at] }); }
    const one = r.kind === 'ceases' && this.all.find(o => o.id === r.id && o.ability === r.ability);
    if (one) { Object.assign(one, { gone: 0, ...r.burnt && { burnt: r.burnt } }); }
  }
  on(ms: number): void {
    for (const one of this.all) {
      one.since += ms / 1000;
      if (one.gone !== undefined) { one.gone += ms / 1000; }
    }
    this.all = this.all.filter(({ ability, since, gone, lasts }) => {
      const { after } = HallCasts.ways[ability]!, lies = ability === 'ice_storm' || ability === 'grease';
      return lies ? (gone ?? 0) < after : since < lasts + after;
    });
  }
  // The line of one in the air: out of a hand that is held out, or off the body of whoever it goes on from, to the
  // middle of whoever it is for, who may have gone on since.
  private line({ line, to, ability, from, since, lasts }: Gone, you: Point, rats: HallRats): Held[] {
    const all = (line ?? []).map(([x, y]): Point => [x, y]), body = to ? HallTaken.meets(to).up * 0.75 : 0.6;
    const now = to && ability === 'acid_arrow' && since < lasts ? rats.stands(to) : undefined;
    if (now) { all[all.length - 1] = now; }
    const [a, b] = [all[0]!, all[1]!], far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const hand = Math.hypot(from[0] - you[0], from[1] - you[1]) < 1.5 ? 0.5 : 0.12;
    return all.map((at, i): Held => i ? { at, up: to ? body : 0.7 }
      : { at: [at[0] + (b[0] - a[0]) / far * hand, at[1] + (b[1] - a[1]) / far * hand], up: hand > 0.3 ? 0.95 : 0.5 });
  }
  shown(you: Point, rats: HallRats, still: boolean): Shown {
    let out = FireParts.nothing;
    for (const one of this.all) {
      const { ability, id, at, far, lasts, since, way, line, gone, burnt } = one,
        { draws, rests, after } = HallCasts.ways[ability]!;
      const went: Went = { key: `${ability}/${id}`, at: [at[0], at[1]], far, lasts, since: still ? rests : since,
        ...way && { way: [way[0], way[1]] }, ...line && { line: this.line(one, you, rats) },
        ...gone !== undefined && !still && { gone }, ...burnt && { burnt } };
      const { soft } = FireParts,
        left = gone === undefined ? 1 - soft((since - lasts - after * 0.3) / (after * 0.6)) : 1 - soft(gone / 0.8);
      out = FireParts.both(out, still ? FireParts.faint(draws(went), soft(since / 0.15) * left) : draws(went));
    }
    return out;
  }
  // For a painter without a card: a ring where each comes upon a place, and along the way of each that goes straight.
  rings(): Ring[] { return this.all.flatMap(HallCasts.marks); }
  private static marks(this: void, { at, far, since, lasts, line, way, gone }: Gone): Ring[] {
    const on = gone === undefined ? 1 - Math.max(0, since - lasts) / 0.4 : 1 - gone / 0.6,
      through = 0.8 * Math.max(0, on);
    const u = Math.min(1, since / lasts), { ring } = HallCasts;
    if (through <= 0) { return []; }
    if (line) {
      const [[x, y], [a, b]] = [line[0]!, line.at(-1)!];
      return Array.from({ length: 9 }, (_, i) => ring([x + (a - x) * i / 8, y + (b - y) * i / 8], [0.1, through]));
    }
    return way ? [0.5, 0.8, 1].map(part => ring([at[0] + way[0] * far * u * part, at[1] + way[1] * far * u * part],
      [0.4 * far * u * part, through])) : [ring(at, [far, through])];
  }
  private static ring(this: void, [x, y]: readonly [number, number], [wide, through]: Point): Ring {
    return { at: [x, y], wide, through, part: 1, thick: 2.4 };
  }
}
