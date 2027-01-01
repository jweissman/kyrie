import type { Look } from '../figure/inks';
import type { Mesh } from '../figure/mesh';
import type { Played } from '../figure/played';
import type { Poses } from '../figure/poses';
import { Tailor } from '../figure/tailor';
import { BeastMade } from '../beasts/beast-made';
import { BeastPlayed } from '../beasts/beast-played';
import { Beasts } from '../beasts/beasts';
import type { Beast } from '../beasts/kinds';
import { Peoples, type Member } from '../beasts/peoples';
import { BeastRule } from '../beasts/rule';
import { FolkMesh } from './folk-mesh';
import { FolkPlayed, WainPlayed } from './folk-played';
import type { Sort } from './folk-types';
import told from './folk.json';
import { Wains } from './wains';
import type { Load, Work } from './works';

type Person = keyof typeof told.people;
interface Worn { looks: readonly Look[]; played: Played }

// How everybody and everything that goes about a town looks, for whoever draws a crowd (FigurePlayed): so many of each
// sort, no two alike, and each of them again with whatever they may carry.
export class FolkLooks {
  static readonly many = 8;
  // What they have with them, the first of them with nothing.
  private static readonly with = ['', 'basket', 'sack', 'yoke', 'broom', 'oars', 'jar', 'board'] as const;
  private static readonly held: Readonly<Partial<Record<Work, 'broom' | 'oars' | 'board'>>> = { sweeps: 'broom', rows: 'oars', writes: 'board' };
  // What lies in a basket; and wicker and sacking, in the colours that nobody of a town wears (FolkMesh).
  private static readonly goods = [[150, 62, 46], [182, 146, 70], [104, 126, 62], [196, 170, 128],
    [120, 84, 110]] as const;
  static of(sort: Sort): string { return `town ${sort}`; }
  static readonly names: readonly string[] = [...Object.keys(told.people), ...Object.keys(told.beasts)]
    .map(sort => `town ${sort}`).concat(Wains.names);
  // Which of the looks of their sort somebody has, by which of them they are and what they have with them.
  static who(n: number, bears?: Load, work?: Work): number {
    const has = bears ?? (work && this.held[work]) ?? '';
    return n % this.many * this.with.length + Math.max(0, this.with.indexOf(has as 'jar'));
  }
  static all(mesh: Mesh, poses: Poses): Record<string, Worn> {
    new FolkMesh(mesh, new Tailor(mesh));
    new Wains(mesh);
    const people = (Object.keys(told.people) as Person[]).map(sort => [this.of(sort),
      this.person(sort, poses)] as const);
    const beasts = Object.entries(told.beasts).map(([sort, { as, size, colours }]) => {
      const own = BeastRule.scaled(Beasts.all[as as keyof typeof Beasts.all], size), name = `town ${sort}`;
      const beast = { ...own, colours: { ...own.colours, ...colours } } as Beast,
        goes = BeastMade.into(mesh, name, beast);
      return [name, { looks: [BeastMade.look(name, beast.colours)],
        played: new BeastPlayed(poses, name, goes) }] as const;
    });
    const wains = Wains.names.map(name => [name,
      { looks: Wains.some(name), played: new WainPlayed(poses) }] as const);
    return Object.fromEntries<Worn>([...people, ...beasts, ...wains]);
  }
  private static person(sort: Person, poses: Poses): Worn {
    const { people, ...member } = told.people[sort] as Member & { people: string }, { goods } = this;
    const all = Array.from({ length: this.many }, (_, n) => Peoples.dressed(people, { ...member, n }));
    const looks = all.flatMap(({ look }, n) => this.with.map((has): Look => ({ ...look,
      parts: has ? [...look.parts, has] : look.parts,
        inks: { ...look.inks, ...sort !== 'guard' && { leather: [150, 120, 76],
        mail: goods[n % goods.length]!, shield: [150, 136, 108], helm: [172, 104, 66] } } })));
    return { looks, played: new FolkPlayed(poses, all[0]!.stance) };
  }
}
