import { HallSpace } from './hall-space';
import type { Around } from './hall-standing';
import type { Body, Place } from './hall-types';

// At whom a spell of the hall goes by itself (DR-737): of those who are seen, and whom nothing stands before, so near.
export class HallAim {
  constructor(private readonly around: Around) {}
  seen(reach: number): Body[] {
    const { around: { player: { at: [x, y] }, ground, sees, foes } } = this, [wide, tall] = sees();
    return foes().filter(({ at }) => Math.abs(at[0] - x) <= wide && Math.abs(at[1] - y) <= tall
      && HallSpace.far([x, y], at) <= reach && ground.clear([x, y], at));
  }
  nearest(all: readonly Body[], to = this.around.player.at): Body[] {
    return [...all].sort((a, b) => HallSpace.far(a.at, to) - HallSpace.far(b.at, to));
  }
  // Those with the most left of them first, and of two that are alike the nearer.
  strongest(all: readonly Body[]): Body[] { return this.nearest(all).sort((a, b) => b.fighter.hp - a.fighter.hp); }
  // As how many they count for a spell that waits for a crowd: one captain is worth a great spell by itself (DR-745),
  // and so is a great boar.
  static many(all: readonly Body[]): number {
    return all.reduce((n, { kind }) => n + (kind === 'captain' || kind === 'boar' ? 4 : 1), 0);
  }
  // Where most of them are within so far of one of them, and how many; least: how far off it has to be.
  thickest(all: readonly Body[], far: number, least = 0): { at: Place; many: number } | undefined {
    const { player } = this.around;
    let best: { at: Place; many: number } | undefined;
    for (const { at } of all) {
      if (HallSpace.far(at, player.at) < least) { continue; }
      const many = HallAim.many(all.filter(o => HallSpace.far(o.at, at) <= far));
      if (many > (best?.many ?? 0)) { best = { at, many }; }
    }
    return best;
  }
  // Who is next to somebody whom a spell goes on from.
  next(from: Body, reach: number, had: ReadonlySet<Body>): Body | undefined {
    const { foes, ground } = this.around;
    return this.nearest(foes().filter(f => !had.has(f) && HallSpace.far(f.at, from.at) <= reach
      && ground.clear(from.at, f.at)), from.at)[0];
  }
}
