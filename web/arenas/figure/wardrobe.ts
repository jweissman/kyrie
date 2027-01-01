import type { Inks } from './inks';
import type { V } from './space';

// What is drawn of a thing of the catalogue: the parts of the mesh that it puts on, those of the body that it hides,
// its own colours, and how it changes the way its wearer goes (Stances).
export interface Worn { parts: readonly string[]; hides?: readonly string[]; inks?: Partial<Inks>; skirt?: true;
  staff?: true }

// How each thing of the catalogue is drawn, by its id there. What is not here has no drawing yet, and the page says so.
// Plain clothing is cut otherwise for each calling (Callings), and so has no entry of its own.
export class Wardrobe {
  static robe(cloth: V, trim: V): Worn {
    return { parts: ['robe', 'belt'], hides: ['trunk', 'legs', 'shafts'], inks: { cloth, trim }, skirt: true };
  }
  static tunic(cloth: V, trim: V, hose: V): Worn {
    return { parts: ['tunic', 'hose', 'belt'], hides: ['trunk', 'legs'], inks: { cloth, trim, hose } };
  }
  private static cloak(cloak: V): Worn { return { parts: ['cloak'], inks: { cloak } }; }
  private static boots(shoe: V): Worn { return { parts: ['shafts', 'shoes'], hides: ['feet'], inks: { shoe } }; }
  private static staff(wood: V): Worn { return { parts: ['staff'], inks: { wood }, staff: true }; }
  static readonly things: Readonly<Record<string, Worn>> = {
    robe_of_the_archmagi: Wardrobe.robe([196, 190, 176], [188, 148, 72]),
    robe_of_elvenkind: Wardrobe.robe([88, 104, 84], [150, 156, 132]),
    robe_of_blending: Wardrobe.robe([104, 98, 90], [84, 78, 72]),
    cloak: Wardrobe.cloak([96, 66, 46]), cloak_of_invisibility: Wardrobe.cloak([112, 122, 134]),
    cloak_of_protection: Wardrobe.cloak([62, 78, 116]), mantle_of_charisma: Wardrobe.cloak([126, 44, 62]),
    cloak_of_displacement: Wardrobe.cloak([44, 42, 62]), cloak_of_major_protection: Wardrobe.cloak([44, 56, 94]),
    cloak_of_elvenkind: Wardrobe.cloak([92, 106, 90]),
    boots: Wardrobe.boots([78, 56, 40]), boots_of_swiftness: Wardrobe.boots([138, 104, 68]),
    boots_of_speed: Wardrobe.boots([122, 54, 44]), boots_of_levitation: Wardrobe.boots([78, 92, 122]),
    boots_of_elvenkind: Wardrobe.boots([118, 122, 116]), boots_of_striding_and_springing: Wardrobe.boots([92, 78, 46]),
    staff: Wardrobe.staff([118, 84, 54]), quarterstaff: Wardrobe.staff([142, 112, 74]),
    arcane_conduit: Wardrobe.staff([84, 74, 112]),
  };
}
