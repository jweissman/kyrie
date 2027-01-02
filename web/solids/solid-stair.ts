import type { Steps, V } from './solid-types';
import type { Solids } from './solids';

// One way to lay a stair of solids (OR-14415): each step a slab that is trodden on and comes out a little over the face
// beneath it, which is darker; and on either side a low wall that goes up with them, ending in a post.
export class SolidStair {
  constructor(private readonly of: Solids, private readonly stair: Steps) { of.stairs.push(stair); }
  // So far up it, across it from -1 to 1, and so high over its slope.
  on(part: number, across: number, over: number): V {
    const { at: [x, y, w, h], from, rise, up } = this.stair, z = from + rise * part + over;
    const aside = (1 + across) / 2, along = up === 0 || up === 1 ? part : 1 - part;
    return up % 2 ? [x + w * aside, y + h * along, z] : [x + w * along, y + h * aside, z];
  }
  private get size(): { run: number; half: number; level: boolean } {
    const { at: [, , w, h], up, many } = this.stair, level = up % 2 === 0;
    return { run: (level ? w : h) / many, half: (level ? h : w) / 2, level };
  }
  private long(a: number, b: number, z: number): V { return this.size.level ? [a, b, z] : [b, a, z]; }
  // So little under the floor that it goes up to, where its last slab comes to that.
  private static readonly under = 0.025;
  steps(): this {
    const { of, of: { chance: r }, stair: { rise, many, look }, size: { run, half } } = this;
    const each = rise / many, slab = Math.min(0.08, each * 0.4), shade = look.shade ?? 1;
    for (let i = 0; i < many; i++) {
      const wide = half - 0.02 - r.of(0, 0.02);
      // Its front edge is a little before the face under it.
      of.piece({ round: 0.025, rough: 0.01, fine: 1.4, ...look,
        at: this.on((i + 0.46) / many, 0, each * 0.54 - slab / 2 - SolidStair.under),
        half: this.long(run / 2 + 0.05, wide, slab / 2), shade: shade * r.of(1, 1.16), whole: true });
      of.piece({ ...look, at: this.on((i + 0.56) / many, 0, each * 0.99 - slab - SolidStair.under - each),
        half: this.long(run / 2 + 0.02, wide, each * 0.56), round: 0, shade: shade * 0.52, whole: true });
    }
    return this;
  }
  // So far over the steps, and so thick.
  walls({ over = 0.45, thick = 0.18, look = this.stair.look, post = true }: { over?: number; thick?: number;
    look?: Steps['look']; post?: boolean } = {}): this {
    const { of, size: { half } } = this, aside = 1 - thick / half, shade = look.shade ?? 1;
    for (const side of [-aside, aside]) {
      const ends = [this.on(0, side, over - 0.35), this.on(1, side, over - 0.35)] as const;
      of.beam(...ends, [thick * 2, 0.7], { round: 0.02, ...look });
      of.beam(this.on(0, side, over + 0.03), this.on(1, side, over + 0.03), [thick * 2 + 0.1, 0.09],
        { round: 0.02, ...look, shade: shade * 1.14 });
      if (!post) { continue; }
      const [x, y, z] = this.on(0, side, 0), high = over + 0.34;
      of.piece({ round: 0.03, ...look, at: [x, y, z + high / 2], half: [thick + 0.09, thick + 0.09, high / 2] });
      of.piece({ round: 0.03, ...look, at: [x, y, z + high + 0.05], half: [thick + 0.14, thick + 0.14, 0.055],
        shade: shade * 1.14 });
    }
    return this;
  }
}
