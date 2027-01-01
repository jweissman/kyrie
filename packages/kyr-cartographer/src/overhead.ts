import { Outline } from './outline';
import type { Box, FloorPlan, Point } from './plan-types';
import type { Picture } from './relief/plan-relief';
import { Spanned } from './relief/spanned';
import { Leaves } from './tree/leaves';
import { Limbs } from './tree/limbs';
import { TreeGrown, type GreatTree } from './tree/tree-grown';

// One layer of what is over a floor, the lowest first.
export type OverLayer = 'boughs' | 'leaves' | 'arches';
// What is over a floor and hides it, as the crown of a great tree does: of, the name of it among all that can be
// pointed at (Pointed); beneath, where whoever stands is under it, in squares of the floor; crown, the outline of it as
// it is seen in the picture.
export interface Over { of: string; beneath: readonly Point[]; crown: readonly Point[]; layers: readonly OverLayer[] }

// All that is over a floor, which is no part of the floor's own picture: whoever shows the two lays the one over the
// other, and lets it go faint for somebody who is beneath. A great tree is grown for this and for nothing else of a
// plan, which takes a second or more; its trunk and roots, and what they stop, are known without.
export class Overhead {
  static readonly layers: readonly OverLayer[] = ['boughs', 'leaves'];
  static name({ at: [x, y] }: GreatTree): string { return `greattree@${x},${y}`; }
  static of(plan: FloorPlan): Over[] {
    return (plan.shapes?.trees ?? []).map(tree => ({ of: this.name(tree), layers: this.layers,
      beneath: this.outline(tree, 0, 0.45), crown: this.outline(tree, Limbs.lift, 0.8) }));
  }
  // The line about every twig of it, so far about each; lift: how far up the page each is for its height.
  private static outline(tree: GreatTree, lift: number, about: number): Point[] {
    const { tree: { at: [ox, oy], crown: [w, h] }, at, thick } = TreeGrown.of(tree), fine = 4;
    const far = Math.ceil(Math.max(w, h));
    const wide = 2 * far * fine, on = new Uint8Array(wide * wide), r = Math.ceil(about * fine);
    for (const [i, [x, y, z]] of at.entries()) {
      if (thick[i]! > 0.3) { continue; }
      const [a, b] = [Math.round((x + far) * fine), Math.round((y - z * lift + far) * fine)];
      for (let j = -r; j <= r; j++) { on.fill(1, (b + j) * wide + a - r, (b + j) * wide + a + r + 1); }
    }
    return Outline.of(on, wide, 1.5).map(([x, y]): Point =>
      [Math.round((x / fine - far + ox) * 100) / 100, Math.round((y / fine - far + oy) * 100) / 100]);
  }
  // One layer of all that is over a plan, so many points to a square, in a box of it told in whole squares; clear where
  // there is nothing.
  static picture(plan: FloorPlan, layer: OverLayer, unit: number, box: Box): Picture {
    const [left, top, across, down] = box, wide = across * unit, tall = down * unit;
    const rgba = new Uint8ClampedArray(wide * tall * 4);
    if (layer === 'arches') { Spanned.over(rgba, plan, { wide, tall, unit, left, top }); return { wide, tall, rgba, box }; }
    for (const tree of plan.shapes?.trees ?? []) {
      const [x, y] = tree.at, [w, h] = tree.crown;
      if (x + w < left || y + h < top || x - w > left + across || y - h > top + down) { continue; }
      const grown = TreeGrown.of(tree), laid = { wide, tall, unit, left, top };
      const { rgba: paint } = layer === 'boughs' ? new Limbs(grown, laid) : Leaves.on(grown, laid);
      for (let p = 0; p < rgba.length; p += 4) {
        const much = paint[p + 3]!, had = rgba[p + 3]! / 255 * (1 - much), all = had + much;
        if (!all) { continue; }
        for (let k = 0; k < 3; k++) { rgba[p + k] = (rgba[p + k]! * had + paint[p + k]! * much) / all; }
        rgba[p + 3] = all * 255;
      }
    }
    return { wide, tall, rgba, box };
  }
}
