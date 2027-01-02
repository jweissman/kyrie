import type { Day, SolidPlace } from './solid-types';
import { Ways } from './solid-ways';

// The day as it goes on along a long place (SolidPlace.days): which sun and which sky there are at a row of squares of
// it, each part's going over into the next about where they meet. The cards' own words for it are DaysShader's.
export class SolidDays {
  // How far on either side of where they meet; and how far past a part its sun's picture goes, for what stands there.
  static readonly over = 14;
  private static readonly past = 22;
  // How far off things are half lost in the air, from one's own eyes.
  private static readonly thick = 380;
  static at({ days, lamp, bright }: Pick<SolidPlace, 'days' | 'lamp' | 'bright'>, x: number): Omit<Day, 'to'> {
    if (!days) { return { lamp, bright, ink: [1, 0.74, 0.46], sky: [0.52, 0.66, 0.95], crown: 0 }; }
    const { over } = this, i = Math.max(0, days.findLastIndex(({ to }, k) => k < days.length - 1 && x > to - over));
    const [a, b] = [days[i]!, days[i + 1]!], t = Math.max(0, Math.min(1, (x - a.to + over) / 2 / over)), by = t * t * (3 - 2 * t);
    const mix = (p: readonly number[], q: readonly number[]): [number, number, number] =>
      [0, 1, 2].map(n => p[n]! + (q[n]! - p[n]!) * by) as [number, number, number];
    return { lamp: Ways.unit(mix(a.lamp, b.lamp)), bright: a.bright + (b.bright - a.bright) * by, ink: mix(a.ink, b.ink),
      sky: mix(a.sky, b.sky), crown: a.crown + (b.crown - a.crown) * by };
  }
  static parts({ days = [], lo, hi }: SolidPlace): Pick<SolidPlace, 'lamp' | 'lo' | 'hi'>[] {
    return days.map(({ to, lamp }, i) => ({ lamp: Ways.unit(lamp),
      lo: [i ? days[i - 1]!.to - this.past : lo[0], lo[1], lo[2]],
      hi: [i === days.length - 1 ? hi[0] : to + this.past, hi[1], hi[2]] }));
  }
  // suns: the three rows by which each part's sun sees a place.
  static told(place: SolidPlace, x: number, suns: readonly (readonly number[])[]): Record<string, readonly number[]> {
    const days = place.days!, { ink, sky } = this.at(place, x);
    return { lamps: days.flatMap(d => [...Ways.unit(d.lamp), d.bright]), inks: days.flatMap(d => [...d.ink, d.to]),
      skies: days.flatMap(d => [...d.sky, d.crown]),
      suns: suns.flatMap(m => [0, 1, 2].flatMap(r => [m[r]!, m[4 + r]!, m[8 + r]!, m[12 + r]!])),
      haze: [...[0, 1, 2].map(i => 0.5 * ink[i]! + 0.3 * sky[i]!), this.thick] };
  }
}
