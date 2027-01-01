import { Dyes, type DyeName } from './dyes';
import type { Inks } from './inks';
import type { V } from './space';
import type { Left, Right } from './stances';

// What is drawn of a thing of the catalogue: the parts of the mesh that it puts on, those that it hides, its own
// colours, and how it changes the way its wearer goes (Stances). own: its name, for what the catalogue does not have.
export interface Worn { parts: readonly string[]; hides?: readonly string[]; inks?: Partial<Inks>; skirt?: true;
  right?: Right; left?: Left; own?: string }

// How each thing of the catalogue is drawn, by its id there. What is not here has no drawing yet, and the page says so.
// Plain clothing is cut otherwise for each calling (Callings), and so has no entry of its own.
export class Wardrobe {
  static robe(cloth: DyeName, trim: DyeName): Worn {
    return { parts: ['robe', 'hose', 'belt'], hides: ['trunk', 'legs'], skirt: true,
      inks: { cloth: Dyes.vat(cloth), trim: Dyes.vat(trim), hose: Dyes.vat(cloth) } };
  }
  static tunic(cloth: DyeName, trim: DyeName, hose: DyeName): Worn {
    return { parts: ['tunic', 'hose', 'belt'], hides: ['trunk', 'legs'],
      inks: { cloth: Dyes.vat(cloth), trim: Dyes.vat(trim), hose: Dyes.vat(hose) } };
  }
  // A coat over the tunic that is worn with it.
  private static coat(part: 'mail' | 'jerkin', colour: V): Worn {
    return { parts: [part, 'tunic', 'hose', 'girdle'], hides: ['trunk', 'legs', 'tunic.mid', 'tunic.under'],
      inks: part === 'mail' ? { mail: colour } : { leather: colour } };
  }
  private static cloak(cloak: DyeName): Worn { return { parts: ['cloak'], inks: { cloak: Dyes.vat(cloak) } }; }
  private static boots(shoe: V): Worn { return { parts: ['shafts', 'shoes'], hides: ['feet'], inks: { shoe } }; }
  private static staff(wood: V): Worn { return { parts: ['staff'], inks: { wood }, right: 'staff' }; }
  private static helm(helm: V, steel: V, own?: string): Worn { return { parts: ['helm'], inks: { helm, steel }, own }; }
  static readonly things: Readonly<Record<string, Worn>> = {
    robe_of_the_archmagi: Wardrobe.robe('linen', 'gold'), robe_of_elvenkind: Wardrobe.robe('green', 'linen'),
    robe_of_blending: Wardrobe.robe('grey', 'gall'),
    ring: Wardrobe.coat('mail', [96, 94, 92]), chainmail: Wardrobe.coat('mail', [124, 128, 132]),
    leather: Wardrobe.coat('jerkin', [98, 68, 44]), studded: Wardrobe.coat('jerkin', [70, 52, 40]),
    cloak: Wardrobe.cloak('walnut'), cloak_of_invisibility: Wardrobe.cloak('grey'),
      cloak_of_protection: Wardrobe.cloak('woad'),
    mantle_of_charisma: Wardrobe.cloak('scarlet'), cloak_of_displacement: Wardrobe.cloak('gall'),
    cloak_of_major_protection: Wardrobe.cloak('blue'), cloak_of_elvenkind: Wardrobe.cloak('green'),
    boots: Wardrobe.boots([78, 56, 40]), boots_of_swiftness: Wardrobe.boots([128, 98, 66]),
    boots_of_speed: Wardrobe.boots([112, 56, 44]), boots_of_levitation: Wardrobe.boots([84, 92, 108]),
    boots_of_elvenkind: Wardrobe.boots([118, 120, 112]), boots_of_striding_and_springing: Wardrobe.boots([92, 78, 50]),
    staff: Wardrobe.staff([118, 84, 54]), quarterstaff: Wardrobe.staff([142, 112, 74]),
      arcane_conduit: Wardrobe.staff([84, 76, 98]),
    club: { parts: ['club'], inks: { wood: [128, 96, 62] }, right: 'blade' },
    longsword: { parts: ['sword'], right: 'blade' }, broadsword: { parts: ['sword'], right: 'blade' },
    round_shield: { parts: ['shield'], left: 'shield' },
    crown_of_insight: { parts: ['crown'] }, dragonhelm: Wardrobe.helm([92, 54, 44], [150, 112, 64]),
    helm_of_intellect: Wardrobe.helm([150, 152, 158], [196, 158, 86]),
      helm_of_the_stars: Wardrobe.helm([62, 70, 96], [170, 174, 182]),
    aeon_stone: { parts: ['stones'] },
  };
  // What a calling has that the catalogue does not, each with its place.
  static readonly own: Readonly<Record<string, Worn & { place: string; own: string }>> = {
    hood: { place: 'head', own: 'Hood, up', parts: ['hood'], hides: ['hair'] },
    cowl: { place: 'head', own: 'Hood, down', parts: ['cowl'] },
    war_cloak: { place: 'back', own: 'Red cloak', parts: ['cloak'], inks: { cloak: [172, 24, 24] } },
    iron_helm: { ...Wardrobe.helm([126, 130, 134], [104, 106, 110]), place: 'head', own: 'Iron helm' },
  };
  static of(thing: string): Worn | undefined { return this.things[thing] ?? this.own[thing]; }
}
