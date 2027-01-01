import type { SpellId } from './hall-types';

// The spells of the books that a hall has a way for, each to go off by itself from a slot (OR-14318): what a level is a
// choice of, where the books have a mage learn one (HallSelf.lessons). What each is called, and where one has to stand
// for it. They differ in that, and not by how much they do.
export class HallLessons {
  static readonly all: Readonly<Record<SpellId, { name: string; says: string }>> = {
    burning_hands: { name: 'Burning Hands', says: 'Flames go out before you, the way you go, on all within three squares.' },
    force_shield: { name: 'Shield', says: 'A disk of force stands between you and them, and turns blows aside.' },
    flaming_sphere: { name: 'Flaming Sphere', says: 'A ball of fire rolls about you, and burns whoever it rolls into.' },
    web: { name: 'Web', says: 'A web is spun behind you and stays there. It holds them, slows you, and burns.' },
    fireball: { name: 'Fireball', says: 'Fire is thrown into the thick of them, and bursts on all within four squares.' },
  };
  // What is offered even to one whose slots are all full, and then takes the place of the last of them.
  static readonly late: readonly SpellId[] = ['fireball'];
  static readonly ids = Object.keys(this.all) as SpellId[];
  static is(id: string): id is SpellId { return id in this.all; }
}
