import type { Family } from '../rules/spell-family';
import type { CharmName, SlotName } from '../rules/charms';
import type { MasteryName } from '../rules/masteries';
import type { SpellId } from './hall-types';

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
  static readonly own: SpellId = 'magic_missile';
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
          reaction: 'Who stands nearest shares each blow with you.' },
        on: { magic_missile: 'Each missile parts in two where it strikes.',
          burning_hands: 'Flames go out behind you too.',
          flaming_sphere: 'The ball parts in two where it strikes.', force_shield: 'A second shield stands behind you.',
          fireball: 'Two lesser balls, at two crowds.',
          ray_of_frost: 'Two thinner rays at once.', scorching_ray: 'Twice as many rays, each half as hot.',
          acid_arrow: 'The acid spatters on to two more.', grease: 'Two lesser pools, side by side.',
          gust_of_wind: 'It blows out behind you too.', shatter: 'Two notes, at two places.',
          lightning_bolt: 'A second stroke, to the side.', ice_storm: 'Two lesser storms.',
          cone_of_cold: 'It goes out behind you too.', web: 'Two lesser webs, at two crowds.' } },
      // What a ward has taken, or what is in a web, is not done with.
      echo: { name: 'Echo', named: {}, alone: {},
        on: { force_shield: 'As it falls, what it took bursts out.', web: 'Soon it takes fire, with them in it.',
          invulnerability: 'Every third one throws all near you back.',
          protection_from_arrows: 'Every third one throws all near you back.' } },
      return: { name: 'Return', named: {}, alone: {},
        on: { force_shield: 'Each blow goes back to whoever struck it.', web: 'It draws in whoever is near it.',
          invulnerability: 'Each spell flies back at whoever cast it.',
          protection_from_arrows: 'Each flies back at whoever shot it.' } },
      chain: { name: 'Chain', named: {}, alone: {},
        on: { magic_missile: 'Each springs on to the next of them.', flaming_sphere: 'Once it bursts, another goes for more.',
          fireball: 'Then it bursts on the next crowd.', ray_of_frost: 'It springs on, from each to the next.',
          scorching_ray: 'The heat springs on to the next.', acid_arrow: 'The acid springs on to the next.' } },
      linger: { name: 'Linger', named: {}, alone: {},
        on: { magic_missile: 'It stays where it struck, and stings.', burning_hands: 'The flames are held for longer.',
          force_shield: 'It stands up for longer.', flaming_sphere: 'The fire that it leaves burns on.',
          grease: 'The pool lies there for longer.', ice_storm: 'The hail goes on falling there.' } },
      widen: { name: 'Widen', named: {}, alone: {},
        on: { magic_missile: 'It bursts on whoever stands close by.', burning_hands: 'The flames go out further.',
          flaming_sphere: 'A greater ball, and a greater burst.', fireball: 'A greater burst.', grease: 'A wider pool.',
          gust_of_wind: 'It blows on them from further off.', shatter: 'It shakes more of them.',
          ice_storm: 'A wider storm.', cone_of_cold: 'The breath goes out further.' } },
    };
  // How the signature goes off, by the charm in its place, whatever spell stands there (HallSkins).
  static readonly signature: Readonly<Partial<Record<CharmName, { name: string; says: string }>>> = {
    echo: { name: 'And Again', says: 'It goes off once more, after the first.' },
    return: { name: 'The Drawing In', says: 'It draws them to you, and then goes off.' },
    linger: { name: 'The Lingering', says: 'It goes on about you for a while.' },
    fork: { name: 'Two of You', says: 'For a while two of you cast.' },
  };
  // The masteries that the hall has a way for, each of which takes away a limit.
  static readonly masteries: Readonly<Partial<Record<MasteryName, { name: string; says: string }>>> = {
    second: { name: 'Two at a Time', says: 'Every few seconds, a second spell goes off too.' },
    third: { name: 'One Charm More', says: 'Each spell has room for one charm more.' },
    twice: { name: 'Held Twice', says: 'Your signature can be held twice.' },
  };
}
