import { Guarded } from './guarded';
import { JourneyLaid } from './journey-laid';
import { Knowing } from './knowing';
import type { Leg } from './known-ways';
import { PlayerFrame } from './player-frame';
import { PlayerRevision } from './player-revision';
import type { Screen } from './screen-types';

type Read = Pick<PlayerRevision, 'campaign'>;
type Listed = Pick<Screen, 'destinations' | 'roads' | 'around' | 'mapped'>;
type Going = NonNullable<Screen['destinations']>[number];

// The departures that can be made from where the company stands, and why any other cannot (OR-13928): a place known of,
// a way known to it, and a journey that can be begun now are three things, and the third alone is offered. One test
// is made of a leg, by the journey as it comes to it (Travel, LegBars) and here of the first: journeys had been offered
// by the ways known, and beside a wall that wants a rope, the way home over it was a row, and pressed, it
// came to nothing.
export class Departures {
  // Why a leg cannot be gone now, by the frame's rows.
  private static bars({ campaign }: Read, leg: Leg): string | undefined {
    return Guarded.bars(campaign, leg, PlayerFrame.keptRows(campaign));
  }
  // A screen's lists of journeys, with those alone that can be begun now; the rest, where the map draws them
  // (mapped), known with why they cannot be (shut). The same lists where all can be, as nearly always.
  static of<T extends Listed>(at: Read, lists: T): T {
    const offered = ['destinations', 'roads', 'around'] as const;
    const all = [...offered, 'mapped' as const].flatMap(k => lists[k] ?? []);
    const open = all.length ? this.open(at) : new Set<string>();
    const shut = new Map<string, Going>(all.flatMap(d => {
      const why = this.why(at, d, open);
      return why ? [[d.id, { ...d, shut: why }] as const] : [];
    }));
    if (!shut.size) { return lists; }
    const kept = Object.fromEntries(offered.flatMap(k =>
      (lists[k] ? [[k, lists[k].filter(d => !shut.has(d.id))]] : [])));
    const mapped = lists.mapped?.map(d => shut.get(d.id) ?? d);
    const drawn = new Set(mapped?.map(d => d.id));
    return { ...lists, ...kept,
      ...mapped ? { mapped: [...mapped, ...[...shut.values()].filter(d => !drawn.has(d.id))] } : {} };
  }
  // Why a journey cannot be begun, by the way it would be laid as it sets out (JourneyLaid), asked only of one whose
  // first stop no way open now comes to.
  private static why(at: Read, d: Going, open: ReadonlySet<string>): string | undefined {
    const first = d.stops?.[0];
    if (!first || open.has(first)) { return undefined; }
    const leg = JourneyLaid.of(at, d.id)?.legs[0];
    return leg && this.bars(at, leg);
  }
  // Where a journey's first leg can come to from here, worked out once for a state of the world.
  private static open(at: Read): ReadonlySet<string> {
    return PlayerRevision.of(at.campaign).reading('departures', () => {
      const from = Knowing.here(at.campaign) ?? '';
      return new Set(PlayerFrame.keptRows(at.campaign).flatMap(({ action: { schema, bindings } }) => {
        const { way: passage, destination: to } = bindings ?? {};
        return schema === 'go' && passage && to && !this.bars(at, { passage, from, to, way: '', minutes: 0 })
          ? [to] : [];
      }));
    });
  }
}
