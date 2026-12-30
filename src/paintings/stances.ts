import measured from '../../data/paintings/figures.json';
import type { Standing } from '../ports/presentation-resources';

// How each figure of a company stands, as measured from its picture (scripts/sitters-figures.py --measure; DR-610), in
// parts of the picture's width: how far they reach from the middle of the face to either side at the breast (left,
// right) and at the head (over, a side each); how much of a side the painting's edge cuts through (cut); whether a
// shaft runs out of the top (shaft); and what they wear: its hue in degrees, how strong and how light, and how much
// of the dress is of it.
export interface Stance { reach: Sides; head: Sides; cut: Sides; shaft: boolean;
  worn: { hue: number; strong: number; light: number; share: number } }
type Sides = [left: number, right: number];
export class Stances {
  static readonly all: Readonly<Record<string, Stance>> = Object.fromEntries(
    Object.entries(measured.figures).map(([id, row]) => {
      const [l, r, hl, hr, cl, cr, shaft, hue, strong, light, share] = row.map((v, i) => i === 7 ? v : v / 1000) as
        [number, number, number, number, number, number, number, number, number, number, number];
      return [id, { reach: [l, r], head: [hl, hr], cut: [cl, cr], shaft: shaft > 0,
        worn: { hue, strong, light, share } }];
    }));
  // Somebody of a people nobody has sat for, or a likeness given no figure: a face held in the middle of its place.
  private static readonly plain: Stance = { reach: [.26, .26], head: [.2, .2], cut: [0, 0], shaft: false,
    worn: { hue: 0, strong: 0, light: 0, share: 0 } };
  static of(id: string | undefined): Stance { return (id && this.all[id]) || this.plain; }
  // Two who stand side by side stand as near as people do who are one company: of what the two reach toward each
  // other a third is overlapped, and never so much that whoever stands before hides the other's face (half of one,
  // clear) nor so little that they come apart, however wide a cloak is.
  static readonly near = { of: .68, face: .1, most: .42 } as const;
  // A company as one picture: how wide each one's place is, how far their face stands from the middle of it, and who
  // stands before whom. Between two, whoever is whole on that side stands before whoever the painting's edge cuts, so
  // that the cut is behind a shoulder and nobody is seen through; where neither is cut, or both are, the nearer to
  // the middle.
  static together(ids: readonly (string | undefined)[]): Standing[] {
    const all = ids.map(id => this.of(id)), apart: number[] = [], depth = [0];
    let top = 0;
    for (let i = 0; i + 1 < all.length; i++) {
      const [a, b] = [all[i]!, all[i + 1]!], left = this.before(a, b) ?? i + 1 >= all.length / 2;
      const clear = (left ? a.head[1] : b.head[0]) + this.near.face;
      apart.push(Math.min(this.near.most, Math.max(clear, (a.reach[1] + b.reach[0]) * this.near.of)));
      depth.push(depth[i]! + (left ? -1 : 1));
      top = Math.max(top, depth[i + 1]!);
    }
    return all.map((_, i) => {
      const before = apart[i - 1] ?? apart[0] ?? .5, after = apart[i] ?? before;
      return { wide: this.round((before + after) / 2), aside: this.round((before - after) / 4),
        depth: depth[i]! - top };
    });
  }
  // Whether the one at the left stands before the one at the right, by where the paintings' edges cut them.
  private static before(a: Stance, b: Stance): boolean | undefined {
    const [mine, theirs] = [a.cut[1], b.cut[0]];
    return Math.abs(mine - theirs) < .05 ? undefined : mine < theirs;
  }
  private static round(n: number): number { return Math.round(n * 1000) / 1000; }
}
