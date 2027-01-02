import { Content } from '../content';
import type { CharmName } from '../rules/charms';
import { Coats, substanceNames, type Substance } from '../rules/coats';
import { HallLessons } from './hall-lessons';
import type { Offered, SpellId, Works } from './hall-types';

// One of theirs (by) uses what another (from) makes: of what, and whether it carries that on.
export interface Join extends Pick<Works, 'of' | 'carries'> { from: SpellId; by: SpellId }

// Which of the things one has an offer works with (DR-737, OR-14368): one of the two makes what the other uses. That is
// read off what each is made of, by its substance, its harm and how it goes, and no two are written down as a pair.
export class HallJoins {
  // What a thing makes of a foe, for another to use: something that lies on them; or a heap of them.
  static makes(id: SpellId): readonly Works['of'][] {
    const { lays, heaps } = HallLessons.all[id], harm = this.harm(id);
    const cold = substanceNames.filter(s => harm.includes(Coats.kinds[s].laid ?? '-'));
    return [...lays ? [lays] : [], ...cold, ...heaps ? ['heap' as const] : []];
  }
  private static uses(id: SpellId): readonly Works['of'][] {
    const { throws, strikes } = HallLessons.all[id], harm = [...this.harm(id), ...throws ? [Coats.thrown] : []];
    // What takes a thing away first has none of it left to set off.
    const coats = substanceNames.filter(s => harm.some(h => Coats.kinds[s].sets.includes(h))
      && !harm.some(h => Coats.kinds[s].lifts?.includes(h)));
    return [...coats, ...strikes ? ['heap' as const] : []];
  }
  static harm(id: SpellId): readonly string[] {
    const act = Content.abilities.find(a => a.id === id);
    return (act?.effects ?? []).flatMap(e => e.kind === 'damage' ? e.damageType ?? [] : []);
  }
  // Of one thing, the first of those one has that it works with.
  static of(id: SpellId, own: readonly SpellId[]): Works | undefined {
    for (const other of own) {
      if (other === id) { continue; }
      const makes = this.makes(id).find(s => this.uses(other).includes(s));
      if (makes) { return { with: other, of: makes, makes: true }; }
      const uses = this.uses(id).find(s => this.makes(other).includes(s));
      if (uses) { return { with: other, of: uses }; }
    }
    return undefined;
  }
  // Every two of those that one has of which one uses what the other makes, by the first thing that it is.
  // goes: the missile goes on from one to another, and so carries on what lies on them.
  static between(own: readonly SpellId[], goes = false): Join[] {
    return own.flatMap(from => own.flatMap((by): Join[] => {
      const of = from === by ? undefined : this.makes(from).find(m => this.uses(by).includes(m));
      const { lays } = HallLessons.all[from];
      return of ? [{ from, by, of }] : goes && lays && by === 'magic_missile' ? [{ from, by, of: lays, carries: true }] : [];
    }));
  }
  // A charm that has a missile go on from one to another has it carry on what lies on them.
  private static carries(charm: CharmName, spell: SpellId | undefined, own: readonly SpellId[]): Works | undefined {
    if (spell !== 'magic_missile' || (charm !== 'fork' && charm !== 'chain')) { return undefined; }
    const other = own.find(o => o !== spell && HallLessons.all[o].lays);
    return other && { with: other, of: HallLessons.all[other].lays as Substance, carries: true };
  }
  // Each of the things on offer, in their order.
  static offered({ spells, charm, slots = [] }: Pick<Offered, 'charm' | 'slots'> & { spells: readonly SpellId[] },
    own: readonly SpellId[]): Pick<Offered, 'works'> {
    const works = charm ? slots.map(({ spell }) => this.carries(charm, spell, own)) : spells.map(s => this.of(s, own));
    return works.some(Boolean) ? { works } : {};
  }
}
