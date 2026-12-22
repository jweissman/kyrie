import type { CampaignView } from '../campaign-view';
import type { Candidate } from './promotion';
import type { Why } from './glance-types';
import type { Screen } from './screen-types';
import { KnownWays } from './known-ways';
import { Guarded } from './guarded';

// A one-way way (a drop, a chute) is never led into ground the company could not leave with what it has now, unless
// the aim or a need asks for that very place (OR-8094: owner10's commoner, no aim followed, was led down the mine's ore
// pass feet first into the haulage level, whose cage up the shaft wanted climbing or a rope and whose ladders in the
// winze came up to a keeper it dreaded; the gold went round at the shaft bottom). Leaving is a way known from where the
// drop comes down back to where it goes from, that the company can take now (never one that wants a climb or a rope it
// has not got), through no place it dreads. The way is still drawn, under Go…: only never led.
export class Stranded {
  // The reasons that are the aim's own or a need's: these lead a drop all the same.
  private static readonly asked = new Set<Why>(['advance', 'bound', 'kin', 'about', 'named', 'toward', 'held', 'help',
    'night', 'retreat']);
  static hold(campaign: CampaignView, screen: Screen, cands: Candidate[]): Candidate[] {
    const drops = new Map(screen.exits.filter(e => e.oneWay).map(e => [e.id, e.destination.id]));
    if (!drops.size) { return cands; }
    return cands.map(c => {
      const to = c.exit ? drops.get(c.exit) : undefined;
      return to && !c.held && !c.whys.some(w => this.asked.has(w)) && !this.leaves(campaign, to, screen.place.id)
        ? { ...c, held: true } : c;
    });
  }
  // Whether the company knows a way it can take now from where the drop comes down back to where it goes from, through
  // no place it dreads: by the ways it knows from there, or by one both ways between the two it knows from here (the
  // rough wall beside the chute, climbed with a rope).
  static leaves(campaign: CampaignView, to: string, back: string): boolean {
    const way = KnownWays.way(campaign, to, id => id === back, { able: true });
    if (way) { return !way.legs.some(l => Guarded.dreaded(campaign, l.to)); }
    return (KnownWays.graph(campaign).get(back) ?? []).some(w => w.to === to && !w.oneWay && w.status === 'open');
  }
}
