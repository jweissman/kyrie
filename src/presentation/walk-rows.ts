import type { CampaignView } from '../campaign-view';
import type { Reading } from './affordances';
import { DailyNeeds } from './daily-needs';
import type { Why } from './glance-types';
import { Itineraries } from './itinerary';
import { Marks } from './marks';
import type { Candidate } from './promotion';
import type { Screen } from './screen-types';

type Walk = NonNullable<Screen['around']>[number];

// The rows of the walks: the other places of the town, walked to directly, or, within a site, its rooms still open and
// the way out of it whole (SiteWalks), each with why it would be taken.
export class WalkRows {
  // Why a walk by way of a place that has it itself (round) is a row all the same: the aim goes by it, or a need does.
  private static readonly led = new Set<Why>(['named', 'toward', 'help', 'night', 'hungry', 'spoils', 'owed', 'leads']);
  // held: the words for an aim only held.
  static of(screen: Screen, r: Reading, held: string): Candidate[] {
    const visited = new Set(screen.map.filter(p => p.visited).map(p => p.id));
    const notes = { named: 'your aim', held, toward: 'toward your aim', help: 'someone who would go with you' };
    return (screen.around ?? []).map(d => {
      const whys = [...d.site ? [] : this.whys(d.id, r, visited.has(d.id)),
        ...r.on?.has(`travel:${d.id}`) ? ['leads' as const] : []];
      return { choice: `travel:${d.id}`, command: `travel:${d.id}`, label: `${this.towards(d)} ${d.name}`, kind: 'travel' as const,
        order: 0, marks: this.long(d) ? Marks.late(screen.elapsed, d.minutes) : [], minutes: d.minutes,
        visited: visited.has(d.id), pointed: r.pointed.has(d.id), whys,
        notes: { ...notes, leads: r.on?.get(`travel:${d.id}`) ?? '', ...DailyNeeds.notes(d.id, r.needs) },
        ...d.round && !whys.some(w => this.led.has(w)) ? { passed: true as const } : {} };
    });
  }
  // Whether the hour come to is worth its words: never from room to room of one site: a loaded company at half its
  // pace had read on every row of a tomb that it was night, and would be still (OR-14035).
  private static long(d: Walk): boolean { return d.minutes > 10 && (!d.site || !!d.out); }
  // The walk out of the site the company stands in, by its rooms still open, as a row, whatever else the page has put
  // away while somebody warns the company off (Engaged.screen); none where it is not open.
  static out(campaign: CampaignView): Candidate | undefined {
    const d = Itineraries.around(campaign).find(w => w.out);
    return d && { choice: `travel:${d.id}`, command: `travel:${d.id}`, label: `${this.towards(d)} ${d.name}`,
      kind: 'travel', whys: ['out'], order: 0, marks: [], minutes: d.minutes };
  }
  // One word for it on every client's page: the page had said "To the church" of the walk out of a cellar that its
  // compass and the terminal said "Out to" of (OR-13483).
  static towards(d: Pick<Walk, 'descent' | 'out'>): string { return d.descent ? 'Down to' : d.out ? 'Out to' : 'To'; }
  // Why a walk about the town would be taken. One within a site has no reason of its own but that it leads on to the
  // unseen (LeadsOn): it carries the gold further along a way it goes already (AimStride). The way out had been the
  // aim's wherever the aim named a place outside, and led a mage back to a road just found to have nothing for it.
  private static whys(id: string, r: Reading, visited: boolean): Why[] {
    const idle = r.idle?.has(id), toward = r.toward.get(`travel:${id}`);
    // And to whoever would go along, across the town (OR-417); or on to the unseen (OR-1502: see LeadsOn).
    return [...(r.named.has(id) && !idle) || this.shop(r, id) ? ['named' as const] : [], ...toward ? [toward] : [],
      ...r.held.has(id) && !idle ? ['held' as const] : [], ...visited ? [] : ['unvisited' as const],
      ...r.help?.at === id ? ['help' as const] : [], ...DailyNeeds.whys(id, r.needs)];
  }
  // Where a light is to be had, with an aim followed, the dark ahead and nothing to see by (see CompanyLight).
  static shop(r: Reading, place: string): boolean { return !!r.aim && !!r.needs.shops?.has(place); }
}
