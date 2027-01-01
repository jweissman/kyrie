import type { HallFight } from '../../src/survival/hall-fight';
import { HallSpace } from '../../src/survival/hall-space';
import type { Place } from '../../src/survival/hall-types';

// What anybody who looks sees coming, besides the rats (OR-14280): stones in the air, and clubs that are up. A hand
// that plays with no page goes aside for both, as whoever plays would.
export class HallEyes {
  private static readonly stone = 10;
  // How bad it is to be at a place so many seconds on.
  static harm({ slingers, ogres, foes }: HallFight, at: Place, later: number): number {
    let harm = 0;
    for (const { at: [x, y], way } of slingers.flying) {
      const gone = later * HallEyes.stone, from: Place = [x + way[0] * (gone - 1.4), y + way[1] * (gone - 1.4)];
      if (HallSpace.past(from, [x + way[0] * (gone + 1), y + way[1] * (gone + 1)], at) < 0.8) { harm += 2; }
    }
    if (later > 0.4 && later < 1.3) {
      for (const up of ogres.raised(foes)) { if (HallSpace.far(up, at) < 1.9) { harm += 6; } }
    }
    return harm;
  }
  // What it is worth to be near whoever throws, for one who goes to them: they are soon fallen once they are nearest.
  static gone({ foes }: HallFight, at: Place): number {
    let worth = 0;
    for (const { kind, at: to } of foes) {
      const far = HallSpace.far(at, to);
      if (kind === 'slinger' && far < 12) { worth += 0.5 * (1 - far / 12); }
      if (kind === 'ogre' && far < 12) { worth += 0.5 * (1 - Math.abs(far - 6) / 12); }
    }
    return worth;
  }
}
