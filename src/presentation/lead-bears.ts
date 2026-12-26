import type { CampaignView } from '../campaign-view';
import type { Changed } from 'kyr-lang';
import { Processes } from '../process';
import { AimLeading } from './aim-lead';
import type { Why } from './glance-types';
import type { Candidate } from './promotion';
import { Undertakings } from './undertakings';

// What the aim followed was led toward as a page was shown (LedAgain): which it was, the step it had then (to: where
// that was learned, and the places, people or things it is taken to), and whom and what it is about or waits on
// (terms).
export interface Toward { aim: string; to: string; terms: ReadonlySet<string> }

// Whether something that has happened bears on what was led for (the causes under the open defects, 26 December). Any
// new fact had been the story moving, and let every lead be led again: a rumour of a fog heard on the road sent a
// warrior from the ford to the wood's edge and back once more (s48), and a padlock wrenched off an ice-house led a mage
// to a gate still shut (s4).
export class LeadBears {
  static readonly none: Toward = { aim: '', to: '', terms: new Set() };
  // Somebody led to for what they have to say, and for nothing the company needs of them nor its aim wants.
  static readonly theirs: ReadonlySet<Why> = new Set<Why>(['talking', 'asked', 'life', 'keeper', 'owed']);
  // Of those, the ones that are there for as long as there is another question to ask.
  private static readonly standing: ReadonlySet<Why> = new Set<Why>(['talking', 'asked', 'life', 'keeper']);
  static toward(campaign: CampaignView, here: string): Toward {
    const def = Undertakings.followed(campaign);
    if (!def) { return this.none; }
    const p = Processes.of(campaign, def), w = p.waitsOn, lead = this.lead(campaign, here);
    const all = [...p.about, ...w.calls.flatMap(c => c.args), ...w.facts, ...w.searched, ...w.learned, ...w.reached,
      ...w.barred.flatMap(b => [b.at, b.thing, ...b.needs]), ...w.teachers, ...w.fetched, ...w.supply.kinds,
      ...w.supply.sold.flatMap(s => [s.thing, ...s.by ? [s.by] : []]), ...w.coin ? ['gold'] : [], ...lead?.next ?? []];
    const { partyIds } = campaign.readout, own = new Set([campaign.playerActor ?? 'party', ...partyIds, 'clock']);
    // One of nobody and nothing but the company (that it has been hired) is known by its name.
    const alone = w.calls.filter(c => c.args.length < 2).map(c => `${c.name}()`);
    return { aim: def.id, to: this.to(campaign, here), terms: new Set([...alone, ...all.filter(id => !own.has(id))]) };
  }
  // The aim's step as it is from here, for one led to it before to be known by.
  static to(campaign: CampaignView, here: string): string {
    const lead = this.lead(campaign, here);
    return lead ? `${lead.source}|${lead.next.join()}` : '';
  }
  private static lead(campaign: CampaignView, here: string) { return AimLeading.at(campaign, { place: { id: here } }); }
  // Whether one change of the story bears on the aim: it is of something the aim is about or waits on, or of a fact it
  // waits on that is of the company alone; or the company has grown (someone come along, a level, what it can do).
  static aim(c: Changed, terms: ReadonlySet<string>, company: ReadonlySet<string>): boolean {
    return terms.has(`${c.name}()`) || c.args.some(a => terms.has(a))
      || (c.sign === '+' && this.grown.has(c.name) && c.args.some(a => company.has(a)));
  }
  private static readonly grown: ReadonlySet<string> = new Set(['memberOf', 'travelsWith', 'creatureLevel', 'capable',
    'holdsPerk']);
  // Whether a talk was led for no more than what they have to say.
  static own(command: string, whys: Iterable<Why>): boolean {
    return command.startsWith('talk_to(') && [...whys].every(w => this.theirs.has(w));
  }
  // Whether nothing a talk has still to say is its teller's own: what they have heard alone, of which there is always
  // more, or nothing (a keeper's wares). Each question to the cook of Haddle Cross, and her pot after it, is a step
  // into her story.
  static told(c: Pick<Candidate, 'kind' | 'news' | 'leaves' | 'for'>): boolean {
    return c.kind === 'talk' && (!!c.news || !(c.leaves?.talking ?? c.leaves?.asked ?? c.for));
  }
  // Whether a way was led for no more than that it goes out of a place, into a town, to a bed or to someone who might
  // come along.
  static road(whys: Iterable<Why>): boolean { return [...whys].every(w => this.roads.has(w)); }
  private static readonly roads: ReadonlySet<Why> = new Set<Why>(['out', 'entry', 'night', 'companion']);
  // Whether every reason a talk has now is one it was led for before.
  static same(whys: readonly Why[], was: ReadonlySet<Why>): boolean {
    return whys.every(w => was.has(w) || this.standing.has(w));
  }
}
