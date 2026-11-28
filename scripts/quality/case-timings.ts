import { Ombra } from '../../test/support/ombra';
import type { Reading } from './walk-timings';

export type Cased = 'case' | 'case80';
// What the suite's specs pay a step (the lead's foreground profile, 28 November): one corpus case of the play-driven
// specs, played warm as they play it (about 700 such files, a quarter of which read the page each step builds). The
// Book of Faces as Lyra, a bard alone: to the Customs Steps, into the Row, a wait to the third day's afternoon played
// hour by hour (a screen and a narrator's leaf built every hour, as Journey.perform keeps each hour's page), the
// Judge's stool taken, the Firsts ordered and the verdict given; then eighty watches waited.
//   case:    the six steps, in ms (the wait the most of them)
//   case80:  the eighty watches after, in ms
export class CaseTimings {
  static readonly steps = ['^To the Customs Steps', '>ombra__umbrella_row', '=day 3 14:10', "Take the Judge's stool",
    '?Order the Firsts', '?Give the verdict'];
  static readonly watches = 80;
  static async played(): Promise<Record<Cased, Reading>> {
    const t0 = performance.now();
    const o = await Ombra.start(undefined, 'a', Ombra.one('bard', undefined, 'human', 'Lyra'));
    const t1 = performance.now();
    await o.play(...this.steps);
    const t2 = performance.now();
    await o.until(o.watch + this.watches);
    const t3 = performance.now();
    return { case: { value: Math.round(t2 - t1), note: `the start ${Math.round(t1 - t0)} ms, then the six steps` },
      case80: { value: Math.round(t3 - t2), note: `${this.watches} watches waited, hour by hour` } };
  }
}
