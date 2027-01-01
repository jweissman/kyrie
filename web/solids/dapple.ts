import { Breeze } from './breeze';
import { SolidChance } from './solid-chance';
import type { SolidPlace, V } from './solid-types';

// The sun's light as it comes down through a crown (DR-736): not the shadow of any leaf, but one picture of round
// spots, as a low sun throws them through small gaps, laid twice over itself, each moving a little otherwise as the
// boughs go; and the wide gaps between the boughs themselves. Told once for the card, and once for whoever walks
// there.
export class Dapple {
  static readonly wide = 256;
  private static readonly high = 9;
  private static kept: Uint8Array | undefined;
  // It joins at its sides.
  static spots(): Uint8Array {
    if (this.kept) { return this.kept; }
    const { wide } = this, chance = new SolidChance(31), sum = new Float32Array(wide * wide);
    for (let i = 0; i < 230; i++) {
      const [x, y, out] = [chance.next() * wide, chance.next() * wide, 4 + 8 * chance.next() ** 2];
      const reach = Math.ceil(out * 1.6), strong = 0.35 + 0.65 * chance.next();
      for (let b = -reach; b <= reach; b++) {
        for (let a = -reach; a <= reach; a++) {
          const at = (Math.floor(x + a) & wide - 1) + wide * (Math.floor(y + b) & wide - 1);
          sum[at] = sum[at]! + strong * Breeze.soft(out * 1.35, out * 0.6, Math.hypot(a, b));
        }
      }
    }
    return this.kept = Uint8Array.from(sum, n => Math.min(255, n * 200));
  }
  // crown: the middle of the ground that lies under it, how far it goes, and how much of the sun it takes.
  static readonly words = `uniform sampler2D spots; uniform vec4 crown;
float dappled(vec3 p) {
  if (crown.w <= 0.) { return 1.; }
  vec2 c = p.xy + lamp.xy / lamp.z * (${this.high.toFixed(1)} - p.z); float k = gust(c), t = when.x;
  vec2 s = windy * k * .5 + k * .16 * vec2(sin(t * 2.3 + c.y * .9), cos(t * 1.9 + c.x * .8));
  float boughs = .5 + .25 * (sin((c.x + s.x * .6) * .83 + 1.7 * sin(c.y * .47)) + sin((c.y + s.y * .6) * .71 + 1.3 * sin(c.x * .39 + 2.)));
  float one = texture(spots, (c + s) / 7.).r, two = texture(spots, (c + s * .45).yx / 4.6 + .37).r;
  float light = smoothstep(.74, .92, boughs) * .8 + smoothstep(.16, .6, boughs) * smoothstep(.2, .78, max(one, two * .85));
  return mix(1., min(1., light), crown.w * smoothstep(1., .75, length(p.xy - crown.xy) / crown.z));
}`;
  private static spot(x: number, y: number): number {
    const { wide } = this;
    return this.spots()[this.whole(x) + wide * this.whole(y)]! / 255;
  }
  private static whole(n: number): number { return Math.floor((n - Math.floor(n)) * this.wide); }
  static at({ lamp, crown }: Pick<SolidPlace, 'lamp' | 'crown'>, [x, y, z]: V, t: number): number {
    if (!crown) { return 1; }
    const far = (this.high - z) / lamp[2], c = [x + lamp[0] * far, y + lamp[1] * far] as const, k = Breeze.gust(c, t);
    const s = [Breeze.way[0] * k * 0.5 + k * 0.16 * Math.sin(t * 2.3 + c[1] * 0.9),
      Breeze.way[1] * k * 0.5 + k * 0.16 * Math.cos(t * 1.9 + c[0] * 0.8)] as const;
    const boughs = 0.5 + 0.25 * (Math.sin((c[0] + s[0] * 0.6) * 0.83 + 1.7 * Math.sin(c[1] * 0.47))
      + Math.sin((c[1] + s[1] * 0.6) * 0.71 + 1.3 * Math.sin(c[0] * 0.39 + 2)));
    const one = this.spot((c[0] + s[0]) / 7, (c[1] + s[1]) / 7);
    const two = this.spot((c[1] + s[1] * 0.45) / 4.6 + 0.37, (c[0] + s[0] * 0.45) / 4.6 + 0.37);
    const light = Breeze.soft(0.74, 0.92, boughs) * 0.8
      + Breeze.soft(0.16, 0.6, boughs) * Breeze.soft(0.2, 0.78, Math.max(one, two * 0.85));
    const within = crown[3] * Breeze.soft(1, 0.75, Math.hypot(x - crown[0], y - crown[1]) / crown[2]);
    return 1 + (Math.min(1, light) - 1) * within;
  }
}
