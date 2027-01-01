import type { CharmName, SlotName } from '../rules/charms';
import type { Shot } from '../rules/shots';
import type { Family } from '../rules/spell-family';
import type { Held } from './hall-held';
import { HallJoins } from './hall-joins';
import { HallLessons } from './hall-lessons';
import { partNames, type Part, type Term } from './hall-terms';
import type { SpellId } from './hall-types';

// One word of what a slot does: which part of it, by its name; the charm that it is there by, or that has changed it
// (set: one that was found, and is in the socket); how many there are of it, where more than one; and whether it is
// larger than it was made. lit: it is there, or is so, by what is offered.
export interface Word { part: Part; is: Term; by?: CharmName | 'set'; many?: number; large?: true;
  lit?: true }
// What each spell is of itself besides its harm, and what it lays or throws, which the rules have of it already.
interface Plain { carrier: Term<'carrier'>; way?: readonly Term<'way'>[]; does?: readonly Term<'load'>[];
  whom: Term<'whom'>; leaves?: Term<'leaves'> }

// What stands in a slot, as a sentence of a few parts (OR-14378, DR-740): when, from whom, what goes, which way, what
// it does, to whom, and what stays. When is the slot's, whatever the spell; the rest is the spell's; and each charm
// changes the part that it is grafted on, and is seen there.
export class HallSentence {
  private static readonly when: Readonly<Record<SlotName, Term<'when'>>> = { primary: 'often', area: 'timer',
    aura: 'always', reaction: 'struck', signature: 'signed' };
  private static readonly plain: Readonly<Record<SpellId, Plain>> = {
    magic_missile: { carrier: 'dart', way: ['after'], whom: 'nearest' },
    burning_hands: { carrier: 'cone', way: ['straight'], whom: 'ahead' },
    force_shield: { carrier: 'pane', does: ['stops'], whom: 'striker' },
    flaming_sphere: { carrier: 'ball', way: ['rolls'], whom: 'met' },
    web: { carrier: 'web', does: ['hold'], whom: 'follows', leaves: 'webs' },
    fireball: { carrier: 'ball', way: ['thrown'], whom: 'thickest' },
    invulnerability: { carrier: 'globe', does: ['hex'], whom: 'about' },
    protection_from_arrows: { carrier: 'pane', does: ['shafts'], whom: 'about' },
    ray_of_frost: { carrier: 'ray', way: ['straight'], whom: 'nearest' },
    scorching_ray: { carrier: 'ray', way: ['straight'], whom: 'strongest' },
    acid_arrow: { carrier: 'dart', way: ['after'], whom: 'strongest' },
    grease: { carrier: 'pool', way: ['thrown'], does: ['slip'], whom: 'met', leaves: 'grease' },
    gust_of_wind: { carrier: 'cone', way: ['straight'], whom: 'ahead' },
    shatter: { carrier: 'note', way: ['thrown'], does: ['sonic'], whom: 'thickest' },
    lightning_bolt: { carrier: 'stroke', way: ['through', 'stone'], whom: 'line' },
    ice_storm: { carrier: 'hail', way: ['thrown'], whom: 'thickest', leaves: 'hailing' },
    cone_of_cold: { carrier: 'cone', way: ['straight'], whom: 'ahead' },
  };
  // The kinds of harm of the rules, as they are told.
  static readonly harms: Readonly<Record<string, Term<'load'>>> = { fire: 'fire', cold: 'cold', force: 'force',
    acid: 'acid', electric: 'lightning', sonic: 'sonic', bludgeoning: 'blunt' };
  private static load(spell: SpellId): Term<'load'>[] {
    const { throws } = HallLessons.all[spell], { does = [] } = this.plain[spell];
    const lays = HallJoins.makes(spell).filter(of => of !== 'heap');
    return [...does, ...HallJoins.harm(spell).map(h => this.harms[h]!), ...throws ? ['push' as const] : [], ...lays];
  }
  static of({ slot, spell, alone, charms, many }: Held, set?: Shot): Word[] {
    const when: Word = { part: 'when', is: this.when[slot] };
    if (slot === 'signature') { return this.signature(many, alone); }
    if (!spell) { return alone ? [when, ...this.alone(slot, alone)] : [when]; }
    const { carrier, way = [], whom, leaves } = this.plain[spell];
    const all: Word[] = [when, { part: 'carrier', is: carrier, ...many > 1 && { many } },
      ...way.map((is): Word => ({ part: 'way', is })),
      ...spell === 'flaming_sphere' && slot === 'aura' ? [{ part: 'way', is: 'circles' } as const] : [],
      ...this.load(spell).map((is): Word => ({ part: 'load', is })), { part: 'whom', is: whom },
      ...leaves ? [{ part: 'leaves', is: leaves } as const] : [], ...this.set(set)];
    for (const charm of charms) { this.grafts(spell, charm, all); }
    return this.ordered(all);
  }
  // The sentence as it would be, with whatever of it is not in the one that there is.
  static after(was: readonly Word[], then: readonly Word[]): Word[] {
    const had = was.map(w => JSON.stringify(w));
    return then.map(w => {
      const at = had.indexOf(JSON.stringify(w));
      if (at < 0) { return { ...w, lit: true }; }
      had.splice(at, 1);
      return w;
    });
  }
  private static ordered(all: readonly Word[]): Word[] {
    return partNames.flatMap(part => all.filter(w => w.part === part));
  }
  // A charm that was found, by what it gives each shot.
  private static set({ back, through, springs }: Shot = {}): Word[] {
    return [...back ? [{ part: 'load', is: 'push', by: 'set' } as const] : [],
      ...through ? [{ part: 'way', is: 'through', by: 'set' } as const] : [],
      ...springs ? [{ part: 'way', is: 'leaps', by: 'set' } as const] : []];
  }
  private static signature(many: number, by?: CharmName): Word[] {
    return this.ordered([{ part: 'when', is: 'signed' }, { part: 'carrier', is: 'dart', many },
      { part: 'way', is: 'round' }, { part: 'way', is: 'through' }, { part: 'load', is: 'force' },
      { part: 'load', is: 'push' }, { part: 'whom', is: 'about' },
      ...by === 'echo' ? [{ part: 'when', is: 'again', by } as const] : [],
      ...by === 'fork' ? [{ part: 'source', is: 'double', by } as const] : []]);
  }
  private static alone(slot: SlotName, by: CharmName): Word[] {
    return [{ part: 'source', is: 'likeness', by }, { part: 'load', is: slot === 'area' ? 'lures' : 'bears' },
      { part: 'whom', is: slot === 'reaction' ? 'striker' : 'about' }];
  }
  // The part that a charm changes, by the family of the spell, as the rules have it change that (Charms).
  private static grafts(spell: SpellId, by: CharmName, all: Word[]): void {
    const family = HallLessons.family(spell), carrier = all.find(w => w.part === 'carrier')!;
    const plainly = this.changed[by];
    if (by === 'fork') { this.forks(family, all); return; }
    if (by === 'return') { this.returns(spell, all); return; }
    if (by === 'widen') { Object.assign(carrier, { large: true, by }); return; }
    if (by === 'echo' && family === 'ward') { all.push({ part: 'load', is: 'lets', by }); return; }
    if (by === 'echo' && family === 'field') { all.push({ part: 'leaves', is: 'longer', by }); return; }
    if (plainly) { all.push({ ...plainly, by }); }
  }
  private static readonly changed: Readonly<Partial<Record<CharmName, Pick<Word, 'part' | 'is'>>>> = {
    echo: { part: 'when', is: 'again' }, chain: { part: 'way', is: 'leaps' }, delay: { part: 'when', is: 'later' },
    linger: { part: 'leaves', is: 'longer' }, mirror: { part: 'way', is: 'behind' } };
  // Whatever goes at somebody parts as it comes to them, and what has a side has another; all else is two.
  private static forks(family: Family, all: Word[]): void {
    const by = 'fork';
    if (family === 'missile' || family === 'servant') { all.push({ part: 'way', is: 'parts', by }); return; }
    if (family === 'cone' || family === 'ward') { all.push({ part: 'way', is: 'behind', by }); }
    Object.assign(all.find(w => w.part === 'carrier')!, { by });
  }
  // It gives a blow back, comes back itself, or draws them in where it threw them out.
  private static returns(spell: SpellId, all: Word[]): void {
    const by = 'return', push = all.find(w => w.is === 'push');
    if (HallLessons.family(spell) === 'ward') { all.push({ part: 'load', is: 'given', by }); return; }
    if (push) { Object.assign(push, { is: 'pull', by }); return; }
    all.push({ part: 'way', is: 'back', by });
  }
}
