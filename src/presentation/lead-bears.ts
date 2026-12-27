import type { Changed } from 'kyr-lang';
import type { Why } from './glance-types';
import type { Candidate } from './promotion';

// What the aim followed was led toward as a page was shown (LedAgain): which it was, the step it had then (to: where
// that was learned, and the places, people or things it is taken to), and whom and what it is about or waits on
// (terms): read by AimLeading.heading.
export interface Toward { aim: string; to: string; terms: ReadonlySet<string> }

// Whether something that has happened bears on what was led for (the causes under the open defects, 26 December). Any
// new fact had been the story moving, and let every lead be led again: a rumour of a fog heard on the road sent a
// warrior from the ford to the wood's edge and back once more (s48), and a padlock wrenched off an ice-house led a mage
// to a gate still shut (s4).
export class LeadBears {
  static readonly none: Toward = { aim: '', to: '', terms: new Set() };
  // Somebody led to for what they have to say, and for nothing the company needs of them nor its aim wants.
  static readonly theirs: ReadonlySet<Why> = new Set<Why>(['talking', 'asked', 'anew', 'life', 'keeper', 'owed']);
  // Of those, the ones that are there for as long as there is another question to ask.
  private static readonly standing: ReadonlySet<Why> = new Set<Why>(['talking', 'asked', 'life', 'keeper']);
  // Whether one change of the story bears on the aim: it is of something the aim is about or waits on, or of a fact it
  // waits on that is of the company alone; or the company has grown (someone come along, a level, what it can do).
  static aim(c: Changed, terms: ReadonlySet<string>, company: ReadonlySet<string>): boolean {
    return terms.has(`${c.name}()`) || c.args.some(a => terms.has(a))
      || (c.sign === '+' && this.grown.has(c.name) && c.args.some(a => company.has(a)));
  }
  private static readonly grown: ReadonlySet<string> = new Set(['memberOf', 'travelsWith', 'creatureLevel', 'capable',
    'holdsPerk']);
  // Whether the act led was a talk with them, and led for no more than what they have to say.
  static own(command: string, whom: string, whys: Iterable<Why>): boolean {
    return command === `talk_to(${whom})` && [...whys].every(w => this.theirs.has(w));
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
