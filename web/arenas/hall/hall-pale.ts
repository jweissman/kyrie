import type { Point } from 'kyr-cartographer';
import { HallBurnt } from './hall-burnt';
import { HallChilled } from './hall-chilled';
import { HallFalls } from './hall-falls';
import { HallRats, type Rat } from './hall-rats';

// How a foe is seen in the dark before it bites (OR-14332): by its body, which is lighter than the dusk, a warm grey
// with all the shading of its form, and by no light of its own.
export class HallPale {
  // How much lighter than the dusk one is drawn, the staff's light being on it: most who are near, and everybody a
  // little; a rat more than the rest, being small and grey; and more and more as it gathers itself to bite, so that it
  // is seen before it does (OR-14332).
  private static readonly lit = { near: [0.38, 3], far: [0.18, 11], rest: 0.85, gathers: 0.34 } as const;
  static of(rat: Rat, [x, y]: Point): number {
    if (rat.dead !== undefined) { return 0; }
    // Whole, wherever it is: one knows at once who has come.
    if (rat.kind === 'captain' || rat.kind === 'boar') { return 1; }
    const { near: [most, from], far: [least, to], rest, gathers } = HallPale.lit, [ax, ay] = HallRats.seen(rat);
    const off = Math.max(0, Math.min(1, (Math.hypot(ax - x, ay - y) - from) / (to - from)));
    const light = (most + (least - most) * off) * (rat.kind === 'rat' ? 1 : rest);
    return light + gathers * HallPale.gathers(rat);
  }
  // How pale one is for a blow; or else as black, under 0, as fire has left it, for a painter that has that.
  static struck(rat: Rat, still: boolean, lit: boolean): number {
    const pale = HallFalls.pale(rat, still), soot = lit && !pale ? HallBurnt.sooty(rat) : 0;
    return soot > 0.05 ? -soot : Math.max(pale, HallChilled.pale(rat));
  }
  // How far one has gathered itself to bite or to spring, from 0 to 1.
  static gathers({ crouches }: Rat): number {
    return crouches === undefined ? 0 : Math.min(1, (1 - crouches / HallRats.crouches) * 2.5);
  }
}
