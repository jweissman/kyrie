import { Canon } from '../canon/canon';
import { Counted } from '../counted';
import { Challenge } from './challenge';
import { CreatureVariants } from '../creature-variants';
import type { Draw } from './land/draw';

// One kind of a party: how many, at what level, and how it is called and meets a company.
export interface Member {
  species: string; count: number; level: number; label: string; role: string; temperament: string;
  // What it is always made of or descended from, drawn where its record does not say (a golem's material).
  variations?: string[];
}
// Who is met together: a first kind, and perhaps a second beside it (a hound pack with the ghoul it follows); one
// beyond what the place's danger would give is overwhelming, met rarely, and warns before it comes on.
export interface Party { members: Member[]; overwhelming?: boolean }
// Where a party is composed for: its habitats and danger, and what it may hold (see Parties.compose). written: the
// kinds its other rooms are written for, which one drawn in another's stead leaves to them.
export interface Place { habitats: readonly string[]; challenge: number; draw: Draw; most?: number; company?: number;
  without?: string[]; written?: string[]; fair?: boolean; living?: Living;
  // The least level any of them has (DeepDanger): fewer of them, or a kind that is worth less, and never one under it.
  least?: number }
// The kinds that live in some habitats, each with how common it is.
export type Living = readonly (readonly [string, number])[];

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
  static eligible(habitats: readonly string[]): Living {
    const kinds = this.kinds().map(id => [id, Canon.creature(id)] as const)
      .filter(([id, s]) => s.habitats?.some(h => habitats.includes(h)) && Canon.temperament(id) !== 'tame')
      .map(([id, s]) => [id, this.common(id, s.abundance)] as const);
    // A named breed has its own measured challenge. Never use the base's fallback for an unmeasured form.
    const named = new Set(habitats.flatMap(h => Canon.habitats[h]?.encounters ?? []));
    for (const [id] of kinds) { named.delete(id); }
    for (const id of named) {
      if (Challenge.measured(id) && Canon.temperament(id) !== 'tame') { kinds.push([id, 1]); }
    }
    return kinds;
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
  // The kind of a band, whatever breed it is of: a mound's zombie is a zombie, but a thing always made of something
  // (an elemental, a golem) is a kind for each it is made of; and a people by their calling.
  static kind(g: { species?: string; ancestry?: string; calling?: string; variations?: string[] }): string {
    if (!g.species) { return `${g.ancestry}/${g.calling}`; }
    const [base, ...of] = g.species.split('/'), made = CreatureVariants.structuralsFor(Canon.creature(base!));
    return [base!, ...[...of, ...g.variations ?? []].filter(v => made.includes(v))].join('/');
  }
  // Three beasts or more of a kind: small things, met quickly over (the world gate's swift).
  static swarm(g: { species?: string; count: number }): boolean {
    return g.count > 2 && !!g.species && Canon.creature(g.species).kind === 'animal';
  }
  // Orsino's budget was twice the room's challenge for a party of four; a company here is often one, a lone life and a
  // fellow or two, and the budget is that share of it (company, 4 if unsaid).
  static budget(challenge: number, company = 4): number { return 2 * challenge * company / 4; }
  // without: the kinds a place has already, whatever breed (Parties.kind). fair: none beyond the budget, and
  // none that lies in wait or falls on whoever comes in. living: the eligible kinds, where its caller has them.
  // One weaker than its kind's name says (Species.least) is drawn again without it: "the beloved lich" had stood on the
  // second level of s0's barrow, of the third level (OR-11694). Drawn again, not left out from the first, so that
  // where none came up the draw is as it was; and without the kinds written for the other rooms, so that those are as
  // they were too (hounds drawn in the lich's stead had sent off the skeletal ones, whose bones the shrine-keeper tells
  // of).
  static compose(at: Place): Party | undefined {
    const party = this.composed(at);
    const beyond = party?.members.filter(m => (Canon.creature(m.species).least ?? 0) > m.level) ?? [];
    return !beyond.length ? party
      : this.compose({ ...at, without: [...at.without ?? [], ...at.written ?? [], ...beyond.map(m => this.kind(m))] });
  }
  private static composed(at: Place): Party | undefined {
    const budget = this.budget(at.challenge, at.company), draw = at.draw;
    const kinds = (at.living ?? this.eligible(at.habitats)).filter(([species]) =>
      !at.without?.includes(this.kind({ species })) && !(at.fair && ['ambush', 'savage'].includes(Canon.temperament(species) ?? '')));
    const { least = 1 } = at, within = kinds.filter(([id]) => Challenge.of(id, least) <= budget);
    const beyond = kinds.filter(([id]) => Challenge.of(id, least) > budget && Challenge.of(id, least) <= budget * 4);
    if (!at.fair && beyond.length && draw.chance(this.overwhelming)) {
      return { members: [this.member(draw.weighted(beyond), 1, least)], overwhelming: true };
    }
    if (!within.length) { return undefined; }
    // One of a kind of which five can come to half of it, each as its share allows, leads: a smaller one drawn (three
    // bats had been a level's worst) comes beside such a one, or gives way to it.
    const worth = within.filter(([id]) => Challenge.of(id, Math.max(least, Math.ceil(budget / 5))) * 5 >= budget / 2);
    const small = draw.weighted(within), led = worth.length > 0 && worth.every(([id]) => id !== small);
    const smallKind = this.kind({ species: small });
    const leads = led ? worth.filter(([species]) => Challenge.of(species, least) <= budget * 2 / 3
      && this.kind({ species }) !== smallKind) : [];
    if (leads.length && Challenge.of(small, least) <= budget / 3) {
      return { members: [this.group(draw.weighted(leads), budget * 2 / 3, at),
        this.group(small, budget / 3, { ...at, most: 3 })] };
    }
    const first = led ? draw.weighted(worth) : small;
    const firstKind = first === small ? smallKind : this.kind({ species: first });
    const others = within.filter(([species]) => Challenge.of(species, least) <= budget / 3
      && this.kind({ species }) !== firstKind);
    // A second kind only beside a first that fits its two thirds (a glass golem takes the whole of a small budget).
    if (others.length && Challenge.of(first, least) <= budget * 2 / 3 && draw.chance(this.beside)) {
      const second = draw.weighted(others);
      return { members: [this.group(first, budget * 2 / 3, at), this.group(second, budget / 3, { ...at, most: 3 })] };
    }
    return { members: [this.group(first, budget, at)] };
  }
  // So many of a kind within a budget: Orsino's two to five (one of a kind met alone), fewer where each would be beyond
  // its share, each at the highest level its share allows.
  static group(kind: string, budget: number, at: Pick<Place, 'draw' | 'most' | 'company' | 'least'>): Member {
    const { least = 1 } = at;
    let n = Canon.creature(kind).alone ? 1 : Math.min(at.most ?? 5, 2 + at.draw.int(4));
    while (n > 1 && Challenge.of(kind, least) > budget / n) { n--; }
    // Each no higher than its share of the budget, as Orsino gave its members levels (a pair of bats is not of the
    // eighteenth level for being slight); one alone before a company up to two higher, having no other beside it.
    const share = budget / n, most = Math.max(least, Math.ceil(share)) + (n === 1 && (at.company ?? 4) > 1 ? 2 : 0);
    return this.member(kind, n, Math.max(least, Challenge.level(kind, share, most) ?? 1));
  }
  // One of a party: a composed kind (golem/glass) is its base with its variations, as an author would write it.
  static member(kind: string, count: number, level: number): Member {
    const [species, ...variations] = kind.split('/'), made = Canon.creature(kind), name = made.name.toLowerCase();
    const role = `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;
    // Keep fixed bodies intact: splitting a skeletal wolf here would make the room read it as a living wolf.
    const fixed = variations.some(v => CreatureVariants.stated(v));
    return { species: fixed ? kind : species!, count, level, label: `the ${count > 1 ? Counted.plural(name) : name}`, role,
      // One with no temper of its own defends where it lives; three beasts or more lose heart at the first to fall.
      temperament: Canon.temperament(kind) ?? (this.swarm({ species: species!, count }) ? 'wary' : 'defensive'),
      ...!fixed && variations.length ? { variations } : {} };
  }
}
