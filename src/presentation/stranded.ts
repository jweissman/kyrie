import type { CampaignView } from '../campaign-view';
import type { Candidate } from './promotion';
import type { Why } from './glance-types';
import type { Screen } from './screen-types';
import { KnownWays } from './known-ways';
import { Guarded } from './guarded';
import { Marks } from './marks';
import { Keepers, Provocation } from '../process';

// A one-way way (a drop, a chute) is never led into ground the company could not leave with what it has now, unless
// the aim or a need asks for that very place (OR-8094: owner10's commoner, no aim followed, was led down the mine's ore
// pass feet first into the haulage level, whose cage up the shaft wanted climbing or a rope and whose ladders in the
// winze came up to a keeper it dreaded; the gold went round at the shaft bottom). Leaving is a way known from where the
// drop comes down back to where it goes from, that the company can take now (never one that wants a climb or a rope it
// has not got), through no place it dreads. The way is still drawn, under Go…: only never led. Nor is a drop with
// something seen in wait at its foot, for any aim but the one followed, whatever way there is back: a thief of the
// first level, her friend hurt, was led by an aim set aside feet first down that same ore pass onto the spider the
// page said was there, and neither got up.
// Nor is a company led past whoever holds the way down (barsFrom: a level's gate, OR-11176) back to where it has been,
// while they could fell it: it came up past them for a bed, and a thief of s0 was led down by them again and up again.
// Nor over a snare that would fell any of the company who went first (ExitRow.harm, against each one's hit points): a
// ranger and a monk of s1, each alone, were led over the listening-room's in their first quarter hour, and died of it.
// Nor to draw another band out with one at hand: at the back-stone, the burned men a few minutes from coming on, a
// company was led to call up the dead at the stair's foot too, and met both at once (s0, the repetition census).
export class Stranded {
  // The reasons that are the aim's own or a need's: these lead a drop all the same.
  private static readonly asked = new Set<Why>(['advance', 'bound', 'kin', 'about', 'named', 'toward', 'held', 'help',
    'night', 'retreat']);
  static hold(campaign: CampaignView, screen: Screen, cands: Candidate[]): Candidate[] {
    const calling = this.calling(screen), held = this.held(campaign, screen, cands)
      .map((c): Candidate => calling.has(c.does) ? { ...c, held: true, passed: true } : c);
    const most = screen.party.reduce((most, m) => Math.max(most, m.hp), 0);
    const fells = new Set(screen.exits.flatMap(e => (e.harm ?? 0) >= most ? [e.id] : []));
    const drops = new Map(screen.exits.filter(e => e.oneWay).map(e => [e.id, e]));
    if (!drops.size && !fells.size) { return held; }
    return held.map(c => {
      const deadly = !!c.risk && !!c.exit && fells.has(c.exit);
      if (deadly && !c.whys.some(w => this.asked.has(w))) { return { ...c, held: true }; }
      const drop = c.exit ? drops.get(c.exit) : undefined;
      if (!drop || c.held) { return c; }
      const asked = c.whys.some(w => this.asked.has(w) && !(drop.lurks && w === 'held'));
      return !asked && (drop.lurks || !this.leaves(campaign, drop.destination.id, screen.place.id))
        ? { ...c, held: true } : c;
    });
  }
  // The acts that would draw another band out onto a company with one at hand already.
  static calling(screen: Pick<Screen, 'people'>): ReadonlySet<string | undefined> {
    return screen.people?.some(Marks.threat) ? Provocation.draws : new Set();
  }
  private static held(campaign: CampaignView, screen: Screen, cands: Candidate[]): Candidate[] {
    const here = screen.place.id, keeper = Keepers.barring(campaign, here);
    const back = new Set(screen.exits.filter(e => keeper.length && e.passage === 'guarded' && e.visited).map(e => e.id));
    if (!back.size || !keeper.includes(Guarded.keeper(campaign, here) ?? '')) { return cands; }
    return cands.map(c => c.exit && back.has(c.exit) ? { ...c, held: true } : c);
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
