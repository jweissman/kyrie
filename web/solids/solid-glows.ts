import { EffectPlan } from '../effects/effect-plan';
import type { Effect, Point } from '../effects/effect-types';
import { substances } from '../effects/substances';

// What the spells of a fight, and whatever burns in it, throw on solids: the eight that are the strongest where it is
// looked at, each by where it is, how far it goes and its colour, as the card is told of them.
export class SolidGlows {
  static readonly many = 8;
  // How far over the floor a light is that says nothing of that, in squares.
  private static readonly high = 0.6;
  // How many times as strong it is by day, where it has the sun to be seen against.
  private static readonly day = 2.6;
  static readonly none: readonly number[] = Array<number>(8 * SolidGlows.many).fill(0);
  // For whoever colours by them: what they come to at a place that looks some way.
  static readonly words = `uniform vec4 glow[${2 * SolidGlows.many}];
vec3 glowing(vec3 p, vec3 n) {
  vec3 all = vec3(0.);
  for (int i = 0; i < ${SolidGlows.many}; i++) {
    vec4 g = glow[2 * i]; if (g.w <= 0.) { break; }
    vec3 d = g.xyz - p; float far = length(d), left = max(0., 1. - far / g.w);
    all += glow[2 * i + 1].rgb * left * left * (.3 + .7 * max(0., dot(n, d / max(far, .01))));
  }
  return all;
}
`;
  // from: where the place's own first square is; about: what is looked at; up: how high the floor is, or
  // high, of ground that is not all of one height.
  static of(effects: readonly Effect[], { from: [left, top], about: [x, y], up, high, day }: {
    day?: boolean | undefined; high?: ((at: Point) => number) | undefined; from: readonly [number, number];
    about: readonly [number, number]; up: number }): readonly number[] {
    const all: { e: Effect; reach: number; strong: number; colour: readonly number[]; worth: number }[] = [];
    for (const e of effects) {
      const light = substances[e.substance]?.light, reach = light ? EffectPlan.reaches(e) : 0;
      const strong = (e.bright ?? light?.bright ?? 0) * (e.strong ?? 1);
      if (!light || reach <= 0 || strong <= 0) { continue; }
      const far = Math.hypot(e.at[0] - left - x, e.at[1] - top - y), worth = strong * reach / (4 + far);
      let at = 0;
      while (at < all.length && !(worth > all[at]!.worth)) { at++; }
      if (at >= this.many) { continue; }
      all.splice(at, 0, { e, reach, strong, colour: light.colour, worth });
      if (all.length > this.many) { all.pop(); }
    }
    if (!all.length) { return this.none; }
    const told = all.flatMap(({ e, reach, strong, colour }) => [e.at[0] - left, e.at[1] - top,
      (high?.(e.at) ?? up) + (e.high ?? 0) + this.high, reach,
      ...colour.map(c => (c / 255) ** 2 * strong * (day ? this.day : 1)), 0]);
    return [...told, ...this.none.slice(told.length)];
  }
}
