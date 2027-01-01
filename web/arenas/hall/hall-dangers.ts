import type { Point } from 'kyr-cartographer';
import { BlowMarks } from '../../effects/blow-marks';
import type { Effect } from '../../effects/effect-types';
import type { Flying, HallFlights } from './hall-flights';
import type { Blow, Rat } from './hall-rats';

// What is about to hurt whoever plays, told by light before it does (OR-14296): all of it is red, as the eyes of the
// foes are, and nothing of the mage's own is. A sling is hotter the longer it whirls, a stone leaves a hot line behind
// it, and where a club shall fall a ring closes until it does.
export class HallDangers {
  // For how long a sling whirls, a club is up, and the dust of it is seen, in milliseconds, as the rules have the first
  // two (HallSlingers, HallOgres); and how many clouds of dust go out from it.
  private static readonly lasts = { whirls: 900, up: 1000, dust: 480, clouds: 8 } as const;
  static marks(foes: ReadonlyMap<number, Rat>, { all }: HallFlights, still: boolean): Effect[] {
    const out: Effect[] = [];
    for (const [n, rat] of foes) {
      if (rat.dead !== undefined) { continue; }
      if (rat.whirls !== undefined) {
        const part = Math.min(1, rat.whirls / HallDangers.lasts.whirls);
        out.push(HallDangers.light(`whirl/${n}`, rat.at, { reach: 1.7, strong: 0.15 + 0.6 * part }));
      }
      if (rat.raised) { HallDangers.raised(n, rat.raised, out); }
      if (rat.smote) { HallDangers.smote(n, rat.smote, { still, out }); }
    }
    for (const [n, { at }] of all) { out.push(HallDangers.light(`stone/${n}`, at, { reach: 1.5, strong: 0.7 })); }
    return out;
  }
  private static light(key: string, at: Point, { reach, strong }: { reach: number; strong: number }): Effect {
    return { key, at, substance: 'dread', shape: 'none', size: 1, reach, strong, floor: true };
  }
  // The ring is as wide as the blow when it falls, and so says both where and when.
  private static raised(n: number, { at, wide, since }: Blow, out: Effect[]): void {
    const part = Math.min(1, since / HallDangers.lasts.up), size = 0.07, far = wide * (1 + 0.9 * (1 - part));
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
  // Where the hot line behind a stone is, from it backwards, and how much of it each part is.
  static line({ at: [x, y], way, gone }: Flying): { at: Point; part: number }[] {
    return [0.16, 0.34, 0.54, 0.76, 1].filter(far => far < gone).map((far, i) =>
      ({ at: [x - way[0] * far, y - way[1] * far], part: 1 - i * 0.17 }));
  }
}
