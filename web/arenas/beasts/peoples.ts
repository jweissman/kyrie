import { ArenaFigure } from '../arena-figure';
import { Callings, type Dressed } from '../figure/callings';
import { Dyes, type DyeName } from '../figure/dyes';
import type { Face, Inks } from '../figure/inks';
import type { V } from '../figure/space';
import { Wardrobe } from '../figure/wardrobe';
import type { Two } from './kinds';
import told from './peoples.json';

// What a people is told by (peoples.json).
interface People { size: readonly [wide: number, tall: number]; skins: readonly V[]; hairs: readonly V[];
  parts: readonly string[]; some: readonly (readonly [part: string, one: number])[]; face: Face;
  dyes: readonly DyeName[]; robe?: true; bald?: true }
export type Arms = NonNullable<Two['holds']> | 'axe' | 'hammer';
// One of them: what they hold; whether they are a soldier, in leather or in rings, with a shield beside all but a
// spear; and which of them it is, by any number.
export interface Member { arms?: Arms; soldier?: boolean; n?: number }

// The peoples, on the body of the figure in the round, in its clothes and its hair (DR-714): a dwarf and a giant are
// made by its measures, and no two who stand side by side need be alike.
export class Peoples {
  private static readonly all = told.peoples as unknown as
    Readonly<Record<string, Partial<People> & { like?: string }>>;
  static readonly names: readonly string[] = Object.keys(Peoples.all);
  // What is held is carried as one of the things that the figure's own stances know, and that is then left out.
  private static readonly held: Readonly<Record<Arms, readonly [as: string, drawn: string, part: string]>> = {
    blade: ['longsword', 'sword', 'sword'], club: ['club', 'club', 'club'], axe: ['club', 'club', 'axe'],
    hammer: ['club', 'club', 'hammer'], spear: ['staff', 'staff', 'spear'], sling: ['', '', ''] };
  // Those who may be in a crowd, by the names that they go by there; and how many of each are made, no two alike.
  static readonly met = told.met as Readonly<Record<string, Omit<Member, 'n'> & { people: string }>>;
  static readonly many = 6;
  static crowd(name: string): readonly Dressed[] {
    const { people, ...member } = this.met[name]!;
    return Array.from({ length: this.many }, (_, n) => this.dressed(people, { ...member, n }));
  }
  // How tall and how wide one of them is in squares, as whoever stands there is told of (Stood).
  static room(name: string): { tall: number; wide: number } {
    const [wide, tall] = this.of(name).size;
    return { tall: ArenaFigure.tall * tall, wide: ArenaFigure.wide * wide };
  }
  static of(name: string): People {
    const { like, ...own } = this.all[name]!;
    return { ...like && this.of(like), ...own } as People;
  }
  private static one<T>(all: readonly T[], n: number): T { return all[n % all.length]!; }
  static dressed(name: string, { arms, soldier = false, n = 0 }: Member = {}): Dressed {
    const people = this.of(name), { face, size, robe, parts, some } = people;
    const [as, drawn, part] = this.held[arms ?? 'sling'];
    const on = { body: !soldier ? 'cloth' : n % 3 === 2 ? 'ring' : 'leather', weapon: as, feet: 'boots',
      shield: soldier && arms !== 'spear' && arms ? 'round_shield' : undefined };
    const calling = robe ? 'mage' : soldier ? 'warrior' : 'commoner';
    // A bald head has the shape of one with hair, in the colour of its skin.
    const { look, stance } = Callings.dressed(calling, on, this.inks(people, n));
    const worn = look.parts.filter(p => p !== drawn);
    const more = some.filter(([, one]) => n % one === one - 1).map(([p]) => p);
    const all = [...new Set([...worn, ...parts, ...more, part])].filter(Boolean);
    return { stance, look: { ...look, face, size, parts: all } };
  }
  // The colours of one of them.
  private static inks({ dyes, skins, hairs, robe, bald }: People, n: number): Partial<Inks> {
    const dye = this.one(dyes, n), hose = robe ? dye : this.one(dyes, n + 1);
    const { inks } = robe ? Wardrobe.robe(dye, 'linen') : Wardrobe.tunic(dye, 'gall', hose);
    const skin = this.one(skins, n), hair = bald ? skin : this.one(hairs, n + Math.floor(n / 3));
    return { ...inks, cloth: Dyes.vat(dye, n % 5 / 4), skin, hair };
  }
}
