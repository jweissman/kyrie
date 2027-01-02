import type { Family } from '../rules/spell-family';
import type { CharmName, SlotName } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import { HallArts } from './hall-arts';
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
      family: 'missile', slot: 'primary' },
    burning_hands: { name: 'Burning Hands', says: 'Flames at whoever comes close.',
      family: 'cone' },
    force_shield: { name: 'Shield', says: 'Stands up at a blow, and takes it.',
      family: 'ward' },
    flaming_sphere: { name: 'Flaming Sphere', says: 'A ball of fire rolls among them, and bursts.',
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
    ray_of_frost: { name: 'Ray of Frost', says: 'Chills the nearest. The third freezes them.',
      family: 'ray' },
    scorching_ray: { name: 'Scorching Ray', says: 'Burns whoever has the most life left.',
      family: 'ray' },
    acid_arrow: { name: 'Acid Arrow', says: 'Clings to the strongest, and eats at them.',
      family: 'missile' },
    grease: { name: 'Grease', says: 'Laid before them. They slide, and it burns.',
      family: 'field' },
    gust_of_wind: { name: 'Gust of Wind', says: 'Throws all before you far away.',
      family: 'cone' },
    shatter: { name: 'Shatter', says: 'Breaks the frozen. Shoves the rest.',
      family: 'ball' },
    lightning_bolt: { name: 'Lightning Bolt', says: 'Through a whole file, and back off stone.',
      family: 'ray' },
    ice_storm: { name: 'Ice Storm', says: 'Hail on the thickest of them, far off.',
      family: 'field' },
    cone_of_cold: { name: 'Cone of Cold', says: 'One great breath that all but freezes them.',
      family: 'cone' },
  };
  // By how each goes, as the list of the books' spells has it (data/catalog/spell-families.json).
  static family(id: SpellId): Family { return this.all[id].family; }
  // Which place each is made for.
  static slot(id: SpellId): SlotName {
    const { slot, family } = this.all[id];
    return slot ?? (family === 'ward' ? 'reaction' : family === 'servant' || family === 'change' ? 'aura' : 'area');
  }
  // What is offered even to one whose slots are all full, and then takes the place of the last of them.
  static readonly late: readonly SpellId[] = ['fireball', 'lightning_bolt', 'ice_storm', 'cone_of_cold'];
  // A mage has the lesser ones, which no level of the books teaches, from their school; here it is one of the choices.
  static readonly first: readonly SpellId[] = ['ray_of_frost'];
  // The missile is known from the beginning.
  static readonly ids = (Object.keys(this.all) as SpellId[]).filter(id => id !== 'magic_missile');
  // Any of them, and the missile.
  static has(id: string): id is SpellId { return id in this.all; }
  static is(id: string): id is SpellId { return (this.ids as readonly string[]).includes(id); }
  // The charms there are to be had, and what each does in a slot by itself and to each of the spells, as shortly.
  static readonly charms: Readonly<Partial<Record<CharmName, { name: string;
    named: Partial<Record<SlotName, string>>; alone: Partial<Record<SlotName, string>>;
    on: Partial<Record<SpellId, string>> }>>> = {
      fork: { name: 'Fork',
        named: { area: 'Two Likenesses', aura: 'Mirror Images', reaction: 'The Shared Blow' },
        alone: { area: 'Two likenesses run out, and draw them off.', aura: 'Mirror images stand about you, and deceive them.',
          reaction: 'Who stands nearest shares each blow with you.', signature: 'For a while two of you cast.' },
        on: { magic_missile: 'Each missile parts in two where it strikes.',
          burning_hands: 'Flames go out behind you too.',
          flaming_sphere: 'The ball parts in two where it strikes.', force_shield: 'A second shield stands behind you.',
          fireball: 'Two lesser balls, at two crowds.',
          ray_of_frost: 'Two thinner rays at once.', scorching_ray: 'Twice as many rays, each of half the heat.',
          acid_arrow: 'The acid spatters on to two more.', grease: 'Two lesser pools, side by side.',
          gust_of_wind: 'It blows out behind you too.', shatter: 'Two notes, at two places.',
          lightning_bolt: 'A second stroke, to the side.', ice_storm: 'Two lesser storms.',
          cone_of_cold: 'It goes out behind you too.' } },
    };
  // How the signature goes off, by the charm in its place, whatever spell stands there (HallSkins).
  static readonly signature: Readonly<Partial<Record<CharmName, { name: string; says: string }>>> = {
    echo: { name: 'And Again', says: 'It goes off once more, after the first.' },
    return: { name: 'The Drawing In', says: 'It draws them to you, and then goes off.' },
    linger: { name: 'The Lingering', says: 'It goes on about you for a while.' },
  };
  // The masteries that the hall has a way for, each of which takes away a limit.
  static readonly masteries: Readonly<Partial<Record<MasteryName, { name: string; says: string }>>> = {
    second: { name: 'Two in One Slot', says: 'Your area slot holds a second spell.' },
    third: { name: 'A Third Charm', says: 'Each spell has room for three charms.' },
    twice: { name: 'Held Twice', says: 'Your signature can be held twice.' },
  };
  private static readonly slots: Readonly<Record<SlotName, string>> = { primary: 'Primary', area: 'Area', aura: 'Aura',
    reaction: 'Reaction', signature: 'Signature' };
  // What stands over the places of a charm, and what is asked there: of the signature's own charms each is another, and
  // only the place is the same.
  static over({ charm }: Offered): { name: string; asks: string } | undefined {
    if (!charm) { return undefined; }
    return this.signature[charm] ? { name: 'Your Signature', asks: 'How does it go?' }
      : { name: this.charms[charm]!.name, asks: 'Where?' };
  }
  // What is offered, in words, each in the order it is taken by.
  static told({ spells, charm, slots = [], masteries, again }: Offered): Choice[] {
    if (masteries) { return masteries.map(m => ({ ...this.masteries[m]!, short: this.masteries[m]!.name })); }
    return charm ? slots.map(one => this.charmed(charm, one)) : spells.map(id => {
      const { name, says } = HallArts.is(id) ? HallArts.told(id, again) : this.all[id];
      return { name, says, short: name };
    });
  }
  private static charmed(charm: CharmName, { slot, spell, charm: own }: NonNullable<Offered['slots']>[number]): Choice {
    const at = this.slots[slot], sign = own && this.signature[own];
    if (sign) { return { ...sign, slot: at, short: sign.name }; }
    const of = this.charms[charm]!, name = spell ? this.all[spell].name : 'Yourself';
    return { slot: at, name, says: (spell ? of.on[spell] : of.alone[slot])!,
      short: `${of.name} ${spell ? `on ${name}` : `as ${at.toLowerCase()}`}` };
  }
}
