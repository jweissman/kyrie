import '../../src/boot/preload';
import { JourneyParts } from '../performance/journey-parts';
import { JourneyElementary } from '../performance/journey-elementary';
import { JourneyLedger } from '../performance/journey-ledger';
import type { Reading } from './walk-timings';

export type Journeyed = 'legMove' | 'legRules' | 'legSchedule' | 'legWorld' | 'legDerived' | 'headless' | 'move'
  | 'commitment';
// The journey's cost apart (OR-8443; scripts/performance/journey-parts.ts), so that the computational economy of the
// simulation is held apart from the player-facing leg (the owner, 13 December): the golden walk played again with
// its legs taken apart (each method's own time), then from the warm world it leaves:
//   legMove, legRules, legSchedule, legWorld, legDerived: a leg's five parts, the mean over the middle half of the
//     walk's legs, in ms: the move and its transaction; the rules it wakes; scheduling and interruption; other world
//     processes; derived reads and the player-facing
//   headless: the company advanced by the campaign alone, no session, frame or telling, a leg's median in ms
//   move:     the company departed and arrived (Journey.depart, Journey.arrived), pure of the world, median in µs
//   commitment: a thousand parties each advanced one leg in one transaction, µs a commitment
// The owner's ambition, against which each is a step: elementary transactions on a microsecond scale.
export class JourneyTimings {
  static readonly parts: Record<string, Journeyed> = { [JourneyParts.parts[0]]: 'legMove',
    [JourneyParts.parts[1]]: 'legRules', [JourneyParts.parts[2]]: 'legSchedule', [JourneyParts.parts[3]]: 'legWorld',
    [JourneyParts.parts[4]]: 'legDerived' };
  // Each part's target, in ms a leg: the owner's ambition (13 December) of microsecond transactions and a pure, local
  // evaluation; the player-facing part alone is the player's budget's.
  static readonly targets: Record<Journeyed, number> = { legMove: 0.1, legRules: 1, legSchedule: 0.1, legWorld: 0.5,
    legDerived: 3, headless: 1, move: 5, commitment: 1 };
  private static round(n: number): number { return Math.round(n * 100) / 100; }
  private static middle(legs: JourneyParts['legs']): JourneyParts['legs'] {
    const sorted = [...legs].sort((a, b) => a.ms - b.ms), n = sorted.length;
    return sorted.slice(Math.floor(n / 4), Math.ceil(n * 3 / 4));
  }
  private static mean(legs: JourneyParts['legs'], part: string): number {
    return JourneyParts.sum(legs, part) / Math.max(legs.length, 1);
  }
  static async played(): Promise<Record<Journeyed, Reading>> {
    const walk = new JourneyParts(), campaign = await walk.walk(), middle = this.middle(walk.legs);
    const out = {} as Record<Journeyed, Reading>;
    for (const [part, m] of Object.entries(this.parts)) {
      out[m] = { value: this.round(this.mean(middle, part)), note: `the middle ${middle.length} of ${walk.legs.length} `
        + `legs, target ${this.targets[m]}; the glue a leg ${this.mean(middle, JourneyLedger.glue).toFixed(2)} ms` };
    }
    const elementary = new JourneyElementary(campaign, walk.ledger, JourneyParts.report.bind(JourneyParts), walk.ways);
    const headless = await elementary.headlessLegs(), sorted = headless.legs.map(l => l.ms).sort((a, b) => a - b);
    out.headless = { value: this.round(sorted[Math.floor((sorted.length - 1) / 2)] ?? 0), note: `${sorted.length} legs`
      + `${headless.stopped ? `, stopped: ${headless.stopped}` : ''}; target ${this.targets.headless}` };
    out.move = { value: this.round(elementary.moved()), note: `target ${this.targets.move}` };
    out.commitment = { value: this.round(elementary.committed(1000)),
      note: `a thousand parties; target ${this.targets.commitment}` };
    walk.ledger.unwrap();
    return out;
  }
}

if (import.meta.main) { console.log(await JourneyTimings.played()); }
