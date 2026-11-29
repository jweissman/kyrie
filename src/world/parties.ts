import { Canon } from '../canon/canon';
import { Counted } from '../counted';
import { Challenge } from './challenge';
import { CreatureVariants } from '../creature-variants';
import { Draw } from './land/draw';
import type { DeemValue } from 'deem';
import type { Species } from '../rules/catalog-schema';

// One kind of a party: how many, at what level, and how it is called and meets a company.
export interface Member {
  species: string; count: number; level: number; label: string; role: string; temperament: string;
  // What it is always made of or descended from, drawn where its record does not say (a golem's material).
  variations?: string[];
}
// Who is met together: a first kind, and perhaps a second beside it (a hound pack with the ghoul it follows); one
// beyond what the place's danger would give is overwhelming, met rarely, and warns before it comes on.
export interface Party { members: Member[]; overwhelming?: boolean }

// What composes an encounter from the canon (the owner, 6 November: the restored bestiary met in ordinary generated
// places), as Orsino composed its parties: a budget of twice the place's challenge, spent on its members, two to five
// of them, each at the highest level its share allows; a second kind beside the first one time in three, with a third
// of the budget. The kinds are those whose records say they live in the place's habitats, by how common they are,
// drawn by that, and within the budget by their measured challenge (src/world/challenge.ts); one time in twelve the
// draw is of a kind beyond it (up to four times the budget), alone: the OSR's rare danger to be gone round, never
// scaled down to the company. Nothing here names a kind: a record with its habitats and abundance takes part.
export class Parties {
  static readonly overwhelming = 1 / 12;
  static readonly beside = 1 / 3;
  // The kinds whose records say they live in any of these habitats, by how common they are (one that does not say, as
  // common as any): none tame, none a device, none met only with what it requires (an elemental, but not the
  // elemental bare).
  static eligible(habitats: readonly string[]): [string, number][] {
    return this.kinds().map(id => [id, Canon.creature(id)] as const)
      .filter(([id, s]) => s.habitats?.some(h => habitats.includes(h)) && Canon.temperament(id) !== 'tame')
      .map(([id, s]) => [id, this.common(id, s.abundance)]);
  }
  // How common a kind is: its own record's say, or a composed kind's variation's; else its base's, shared among all it
  // can be of (a golem is no commoner for having eleven materials).
  private static common(id: string, abundance?: number): number {
    const [base, ...ids] = id.split('/');
    if (!ids.length) { return abundance ?? 1; }
    const own = ids.map(v => CreatureVariants.variations[v]?.abundance).find(a => a !== undefined);
    return own ?? (Canon.creature(base!).abundance ?? 1)
      / CreatureVariants.structuralsFor(Canon.creature(base!)).length;
  }
  // Every kind there is to meet: each record, and a base that is always of something (an elemental of an element, a
  // golem of a material, a dragon of a lineage) as each of the things it can be of (golem/glass), so that a variation
  // written into variations.json is met with nothing else to write; never such a base bare.
  static kinds(): string[] {
    // The catalog's own kinds, never a module's (a circus's dancing bear, installed as its module loads, belongs to the
    // world that wrote it: drawn into another, it is a kind that world does not have).
    return Canon.catalogued.flatMap(id => {
      const species = Canon.creature(id), of = CreatureVariants.structuralsFor(species);
      return of.length ? of.map(v => `${id}/${v}`) : CreatureVariants.wantingSpecies(species) ? [] : [id];
    });
  }
  // Orsino's budget was twice the room's challenge for a party of four; a company here is often one, a lone life and a
  // fellow or two, and the budget is that share of it (company, 4 if unsaid).
  // depth: how deep it is met (the deep's level), where the variations of challenge are laid by their hints on the
  // kinds drawn (a greater wolf of the second level), each spending the budget as what it makes.
  static compose(at: { habitats: readonly string[]; challenge: number; draw: Draw; most?: number; company?: number;
    depth?: number }): Party | undefined {
    const budget = 2 * at.challenge * (at.company ?? 4) / 4, kinds = this.eligible(at.habitats), draw = at.draw;
    const within = kinds.filter(([id]) => Challenge.of(id) <= budget);
    const beyond = kinds.filter(([id]) => Challenge.of(id) > budget && Challenge.of(id) <= budget * 4);
    if (beyond.length && draw.chance(this.overwhelming)) {
      return { members: [this.member(draw.weighted(beyond), 1, 1)], overwhelming: true };
    }
    if (!within.length) { return undefined; }
    const first = draw.weighted(within);
    const others = within.filter(([id]) => id !== first && Challenge.of(id) <= budget / 3);
    // A second kind only beside a first that fits its two thirds (a glass golem takes the whole of a small budget).
    if (others.length && Challenge.of(first) <= budget * 2 / 3 && draw.chance(this.beside)) {
      const second = draw.weighted(others);
      return { members: [this.group(first, budget * 2 / 3, at), this.group(second, budget / 3, { ...at, most: 3 })] };
    }
    return { members: [this.group(first, budget, at)] };
  }
  // So many of a kind within a budget: Orsino's two to five (one of a kind met alone), fewer where each would be beyond
  // its share, each at the highest level its share allows.
  static group(drawn: string, budget: number,
    at: { draw: Draw; most?: number; depth?: number; habitats?: readonly string[] }): Member {
    const kind = this.challenged(drawn, budget, at);
    let n = Canon.creature(kind).alone ? 1 : Math.min(at.most ?? 5, 2 + at.draw.int(4));
    while (n > 1 && Challenge.of(kind) > budget / n) { n--; }
    // Each no higher than its share of the budget, as Orsino gave its members levels (a pair of bats is not of the
    // eighteenth level for being slight).
    const share = budget / n;
    return this.member(kind, n, Challenge.level(kind, share, Math.max(1, Math.ceil(share))) ?? 1);
  }
  // A kind drawn with the variations of challenge its hints lay where it is met, at a depth (wolf/greater), if one of
  // it is still within the budget; else as it was drawn.
  private static challenged(kind: string, budget: number, at: { draw: Draw; depth?: number;
    habitats?: readonly string[] }): string {
    if (at.depth === undefined) { return kind; }
    const made = Canon.creature(kind), where = { habitat: at.habitats?.[0] ?? 'cave', climate: 'temperate',
      depth: at.depth };
    // Nothing drawn where nothing could be laid (the first level): what is drawn there is as it was.
    if (!this.laid(made, where, () => 0).length) { return kind; }
    const draw = new Draw(`${kind}:challenge:${at.draw.next()}`);
    const laid = this.laid(made, where, () => draw.next());
    const varied = laid.length ? `${kind}/${laid.join('/')}` : kind;
    return Challenge.of(varied) <= budget ? varied : kind;
  }
  private static laid(made: Species, where: Record<string, DeemValue>, chance: () => number): string[] {
    return CreatureVariants.fittingFor(made, where, chance, true)
      .filter(v => CreatureVariants.variations[v]!.challenge);
  }
  // One of a party: a composed kind (golem/glass) is its base with its variations, as an author would write it.
  static member(kind: string, count: number, level: number): Member {
    const [species, ...variations] = kind.split('/'), made = Canon.creature(kind), name = made.name.toLowerCase();
    const role = `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;
    return { species: species!, count, level, label: `the ${count > 1 ? Counted.plural(name) : name}`, role,
      // One with no temper of its own (a snake, a beetle) defends where it lives, and does not go looking for anyone.
      temperament: Canon.temperament(kind) ?? 'defensive', ...variations.length ? { variations } : {} };
  }
}
