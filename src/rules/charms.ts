import { Masteries, type MasteryName } from './masteries';
import { Signatures, type SignatureName } from './signatures';
import type { Family } from './spell-family';
import { Virtues, type VirtueName } from './virtues';

// A slot says when, and nothing else (DR-727): often, by itself; by a timer; all the while; when its condition is met;
// and when one says so. It holds a spell, a thing's power, or a charm alone.
export const slotNames = ['primary', 'area', 'aura', 'reaction', 'signature'] as const;
export type SlotName = typeof slotNames[number];

// What a casting does when it first comes to somebody, and then with what is left of it: it parts, into so many that
// go on to as many others; or it springs on, from one to the next, so many times.
export interface Step { does: 'parts' | 'springs'; many: number }
// A casting, in the same few parts whatever the spell is (OR-14338). many: how many go off at once, and spread: over
// how much of a turn. on: what it does when it meets somebody, in order. path: whether it comes back. when: how many
// seconds it waits; again: how many times it goes off once more. stays: for how many seconds something of it is left
// where it ended. large: how many times its size it is. force: how much of what the spell does each of these does,
// which copies share between them.
export interface Cast { many: number; spread: number; on: readonly Step[]; path: 'plain' | 'returns'; when: number;
  again: number; stays: number; large: number; force: number }

export const charmNames = ['fork', 'echo', 'chain', 'return', 'linger', 'mirror', 'widen', 'delay'] as const;
export type CharmName = typeof charmNames[number];
type Change = (this: void, cast: Cast) => Cast;
// What a creature has of them: one alone in a slot, and those grafted on each of its spells, which stay there; and the
// limits that it has outgrown (Masteries), the virtues that it leans by (Virtues), and its signature, once it has chosen one
// (Signatures).
export interface Charmed { slots?: Partial<Record<SlotName, CharmName>>; grafts?: Record<string, CharmName[]>;
  masteries?: MasteryName[]; virtues?: VirtueName[]; signature?: SignatureName }

// What a charm does to a casting (DR-726, DR-727): one change of its parts for every family of spell, and here and
// there one of its own for a family, which goes before it. So a new charm is good for every spell there is, and a new
// spell for every charm. Two on one spell are done in the order that they were grafted in.
export class Charms {
  // How many a spell has room for.
  static readonly places = 2;
  // A copy of a copy is weaker, and beneath this nothing comes of it, so that none goes on for ever.
  static readonly least = 1 / 16;
  // The most there may be of each part, whatever is grafted.
  private static readonly most = { many: 4, again: 2, stays: 8, large: 2.25, when: 3, steps: 4 } as const;
  static readonly plain: Cast = { many: 1, spread: 0, on: [], path: 'plain', when: 0, again: 0, stays: 0, large: 1,
    force: 1 };
  // What each does to any casting at all.
  private static plainly(charm: CharmName, c: Cast): Cast {
    switch (charm) {
      case 'fork': return Charms.forks(c, 0.9);
      case 'echo': return { ...c, again: c.again + 1 };
      case 'chain': return Charms.steps(c, 'springs', 3);
      case 'return': return { ...c, path: 'returns' };
      case 'linger': return { ...c, stays: c.stays + 4 };
      case 'mirror': return Charms.forks(c, Math.PI);
      case 'widen': return { ...c, large: c.large * 1.5 };
      case 'delay': return { ...c, when: c.when + 1.5 };
    }
  }
  // The cells by hand: whatever goes at somebody parts when it has come to them; and what has a side has others too,
  // as far from one another as they can be.
  private static readonly cells: Readonly<Partial<Record<Family, Partial<Record<CharmName, Change>>>>> = {
    missile: { fork: Charms.parts }, servant: { fork: Charms.parts }, touch: { fork: Charms.parts },
    cone: { fork: Charms.about }, ward: { fork: Charms.beside },
  };
  private static parts(this: void, c: Cast): Cast { return Charms.steps(c, 'parts', 2); }
  // A second pane stops as much as the first, since each has only its own side.
  private static beside(this: void, c: Cast): Cast { return { ...Charms.about(c), force: c.force }; }
  private static forks(c: Cast, spread: number): Cast {
    return { ...c, many: c.many * 2, spread: Math.max(c.spread, spread), force: c.force / 2 };
  }
  private static about(this: void, c: Cast): Cast { return Charms.forks(c, 2 * Math.PI * (1 - 1 / (c.many * 2))); }
  private static steps(c: Cast, does: Step['does'], many: number): Cast { return { ...c, on: [...c.on, { does, many }] }; }
  // A spell of a family as it goes off with charms grafted on it.
  static cast(family: Family, grafted: readonly CharmName[] = []): Cast {
    const { most } = this, c = grafted.reduce<Cast>((cast, charm) =>
      this.cells[family]?.[charm]?.(cast) ?? this.plainly(charm, cast), this.plain);
    return { ...c, many: Math.min(most.many, c.many), again: Math.min(most.again, c.again),
      stays: Math.min(most.stays, c.stays), large: Math.min(most.large, c.large), when: Math.min(most.when, c.when),
      on: c.on.slice(0, most.steps) };
  }
  // What goes on from somebody it has come to, if anything does: how many, what is left for each of them to do, and
  // with what force.
  static next(on: readonly Step[], force: number): { does: Step['does']; many: number; on: readonly Step[];
    force: number } | undefined {
    const [step, ...rest] = on;
    if (!step || force / 2 < this.least) { return undefined; }
    const { does, many } = step;
    return does === 'parts' ? { does, many, on: rest, force: force / many }
      : { does, many: 1, on: many > 1 ? [{ does, many: many - 1 }, ...rest] : rest, force: force / 2 };
  }
  // Which way each of so many goes, of those that go off together: about the way they are aimed, or from it on round.
  static turns({ many, spread }: Cast, about = true): number[] {
    return Array.from({ length: many }, (_, i) => many > 1 ? spread * (i / (many - 1) - (about ? 0.5 : 0)) : 0);
  }
  static is(name: string): name is CharmName { return (charmNames as readonly string[]).includes(name); }
  // Whether what a creature has of them can be.
  static valid(of: Charmed = {}): boolean {
    const { slots = {}, grafts = {} } = of, places = Masteries.grafts(of, this.places);
    return Masteries.valid(of) && Virtues.valid(of) && Signatures.valid(of)
      && Object.entries(slots).every(([slot, c]) => (slotNames as readonly string[]).includes(slot) && this.is(c))
      && Object.values(grafts).every(all => all.length <= places && all.every(c => this.is(c)));
  }
}
