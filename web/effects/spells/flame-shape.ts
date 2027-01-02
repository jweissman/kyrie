import type { Box, Point } from '../effect-types';

// Half of how wide the foot of a fire is, and how high it goes; how far up it stands, and how much higher the middle of
// its foot is than its ends; how many sparks it has; and how far its top is carried, east and south.
interface Sized { wide: number; high: number; up?: number; foot?: number;
  sparks?: number; lean?: Point }

// What is so of the one fire (Flame) by its size alone.
export class FlameShape {
  // How wide a tongue of it is, to how high it goes: so a long one has more of them, and not wider ones.
  private static readonly tongue = 0.38;
  // By how high it goes: how far what is seen of it is past its foot, aside and under it; how high a tongue goes, and
  // how high anything does, of one without sparks and of one with them. Of how far its top is carried, how much that
  // is at the most, and how high up it is so: higher up it is carried no further, and so its box holds it.
  static readonly is = { aside: 0.5, under: 0.14, tongues: 1.45, top: 1.5, sparks: 2, leans: 1.1, by: 1.5 } as const;
  // How many of them it is wide.
  static tongues({ wide, high }: Sized): number { return Math.max(1, Math.round(2 * wide / (this.tongue * high))); }
  // How far about the middle of its foot anything of it is seen, up being more: sparks go higher than any tongue.
  static within({ wide, high, up = 0, foot = 0, sparks = 1, lean = [0, 0] }: Sized): Box {
    const { is } = this, aside = wide + is.aside * high, [x, y] = [lean[0] * is.leans, lean[1] * is.leans];
    return [Math.min(0, x) - aside, up - is.under * high + Math.min(0, foot) - Math.max(0, y), Math.max(0, x) + aside,
      up + (sparks ? is.sparks : is.top) * high + Math.max(0, foot) + Math.max(0, -y)];
  }
  // How far of that its parts are carried which are so high up, by how high it goes: as it is told to the card.
  static carried(up: number): number {
    const u = Math.max(0, Math.min(1, up / this.is.by));
    return this.is.leans * u * u * (3 - 2 * u);
  }
  private static told(n: number): string { return n.toFixed(4); }
  // The same, and how much is left of it so near to the border of its box: nothing at the border itself. lean: as it
  // is told of it, with how much higher the middle of its foot is, and how many sparks it has.
  static get program(): string {
    const { is, told } = this;
    return `float carried(float up) { return ${told(is.leans)} * smoothstep(0.0, ${told(is.by)}, up); }
float within(vec2 at, float W, float H, vec4 lean) {
  vec2 by = lean.xy * ${told(is.leans)}; float aside = W + ${told(is.aside)} * H, top = lean.w > 0.5 ? ${told(is.sparks)} : ${told(is.top)};
  vec2 low = at - vec2(min(0.0, by.x) - aside, -${told(is.under)} * H + min(0.0, lean.z) - max(0.0, by.y));
  vec2 high = vec2(max(0.0, by.x) + aside, top * H + max(0.0, lean.z) + max(0.0, -by.y)) - at;
  return smoothstep(0.0, 0.09 * H, min(min(low.x, low.y), min(high.x, high.y)));
}`;
  }
}
