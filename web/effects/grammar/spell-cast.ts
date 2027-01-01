import type { MomentName, Parts } from '../../../src/looks/parts';
import type { Effect, Point } from '../effect-types';
import type { Drawn } from './spell-drawn';
import { meaningLooks, momentLooks, momentTimes, shapeLooks, strengths, substanceLooks } from './values';

// A spell as it is being cast: a name of its own; its four parts; whose hand it is from, and how high that is; where it
// is sent, or whom it finds; and how long since, in seconds.
export interface Cast { key: string; parts: Parts; from: Point; up: number; to: Point; since: number }
// What is drawn of it, and what it lights.
export interface Seen { drawn: Drawn[]; lights: Effect[] }
type Much = Pick<Drawn, 'of' | 'worn' | 'strong' | 'heart' | 'come'>;
interface Now { name: MomentName; part: number }

// Everything that is seen of a spell, from its four parts and the time alone (DR-714).
export class SpellCast {
  // How long each of its moments is.
  static times({ parts: { shape, of, measure: { lasts } }, from, to }: Pick<Cast, 'parts' | 'from' | 'to'>):
  Readonly<Record<MomentName, number>> {
    const { comes, goes } = shapeLooks[shape], far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    return { ...momentTimes, gone: goes ? Math.max(0.1, far * comes) : comes,
      left: Math.max(lasts, substanceLooks[of].stays) };
  }
  static now(cast: Cast): Now | undefined {
    const times = SpellCast.times(cast);
    let left = cast.since;
    for (const name of ['gathered', 'gone', 'struck', 'left', 'over'] as const) {
      if (left < 0) { return undefined; }
      if (left < times[name]) { return { name, part: left / times[name] }; }
      left -= times[name];
    }
    return undefined;
  }
  static of(cast: Cast): Seen {
    const now = SpellCast.now(cast);
    return now ? SpellCast.at(cast, now) : { drawn: [], lights: [] };
  }
  // What is seen of it in one moment, so far through it.
  static at(cast: Cast, { name, part }: Now): Seen {
    const look = momentLooks[name], { parts: { shape, of, measure: { strength } } } = cast;
    const [come, worn, strong, light] = [look.front, look.worn, look.strong, look.light]
      .map(range => SpellCast.between(range, part * part * (3 - 2 * part))) as [number, number, number, number];
    const [size, more, heart] = [strengths.size, strengths.light, strengths.heart]
      .map(range => SpellCast.between(range, strength)) as [number, number, number];
    const all = { of, worn, strong, heart };
    const drawn = name === 'gathered' ? [SpellCast.gathers(cast, { ...all, come: part }, size)]
      : SpellCast.shape(cast, { ...all, come }, size);
    if (name !== 'gathered' && name !== 'gone') { drawn.push(...SpellCast.means(cast, name, part)); }
    const { light: colour, bright } = substanceLooks[of];
    const lit = colour ? SpellCast.lit(cast, name, come) : [];
    return { drawn, lights: lit.map(([at, reach], i) => ({ key: `${cast.key}/lit/${shape}/${i}`, at, substance: of,
      shape: 'none', size: 1, reach: reach * size, bright: bright * light * more })) };
  }
  private static between([a, b]: Point, part: number): number { return a + (b - a) * part; }
  // In the hand: a little of it drawn in from about the hand, and grown.
  private static gathers({ key, from, up }: Cast, all: Much, size: number): Drawn {
    return { ...all, key: `${key}/hand`, kind: shapeLooks.burst.kind, at: from, up, wide: 0, come: 1,
      long: 0.3 * size * (0.4 + 0.6 * all.come) };
  }
  private static shape(cast: Cast, all: Much, size: number): Drawn[] {
    const { key, parts: { shape, measure: { wide: far } }, from, to, up } = cast;
    const { kind, wide, high, lies, goes } = shapeLooks[shape];
    const way = Math.atan2(from[1] - to[1], to[0] - from[0]), off = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const one = { ...all, key, kind, wide: wide * size, high: high * size, lies, way };
    if (goes) {
      const at: Point = [from[0] + (to[0] - from[0]) * all.come, from[1] + (to[1] - from[1]) * all.come];
      return [{ ...one, at, up, long: Math.min(1.5 * size, off * all.come + 0.1) }];
    }
    if (shape === 'ray') { return [{ ...one, at: from, up, long: off }]; }
    if (shape === 'line' || shape === 'cone') { return [{ ...one, at: from, long: far }]; }
    if (shape === 'wall') { return [{ ...one, at: [to[0] - far / 2, to[1]], way: 0, long: far }]; }
    if (shape === 'touch') {
      const reached = { ...one, key: `${key}/hand`, kind: shapeLooks.ray.kind, at: from, up, long: off, wide: 0.06 * size };
      return [...all.worn < 0.13 ? [{ ...reached, strong: all.strong * (1 - all.worn * 7.7) }] : [],
        { ...one, at: to, up: 0.55, long: 0.36 }];
    }
    if (shape === 'calling') {
      return [{ ...one, at: to, long: far }, { ...one, key: `${key}/up`, kind: 13, at: to, long: far * 0.72, lies: false,
        fades: true, strong: all.strong * 0.5 * all.come, high: high * all.come }];
    }
    return [{ ...one, at: shape === 'aura' ? from : to, long: far }];
  }
  // What a foe is about to do, so far on its way: the same shape upon the floor, in danger's red, which fills until it
  // falls. What flies, or goes from a hand, is the line that it will take.
  static warns(cast: Cast, part: number): Drawn[] {
    const { parts: { shape } } = cast, all: Much = { of: 'danger', worn: 0, strong: 1, heart: 0, come: part };
    const [one] = SpellCast.shape(cast, all, 1), line = shape === 'bolt' || shape === 'ray', { from, to } = cast;
    return [{ ...one!, figure: 'warning', lies: true, up: 0, ...line && { kind: shapeLooks.line.kind, at: from, wide: 0.16,
      long: Math.hypot(to[0] - from[0], to[1] - from[1]) } }];
  }
  // What it means, at the feet of whoever it falls on.
  static means({ key, parts: { means, of }, to }: Cast, name: MomentName, part: number): Drawn[] {
    const { kind, far: [a, b], lasts } = meaningLooks[means], u = 1 - (1 - part) ** 2;
    if (kind < 0 || !lasts && name !== 'struck') { return []; }
    const strong = lasts ? name === 'struck' ? u : name === 'over' ? 1 - part : 1 : 1 - part * part;
    return [{ key: `${key}/means`, kind, of, figure: 'stroke', at: to, wide: 0.035, high: 0.9,
      long: a + (b - a) * (name === 'struck' ? u : 1), come: 1, strong, heart: of === 'shadow' ? -0.9 : 0, lies: true }];
  }
  // Where it lights the floor, and how far.
  private static lit({ parts: { shape, measure: { wide } }, from, to }: Cast, name: MomentName, come: number):
  (readonly [Point, number])[] {
    if (name === 'gathered') { return [[from, 1.6]]; }
    const on = shape === 'bolt' ? [come] : ['ray', 'line', 'cone'].includes(shape) ? [0.25, 0.65, 1] : [];
    if (!on.length) { return [[shape === 'aura' ? from : to, Math.max(1.8, wide * 1.7)]]; }
    return on.filter(n => n <= come + 0.1).map(n =>
      [[from[0] + (to[0] - from[0]) * n, from[1] + (to[1] - from[1]) * n], 2.5]);
  }
}
