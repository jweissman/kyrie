import type { PlayerFrame } from '../presentation/player-frame';
import type { Screen } from '../presentation/screen-types';
import type { AimLead } from '../presentation/aim-lead';
import { EntityIndex } from 'kyr-lang';
import { Itineraries } from '../presentation/itinerary';
import { Leaving } from '../presentation/leaving';
import type { Offered } from './runner';
import type { Glance } from '../presentation/glance-types';
import type { Continuance } from '../presentation/aim-continuity';
import { LensKept } from '../presentation/lens-kept';
import { Stranded } from '../presentation/stranded';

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
  // going: the glance's continuance, the aim's way on, whose witness (a step, a gilded act, a grave act) is led
  // where the page leads it; the oubliette's were gold or led on the page and led nowhere here,
  // and a gold-follower had pressed the first row (OR-8401).
  static of(frame: PlayerFrame, screen: Screen, four: Offered[], { lead, gilt = [], rest = [], going }:
    { lead: AimLead | undefined; gilt?: readonly string[]; rest?: Offered[]; going?: Continuance }): string[] {
    // Among the four (and the ways out put last) alone: a witness left in the rest is no lead of the page's, and at
    // the speaking door the way in, gone through, had been pressed again for fifty turns (the repetition census).
    const ways = rest.filter(o => Leaving.is(o, Leaving.ways(screen)));
    const witness = going && 'witness' in going ? [...four, ...ways].find(o => o.id === going.witness) : undefined;
    const led = this.stepped(frame, screen, four, { lead, gilt, rest });
    const first = witness ? witness.does ?? witness.id : undefined;
    return first ? [first, ...led.filter(id => id !== first)] : led;
  }
  // What the glance says of the aim: its lead, its acts drawn toward the aim (gilt) and its way on.
  static glanced(g: Glance | undefined): { lead: AimLead | undefined; gilt: string[]; going?: Continuance } {
    return { lead: g?.lead, going: g?.continuance, gilt: (g?.acts ?? [])
      .filter(a => a.facets?.includes('aimed') && LensKept.continuing.includes(a.why)).map(a => a.choice) };
  }
  private static stepped(frame: PlayerFrame, screen: Screen, four: Offered[],
    { lead, gilt, rest }: { lead: AimLead | undefined; gilt: readonly string[]; rest: Offered[] }): string[] {
    if (!lead?.next.length) { return []; }
    const ways0 = Leaving.ways(screen), primary = [...four, ...rest.filter(o => Leaving.is(o, ways0))];
    const campaign = frame.campaign, w = campaign.world, byId = EntityIndex.of(campaign.module.entities).byId;
    // The step itself, and where it stands (someone or something at a place).
    const step = new Set([...lead.next, ...lead.next.flatMap(id => byId.get(id)?.space ? [] : w.one('at', id) ?? [])]);
    const bound = frame.bound();
    const ways = new Map(screen.exits.flatMap(e => e.acts.flatMap(a => a.command && a.moves
      ? [[a.command, e.destination.id] as const] : [])));
    // Never one the page itself holds from: another band drawn out with one at hand (Stranded).
    const calling = Stranded.calling(screen);
    return primary.filter(o => {
      if (calling.has(o.does?.split('(')[0])) { return false; }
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
