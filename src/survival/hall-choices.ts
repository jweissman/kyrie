import type { CharmName, SlotName } from '../rules/charms';
import { HallArts } from './hall-arts';
import { HallLessons } from './hall-lessons';
import { HallPlaces } from './hall-places';
import type { Offered } from './hall-types';

// One thing that can be chosen: where it goes, what stands there, what it does; and all of that shortly, for the end.
export interface Choice { slot?: string; name: string; says: string; short: string }

// What a level offers, in words (HallOffers): of a charm, by what it does in the place that it would go to.
export class HallChoices {
  private static readonly slots: Readonly<Record<SlotName, string>> = { primary: 'Primary', area: 'Area', aura: 'Aura',
    reaction: 'Reaction', signature: 'Signature' };
  // When what stands there goes off, as the page of one's things has it (BuildTold).
  private static readonly when: Readonly<Record<SlotName, string>> = { primary: 'as you go',
    area: 'every few seconds', aura: 'always about you', reaction: 'when you are struck', signature: 'when you let it go' };
  // What is offered, in words, each in the order it is taken by.
  static told({ spells, charm, slots = [], masteries, again }: Offered): Choice[] {
    if (masteries) { return masteries.map(m => HallLessons.masteries[m]!).map(m => ({ ...m, short: m.name })); }
    return [...charm ? slots.map(one => this.charmed(charm, one)) : [], ...spells.map(id => {
      const { name, says } = HallArts.is(id) ? HallArts.told(id, again) : HallLessons.all[id];
      return { name, says, short: name };
    })];
  }
  private static charmed(charm: CharmName, { slot, spell, charm: own }: NonNullable<Offered['slots']>[number]): Choice {
    const at = this.slots[slot], sign = own && !spell && slot === 'signature' && HallLessons.signature[own];
    if (sign) { return { ...sign, slot: at, short: sign.name }; }
    const of = HallLessons.charms[own ?? charm]!, name = spell ? HallLessons.all[spell].name : 'An empty place';
    return { slot: at, name, says: (spell ? HallPlaces.charm(spell, slot, own ?? charm) : of.alone[slot])!,
      short: spell ? `${of.name} on ${name}` : `${of.name}, ${this.when[slot]}` };
  }
}
