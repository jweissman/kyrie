import type { Campaign } from '../../src/campaign/campaign';
import type { Glance } from '../../src/presentation/glance-types';
import type { Screen } from '../../src/presentation/screen-types';
import type { ToldBreach } from './told-contract';

// An aim that leads elsewhere, where no way out of here is open and the page says nothing of it: the gold stops without
// a word (careful-reader-v3-4, P94-P99: dropped back in the pit, the bolt shot, the yard's aims stood with no way
// there). Held: every way out shut, none with an act to try it (forced, climbed), and no one there warning the company
// off or engaging it (a threat is a frontier the page says, fought or fled). A page that leads all the same (a step in
// this place, a lead) or says what the aim waits on has not stopped: of the observer's first hundred, most were an
// arena with its trial still to stand, or a cell with a lock to work (run 51837760375, OR-11382).
export class GoldStops {
  static breaches(c: Campaign, screen: Screen, glance?: Glance): ToldBreach[] {
    const here = screen.place.id, k = glance?.continuance;
    const held = !screen.warned && !screen.engaged && screen.exits.length > 0
      && screen.exits.every(e => !!e.blocked && !e.acts.length);
    const goes = !!k && (k.kind === 'frontier' ? !!k.said.trim() : glance.acts.some(a => a.choice === k.witness));
    if (!held || goes) { return []; }
    return (screen.aims ?? []).filter(a => !a.own && a.places?.length && !a.places.includes(here))
      .map(a => ({ kind: 'false' as const, act: c.history.at(-1)?.action ?? '',
        change: `an aim toward ${a.places!.join(', ')}, no way out of ${here} open`, telling: [a.text] }));
  }
}
