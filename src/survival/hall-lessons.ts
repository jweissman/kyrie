import type { Family } from '../rules/spell-family';
import type { CharmName, SlotName } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import type { Offered, SpellId } from './hall-types';

// One thing that can be chosen: where it goes, what stands there, what it does; and all of that shortly, for the end.
export interface Choice { slot?: string; name: string; says: string; short: string }

// The spells of the books that a hall has a way for (OR-14318), each in a slot: what a level is a choice of, where the
// books have a mage learn one (HallSelf.lessons). What each is called, and what it does, in eight words at the most.
// They differ in where one has to stand for them, and not by how much they do.
export class HallLessons {
  static readonly all: Readonly<Record<SpellId, { name: string; says: string; family: Family;
    slot?: SlotName }>> = {
    magic_missile: { name: 'Magic Missile', says: 'Goes after the nearest.',
      family: 'missile' },
    burning_hands: { name: 'Burning Hands', says: 'Flames at whoever comes close.',
      family: 'cone' },
    force_shield: { name: 'Shield', says: 'Stands up at a blow, and takes it.',
      family: 'ward' },
    flaming_sphere: { name: 'Flaming Sphere', says: 'A ball of fire rolls the way you go.',
      family: 'servant' },
    web: { name: 'Web', says: 'Spun behind you. It holds them, and burns.',
      family: 'field' },
    fireball: { name: 'Fireball', says: 'Bursts in the thickest of them.',
      family: 'ball' },
    // It is there the whole while, and so it does not stand where an answer to a blow does.
    invulnerability: { name: 'Globe of Invulnerability', says: 'Spells die on it. People walk through it.',
      family: 'ward', slot: 'aura' },
    protection_from_arrows: { name: 'Protection from Arrows', says: 'Shafts and stones stop in the air, and drop.',
      family: 'ward', slot: 'aura' },
    mirror_image: { name: 'Mirror Image', says: 'Goes as in a glass. It draws them, and casts.',
      family: 'change' },
    mages_sword: { name: "Mage's Sword", says: 'Goes by itself for the greatest of them.',
      family: 'servant' },
    resilient_sphere: { name: 'Resilient Sphere', says: 'Shuts the greatest in a ball. Run at it.',
      family: 'field' },
  };
  // By how each goes, as the list of the books' spells has it (data/catalog/spell-families.json).
  static family(id: SpellId): Family { return this.all[id].family; }
  // What is offered even to one whose slots are all full, and then takes the place of the last of them.
  static readonly late: readonly SpellId[] = ['fireball', 'resilient_sphere', 'mages_sword'];
  // The missile is known from the beginning.
  static readonly ids = (Object.keys(this.all) as SpellId[]).filter(id => id !== 'magic_missile');
  static is(id: string): id is SpellId { return (this.ids as readonly string[]).includes(id); }
  // The charms there are to be had, and what each does in a slot by itself and to each of the spells, as shortly.
  static readonly charms: Readonly<Partial<Record<CharmName, { name: string; alone: Partial<Record<SlotName, string>>;
    on: Partial<Record<SpellId, string>> }>>> = {
      fork: { name: 'Fork',
        alone: { area: 'Two likenesses run out, and draw them off.', aura: 'Mirror images stand about you.',
          reaction: 'Who stands nearest shares each blow with you.', signature: 'For a while two of you cast.' },
        on: { magic_missile: 'Each missile parts in two where it strikes.', burning_hands: 'Flames go out behind you too.',
          flaming_sphere: 'The ball parts in two where it strikes.', force_shield: 'A second shield stands behind you.',
          fireball: 'Two lesser balls, at two crowds.' } },
    };
  // The masteries that the hall has a way for, each of which takes away a limit.
  static readonly masteries: Readonly<Partial<Record<MasteryName, { name: string; says: string }>>> = {
    second: { name: 'Two in One Slot', says: 'Your area slot holds a second spell.' },
    third: { name: 'A Third Charm', says: 'Each spell has room for three charms.' },
    twice: { name: 'Held Twice', says: 'Your signature can be held twice.' },
  };
  private static readonly slots: Readonly<Record<SlotName, string>> = { primary: 'Primary', area: 'Area', aura: 'Aura',
    reaction: 'Reaction', signature: 'Signature' };
  // What is offered, in words, each in the order it is taken by.
  static told({ spells, charm, slots = [], masteries }: Offered): Choice[] {
    if (masteries) { return masteries.map(m => ({ ...this.masteries[m]!, short: this.masteries[m]!.name })); }
    const of = charm && this.charms[charm];
    return of ? slots.map(({ slot, spell }) => {
      const at = this.slots[slot], name = spell ? this.all[spell].name : 'Yourself';
      return { slot: at, name, says: (spell ? of.on[spell] : of.alone[slot])!,
        short: `${of.name} ${spell ? `on ${name}` : `as ${at.toLowerCase()}`}` };
    }) : spells.map(id => ({ ...this.all[id], short: this.all[id].name }));
  }
}
