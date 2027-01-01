import type { MomentName, Parts } from '../../../src/looks/parts';
import type { Effect, Point } from '../effect-types';
import { type Drawn, DrawnPlaces } from './spell-drawn';
import { meaningLooks, momentLooks, momentTimes, shapeLooks, strengths, strikes, substanceLooks } from './values';

// A spell as it is being cast: a name of its own; its four parts; whose hand it is from, and how high that is; where it
// is sent, or whom it finds; and how long since, in seconds. finds: everybody it falls on, where that is not one at the
// place it is sent to.
export interface Cast { key: string; parts: Parts; from: Point; up: number; to: Point; since: number;
  finds?: readonly Point[] }
// What is drawn of it, and what it lights.
export interface Seen { drawn: Drawn[]; lights: Effect[] }
type Much = Pick<Drawn, 'of' | 'strong' | 'heart' | 'come'> & { worn: number };
interface Now { name: MomentName; part: number }

// Everything that is seen of a spell, from its four parts and the time alone (DR-714).
export class SpellCast {
  // How long each of its moments is.
  static times({ parts: { shape, of, measure: { lasts } }, from, to }: Pick<Cast, 'parts' | 'from' | 'to'>):
  Readonly<Record<MomentName, number>> {
    const { comes, goes, once } = shapeLooks[shape], far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    return { ...momentTimes, gone: goes ? Math.max(0.1, far * comes) : comes,
      left: once ? 0.45 : Math.max(lasts, substanceLooks[of].stays) };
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
      : [...SpellCast.shape(cast, { ...all, come }, size), ...name === 'gone' ? [] : SpellCast.means(cast, name, part)];
    const { light: colour, bright } = substanceLooks[of];
    const lit = colour ? SpellCast.lit(cast, name, come) : [];
    return { drawn, lights: lit.map(([at, reach], i) => ({ key: `${cast.key}/lit/${shape}/${i}`, at,
      substance: `light of ${of}`, shape: 'none', size: 1, reach: reach * size, bright: bright * light * more })) };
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
    if (shape === 'wall') { return SpellCast.wall(one, [from, to], far); }
    if (shape === 'touch') {
      const reached = { ...one, key: `${key}/hand`, kind: shapeLooks.ray.kind, at: from, up, long: off, wide: 0.06 * size };
      return [...all.worn < 0.13 ? [{ ...reached, strong: all.strong * (1 - all.worn * 7.7) }] : [],
        { ...one, at: to, up: 0.55, long: 0.36 }];
    }
    if (shape === 'calling') { return SpellCast.calls({ ...one, at: to, long: far }, cast.since); }
    // A ring of it about them, and a fainter one over that, so that it stands.
    if (shape === 'aura') {
      return [{ ...one, at: from, long: far }, { ...one, key: `${key}/over`, at: from, long: far, wide: one.wide * 0.6,
        up: 0.34, strong: all.strong * 0.5 }];
    }
    return [{ ...one, at: to, long: far }];
  }
  // A circle on the floor, and what goes up from it: a light, and a ring of it after a ring.
  private static calls(one: Drawn, since: number): Drawn[] {
    const { key, long, come, strong, high = 0 } = one, up = [0, 1, 2].map(i => (since * 0.4 + i / 3) % 1);
    return [one, { ...one, key: `${key}/up`, kind: 13, long: long * 0.72, lies: false, fades: true,
      strong: strong * 0.6 * come, high: high * come }, ...up.map((u, i): Drawn => ({ ...one, key: `${key}/ring/${i}`, kind: shapeLooks.aura.kind, come: 1,
      long: long * (0.84 - 0.2 * u), wide: 0.07, up: u * high * 0.75,
      strong: strong * come * 0.85 * Math.sin(u * Math.PI) }))];
  }
  // Across the way to it, a block or a sheet. A sheet that goes away from whoever looks is so many uprights.
  private static wall(one: Omit<Drawn, 'at' | 'long'>, [from, to]: readonly [Point, Point], far: number): Drawn[] {
    const across = Math.atan2(from[1] - to[1], to[0] - from[0]) + Math.PI / 2;
    const { block } = DrawnPlaces, { high = 0 } = one;
    const way = Math.sin(across) > 0 ? across - Math.PI : across, [c, s] = [Math.cos(way), Math.sin(way)];
    const at: Point = [to[0] - c * far / 2, to[1] + s * far / 2], it = { ...one, at, way, long: far };
    if (one.of !== 'danger' && substanceLooks[one.of].solid) {
      const whole = { ...it, long: far + block, high: high + block }, { heart = 0 } = one;
      return [{ ...whole, face: 'front', heart: heart - 0.07 },
        { ...whole, face: 'top', heart: heart + 0.26 }, ...one.come < 1 ? []
        : [{ ...whole, face: 'end' as const, heart: heart - 0.22 }]];
    }
    // A sheet of it has no top to be seen, and so goes up the higher.
    const many = Math.ceil(far / 0.6), high_ = high * 1.45, wide = Math.max(0.3, Math.abs(c) * far / many / 2);
    return Math.abs(c) > 0.4 ? [{ ...it, high: high_ }] : Array.from({ length: many }, (_, i): Drawn =>
      ({ ...it, high: high_, face: 'post', off: (i + 0.5) * far / many - wide, wide }));
  }
  // What a foe is about to do, so far on its way: the same shape upon the floor, in danger's red, which fills until it
  // falls. What flies, or goes from a hand, is the line that it will take.
  static warns(cast: Cast, part: number): Drawn[] {
    const { parts: { shape } } = cast, all: Much = { of: 'danger', worn: 0, strong: 1, heart: 0, come: part };
    const [one] = SpellCast.shape(cast, all, 1), line = shape === 'bolt' || shape === 'ray', { from, to } = cast;
    return [{ ...one!, figure: 'warning', lies: true, up: 0, ...line && { kind: shapeLooks.line.kind, at: from, wide: 0.16,
      long: Math.hypot(to[0] - from[0], to[1] - from[1]) } }];
  }
  // What it means, at the feet of everybody it falls on.
  static means(cast: Cast, name: MomentName, part: number): Drawn[] {
    const { finds = [cast.to] } = cast;
    return finds.flatMap((to, i) => SpellCast.meant({ ...cast, key: `${cast.key}/${i}`, to }, name, part));
  }
  private static meant(cast: Cast, name: MomentName, part: number): Drawn[] {
    const { key, parts: { means, of }, to } = cast, { left } = SpellCast.times(cast);
    const { kind, far: [a, b], lasts: stays } = meaningLooks[means], began = name === 'struck', u = 1 - (1 - part) ** 2;
    if (kind < 0) { return []; }
    const all = { key: `${key}/means`, of, figure: 'stroke', at: to, wide: 0.035, heart: of === 'shadow' ? -0.9 : 0, lies: true };
    if (!stays) {
      // How a blow of it goes outlasts the moment that it lands.
      const gone = (began ? part * momentTimes.struck : momentTimes.struck + part * left)
        / SpellCast.blow;
      return gone >= 1 || name === 'over' ? [] : [{ ...all, kind, long: b, high: strikes.indexOf(substanceLooks[of].strikes),
        up: 0.5, come: gone, strong: Math.min(1, 2.4 * (1 - gone)) }];
    }
    return [{ ...all, kind, high: 0.9, come: 1, strong: began ? u : name === 'over' ? 1 - part : 1,
      long: a + (b - a) * (began ? u : 1) }];
  }
  private static readonly blow = 0.62;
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
