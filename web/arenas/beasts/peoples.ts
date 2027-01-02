import { ArenaFigure } from '../arena-figure';
import { Callings, type Dressed } from '../figure/callings';
import { Dyes, type DyeName } from '../figure/dyes';
import type { Face, Inks } from '../figure/inks';
import type { V } from '../figure/space';
import type { Two } from './kinds';
import { Likenesses } from './likenesses';
import told from './peoples.json';

// How somebody is clad, of their people or of their trade: the first of them is as the first of each of these says.
interface Dress { parts: readonly string[]; dyes: readonly DyeName[]; hoses?: readonly DyeName[];
  trims?: readonly DyeName[]; coats?: readonly DyeName[]; hoods?: readonly DyeName[]; body?: 'leather' | 'ring';
  heads?: readonly string[]; metal?: V }
// What a people is told by (peoples.json).
interface People extends Dress { size: readonly [wide: number, tall: number]; skins: readonly V[];
  hairs: readonly V[]; some: readonly (readonly [part: string, one: number])[]; face: Face; robe?: true; bald?: true }
export type Arms = NonNullable<Two['holds']> | 'axe' | 'hammer' | 'pike';
// One of them: what they hold; whether they are a soldier, in leather or in rings, with a shield beside all but a
// spear; and which of them it is, by any number. What their trade says of their dress is heard before their people.
// robe: they go in a long one. shield: they have one whatever else they hold.
export interface Member extends Partial<Dress> { sitting?: string; build?: 'woman' | 'man';
  arms?: Arms; soldier?: boolean; n?: number; robe?: true; shield?: true }

// The peoples, on the body of the figure in the round, in its clothes and its hair (DR-714): a dwarf and a giant are
// made by its measures, and no two who stand side by side need be alike.
export class Peoples {
  private static readonly all = told.peoples as unknown as
    Readonly<Record<string, Partial<People> & { like?: string }>>;
  static readonly names: readonly string[] = Object.keys(Peoples.all);
  // What is held is carried as one of the things that the figure's own stances know, and that is then left out.
  private static readonly held: Readonly<Record<Arms, readonly [as: string, drawn: string, part: string]>> = {
    blade: ['longsword', 'sword', 'sword'], club: ['club', 'club', 'club'], axe: ['club', 'club', 'axe'],
    hammer: ['club', 'club', 'hammer'], spear: ['staff', 'staff', 'spear'],
    pike: ['staff', 'staff', 'pike'], sling: ['', '', ''], staff: ['staff', 'staff', ''], bow: ['', '', ''] };
  // Those who may be in a crowd, by the names that they go by there; and how many of each are made, no two alike.
  static readonly met = told.met as Readonly<Record<string, Omit<Member, 'n'> & { people: string }>>;
  static readonly many = 6;
  // bare: with nothing in their right hand, as one is who has thrown it.
  static crowd(name: string, bare = false): readonly Dressed[] {
    const { people, arms, ...member } = this.met[name]!;
    return Array.from({ length: this.many }, (_, n) =>
      this.dressed(people, { ...member, ...!bare && { arms }, n }));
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
  static dressed(name: string, member: Member = {}): Dressed {
    const portrait = name === 'human' && member.sitting ? Likenesses.find(member.sitting) : undefined;
    const { sitting, build, arms, soldier = false, n = 0, shield, parts: also = [], ...trade } =
      { ...portrait?.dress, ...member };
    const people: People = { ...this.of(name), ...trade }, { face, size, robe, parts, some, body, heads } = people;
    const [as, drawn, part] = this.held[arms ?? 'sling'], clad = soldier || trade.body;
    const on = { body: clad ? body ?? (n % 3 === 2 ? 'ring' : 'leather') : 'cloth', weapon: as, feet: 'boots',
      head: heads && this.one(heads, n),
      shield: shield ?? (soldier && arms !== 'spear' && arms) ? 'round_shield' : undefined };
    const calling = robe ? 'mage' : soldier ? 'warrior' : 'commoner';
    const { look, stance } = Callings.clad(calling, on, this.inks(people, n));
    const worn = look.parts.filter(p => p !== drawn && !(p === 'shield' && also.includes('great shield')));
    const form = portrait?.build ?? build;
    const woman = form === 'woman' || (!form && name === 'human' && (n % 6 === 2 || n % 6 === 4));
    const more = portrait ? ['portrait', ...portrait.hair] : woman ? []
      : some.filter(([, one]) => n % one === one - 1).map(([p]) => p);
    const all = [...new Set([...worn, ...parts, ...also, ...more, part])].filter(Boolean);
    if (portrait) {
      const cut = more.some(p => ['swept', 'scalp', 'coif'].includes(p));
      const onHead = all.filter(p => p !== 'head' && (!cut || p !== 'hair'));
      return { stance, look: Callings.human({ sitting, size, parts: onHead, build: portrait.build, face: portrait.face,
        inks: { ...look.inks, ...portrait.inks } }) };
    }
    const features = woman ? { jaw: -0.7, cheeks: 0.55, nose: -0.32, brow: 0.4, eyes: 0.2, ...face } : face;
    const base = { ...look, face: features, size, parts: all, build: woman ? 'woman' : 'man' } as const;
    return { stance, look: name === 'human' ? Callings.human(base) : base };
  }
  private static vat(all: readonly DyeName[], n: number): V { return Dyes.vat(this.one(all, n), n % 5 / 4); }
  // The colours of one of them. A bald head has the shape of one with hair, in the colour of its skin.
  private static inks({ dyes, hoses, trims = ['gall'], coats, hoods, skins, hairs, robe, bald, metal }: People,
    n: number): Partial<Inks> {
    const skin = this.one(skins, n), hair = bald ? skin : this.one(hairs, n + Math.floor(n / 3));
    const coat = coats && this.vat(coats, n), hood = hoods ?? dyes;
    return { cloth: this.vat(dyes, n), hose: robe ? this.vat(dyes, n) : this.vat(hoses ?? dyes, n + 1),
      trim: this.vat(robe ? ['linen'] : trims, n), hood: this.vat(hood, n), cloak: this.vat(hood, n + 2),
      shield: this.vat(dyes, n),
      skin, hair, lip: [skin[0] * 0.9, skin[1] * 0.66, skin[2] * 0.71], ...coat && { leather: coat, mail: coat },
      ...metal && { mail: metal.map(n => n * 0.62) as unknown as V, helm: metal, gold: metal } };
  }
}
