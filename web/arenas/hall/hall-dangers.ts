import type { Point } from 'kyr-cartographer';
import { BlowMarks } from '../../effects/blow-marks';
import type { Effect } from '../../effects/effect-types';
import type { Blow, Rat } from './hall-rats';

// What is about to hurt whoever plays, told by light before it does (OR-14296), where a club shall fall: a red ring
// closes until it does. What is shot has no light: whoever shoots is seen to make ready (OR-14334).
export class HallDangers {
  // For how long the dust of a blow is seen, in milliseconds; how many clouds of it go out, of how many blows at the
  // most, the latest; how thick it is; and how far back it is told to be, so that nobody is ever hidden by it.
  private static readonly lasts = { dust: 480, clouds: 7, blows: 3, thick: 0.42, back: 2.2 } as const;
  static marks(foes: ReadonlyMap<number, Rat>, still: boolean): Effect[] {
    const out: Effect[] = [], fallen: [string, Blow][] = [];
    for (const [n, rat] of foes) {
      if (rat.dead !== undefined) { continue; }
      if (rat.raised) { HallDangers.raised(n, rat.raised, out); }
      if (rat.smote) { fallen.push([`club/${n}`, rat.smote]); }
    }
    fallen.sort(([, a], [, b]) => a.since - b.since);
    return [...out, ...fallen.slice(0, HallDangers.lasts.blows).flatMap(([key, blow]) =>
      HallDangers.dust(key, blow.at, { ...blow, still }))];
  }
  private static light(key: string, at: Point, { reach, strong }: { reach: number; strong: number }): Effect {
    return { key, at, substance: 'dread', shape: 'none', size: 1, reach, strong, floor: true };
  }
  // The ring that closes is on the floor, beneath everybody (HallStones.tiles), and this is its light.
  private static raised(n: number, { at, wide, since, up }: Blow, out: Effect[]): void {
    out.push(HallDangers.light(`club/${n}`, at, { reach: wide * 1.7, strong: 0.2 + 0.7 * Math.min(1, since / up) }));
  }
  // Dust goes out along the floor from where it fell: low, and round about it, where nobody was.
  static dust(key: string, [x, y]: Point, { wide, since, still }: { wide: number; since: number;
    still: boolean }): Effect[] {
    const { dust, clouds, thick, back } = HallDangers.lasts, out: Effect[] = [];
    if (since >= dust) { return out; }
    for (let i = 0; i < clouds; i++) {
      const turn = i / clouds * 2 * Math.PI, way: Point = [Math.cos(turn), Math.sin(turn)];
      const cloud = BlowMarks.puff({ key: `${key}/${i}`, at: [x + way[0] * wide * 0.8, y + way[1] * wide * 0.8],
        up: 0.05, way, wide: 0.5, since: still ? 0.12 : since / 1000, lies: back });
      if (cloud) { out.push({ ...cloud, strong: (cloud.strong ?? 1) * thick }); }
    }
    return out;
  }
}
