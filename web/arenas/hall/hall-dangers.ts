import type { Point } from 'kyr-cartographer';
import { BlowMarks } from '../../effects/blow-marks';
import type { Effect } from '../../effects/effect-types';
import type { Blow, Rat } from './hall-rats';

// What is about to hurt whoever plays, told by light before it does (OR-14296), where a club shall fall: a red ring
// closes until it does. What is shot has no light: whoever shoots is seen to make ready (OR-14334).
export class HallDangers {
  // For how long the dust of a blow is seen, in milliseconds; and how many clouds of it go out.
  private static readonly lasts = { dust: 480, clouds: 8 } as const;
  static marks(foes: ReadonlyMap<number, Rat>, still: boolean): Effect[] {
    const out: Effect[] = [];
    for (const [n, rat] of foes) {
      if (rat.dead !== undefined) { continue; }
      if (rat.raised) { HallDangers.raised(n, rat.raised, out); }
      if (rat.smote) { HallDangers.smote(n, rat.smote, { still, out }); }
    }
    return out;
  }
  private static light(key: string, at: Point, { reach, strong }: { reach: number; strong: number }): Effect {
    return { key, at, substance: 'dread', shape: 'none', size: 1, reach, strong, floor: true };
  }
  // The ring is as wide as the blow when it falls, and so says both where and when.
  private static raised(n: number, { at, wide, since, up }: Blow, out: Effect[]): void {
    const part = Math.min(1, since / up), size = 0.07, far = wide * (1 + 0.9 * (1 - part));
    out.push(HallDangers.light(`club/${n}`, at, { reach: wide * 1.7, strong: 0.2 + 0.7 * part }),
      { key: `club/${n}/ring`, at, substance: 'dread', shape: 'hoop', size, long: far / size, reach: 0,
        strong: Math.min(1, 0.25 + part) });
  }
  // Dust goes out along the floor from where it fell.
  private static smote(n: number, { at: [x, y], wide, since }: Blow,
    { still, out }: { still: boolean; out: Effect[] }): void {
    const { dust, clouds } = HallDangers.lasts;
    if (since >= dust) { return; }
    for (let i = 0; i < clouds; i++) {
      const turn = i / clouds * 2 * Math.PI, way: Point = [Math.cos(turn), Math.sin(turn)];
      const cloud = BlowMarks.puff({ key: `club/${n}/${i}`, at: [x + way[0] * wide * 0.5, y + way[1] * wide * 0.5],
        up: 0.1, way, wide: 0.8, since: still ? 0.12 : since / 1000 });
      if (cloud) { out.push(cloud); }
    }
  }
}
