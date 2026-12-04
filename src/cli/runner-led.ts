import type { PlayerFrame } from '../presentation/player-frame';
import type { Screen } from '../presentation/screen-types';
import type { AimLead } from '../presentation/aim-lead';
import { EntityIndex } from 'kyr-lang';
import { Itineraries } from '../presentation/itinerary';
import { Leaving } from '../presentation/leaving';
import type { Offered } from './runner';

// Which of the four act on the aim followed's next step (US-07's AimLead): done to or with what the step names, or
// going where it is. A turn that leads with one is led, gold or not: the speaking door's words are a1's step at
// Mistlake, grave and never gold (the lead's ruling, 15 November), and a walk that stood before them had been counted
// lost. Said with the turn (Said.led), each by what it does; never a reason to gild anything (PB-16b).
export class RunnerLed {
  // gilt: the glance's acts drawn toward the aim (facet aimed): what the page leads with in gold is led here too, where
  // the step is the place the company stands in or a way out toward it (GR-03: the reeve's talk at the landing, the
  // way out of the Wardens' gatehouse, gold on the page and not led in the runner's account).
  // rest: the offer's rest, whose ways out are the four's that leave, put last (OR-800, Leaving): a way out toward the
  // aim is led there as it was among the four (OR-930: the way out of the Wardens' gatehouse, gold on the page, had
  // been led nowhere once it stood last).
  static of(frame: PlayerFrame, screen: Screen, four: Offered[],
    { lead, gilt = [], rest = [] }: { lead: AimLead | undefined; gilt?: readonly string[]; rest?: Offered[] })
    : string[] {
    if (!lead?.next.length) { return []; }
    const ways0 = Leaving.ways(screen), primary = [...four, ...rest.filter(o => Leaving.is(o, ways0))];
    const campaign = frame.campaign, w = campaign.world, byId = EntityIndex.of(campaign.module.entities).byId;
    // The step itself, and where it stands (someone or something at a place).
    const step = new Set([...lead.next, ...lead.next.flatMap(id => byId.get(id)?.space ? [] : w.one('at', id) ?? [])]);
    const bound = frame.bound();
    const ways = new Map(screen.exits.flatMap(e => e.acts.flatMap(a => a.command && a.moves
      ? [[a.command, e.destination.id] as const] : [])));
    return primary.filter(o => {
      // A way to where it is; a journey to the town or site it lies in.
      const act = o.does ?? o.id, way = ways.get(act);
      const far = act.startsWith('travel:') ? act.slice('travel:'.length) : undefined;
      // A way is led by where it goes, never by where it leaves: a door of the room the step is in binds that room
      // too, and following an aim already at its place had led out of it and back (the second cold play, CL-03).
      return gilt.includes(o.id) || (!way && (bound.get(act) ?? []).some(id => step.has(id)))
        || (!!way && step.has(way))
        || (!!far && [...step].some(id => Itineraries.within(byId, id, far)));
    }).map(o => o.does ?? o.id);
  }
}
