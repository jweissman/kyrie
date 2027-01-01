import { Looks, type Face, type Inks, type Look } from './inks';
import type { Stance } from './stances';
import { Wardrobe, type Worn } from './wardrobe';

// How those of a calling are drawn before anything is changed: what they wear in each place, by the catalogue's names;
// how their plain clothing is cut; what is their own where a place is empty, as a mage's hat; and their colours.
interface Calling { wears: Readonly<Record<string, string>>; clothing: Worn; own?: Readonly<Record<string, Worn>>;
  inks?: Partial<Inks>; face?: Face }
export interface Dressed { look: Look; stance: Stance }

// The callings that have a drawing. The rest are named by the catalogue, and wait for theirs (OR-14191).
export class Callings {
  static readonly drawn: Readonly<Record<string, Calling>> = {
    commoner: { wears: { body: 'cloth', feet: 'boots' }, face: { slope: -0.9, brow: 0.3, eyes: 0.3 },
      clothing: Wardrobe.tunic([134, 112, 78], [102, 82, 54], [84, 76, 68]) },
    mage: { wears: { body: 'cloth', weapon: 'staff', feet: 'boots' },
      clothing: Wardrobe.robe([54, 66, 122], [176, 142, 80]),
      own: { head: { parts: ['hat'], inks: { hat: [46, 56, 104] } } },
      face: { slope: -0.3, nose: 0.5, chin: 0.4, jaw: -0.5 } },
  };
  // What of a calling's is in a place, and whether it has a drawing.
  static worn(calling: string, place: string, thing: string | undefined): Worn | undefined {
    const of = this.drawn[calling];
    return !thing ? of?.own?.[place] : thing === 'cloth' ? of?.clothing : Wardrobe.things[thing];
  }
  // Somebody of a calling, in what they have on: a thing to a place, by its name in the catalogue.
  static dressed(calling: string, on: Readonly<Record<string, string | undefined>>, inks: Partial<Inks> = {}): Dressed {
    const of = this.drawn[calling], own = Object.keys(of?.own ?? {});
    const all = [...new Set([...Object.keys(on), ...own])].flatMap(place => this.worn(calling, place, on[place]) ?? []);
    const hides = all.flatMap(w => w.hides ?? []), parts = [...Looks.bare, ...all.flatMap(w => w.parts)]
      .filter(p => !hides.includes(p));
    return { stance: `${all.some(w => w.skirt) ? 'skirt' : 'free'} ${all.some(w => w.staff) ? 'staff' : 'empty'}`,
      look: { parts, face: of?.face, inks: { ...Looks.plain, ...of?.inks,
        ...Object.assign({}, ...all.map(w => w.inks ?? {})) as Partial<Inks>, ...inks } } };
  }
}
