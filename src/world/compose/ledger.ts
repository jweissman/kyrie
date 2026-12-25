import { type Call, type Module, type Predicate, World, ModuleWriter } from 'kyr-lang';
import { RegionWays, type WaysKept } from './region-ways';

// Where a commitment came from: the region module it was read from, a kit placement, an author fixing a binding.
export interface Provenance { by: string; why?: string }
export interface Commitment { fact: string; args: string[]; value?: number; by: Provenance }

// The world being assembled, as facts in the assembly vocabulary (data/assembly/vocabulary.kyr). Commitments are only
// ever added: once a fact is established, a later placement builds on it or is refused; nothing rewrites it.
export class Ledger {
  readonly commitments: Commitment[] = [];
  private readonly regions: RegionWays[] = [];
  private current: World;
  constructor(readonly vocabulary: Module) {
    this.current = new World({ ...vocabulary, reckoned: this.reckoned.bind(this) });
  }
  // The hours between two places of a region read into it, reckoned when they are asked for (RegionWays).
  private reckoned({ name, args: [from, to] }: Call): number | undefined {
    if (name !== 'hours' || !from || !to) { return undefined; }
    for (const r of this.regions) { const hours = r.hours(from, to); if (hours !== undefined) { return hours; } }
    return undefined;
  }
  // A region's ways, by which its hours are reckoned.
  know(ways: WaysKept): void { this.regions.push(new RegionWays(ways)); }
  get ways(): WaysKept[] { return this.regions.map(r => r.kept); }
  // A ledger kept (its commitments, in the order they were made, and the ways of its regions: RegionHeld's keeping on
  // disk) made again: each fact and measure established as it was, in one pass, none of them asked again.
  static restore(vocabulary: Module, commitments: readonly Commitment[], ways: readonly WaysKept[] = []): Ledger {
    const ledger = new Ledger(vocabulary);
    ledger.current = ledger.current.apply(commitments.map(c => c.value === undefined
      ? { kind: 'assert' as const, call: ModuleWriter.call(c.fact, ...c.args) }
      : { kind: 'set' as const, call: ModuleWriter.call(c.fact, ...c.args), value: ModuleWriter.number(c.value) }));
    for (const c of commitments) { ledger.commitments.push(c); }
    for (const w of ways) { ledger.know(w); }
    return ledger;
  }
  get world(): World { return this.current; }
  holds(fact: string, ...args: string[]): boolean { return this.current.test(ModuleWriter.call(fact, ...args)); }
  test(predicate: Predicate, bindings: Record<string, string> = {}): boolean {
    return this.current.test(predicate, bindings);
  }
  // Every binding of the predicate's ?variables under which it holds, in the order the facts were committed.
  solve(predicate: Predicate, bindings: Record<string, string> = {}): Record<string, string>[] {
    return [...this.current.solve(predicate, bindings)];
  }
  number(fact: string, ...args: string[]): number { return this.current.number(ModuleWriter.call(fact, ...args)); }
  // Establishes a fact; false if it was already established.
  commit(fact: string, args: string[], by: Provenance): boolean {
    if (this.holds(fact, ...args)) { return false; }
    this.current = this.current.apply([{ kind: 'assert', call: ModuleWriter.call(fact, ...args) }]);
    this.commitments.push({ fact, args, by });
    return true;
  }
  // Establishes a measure. A measure already established with another value is a contradiction, not an update.
  measure(fact: string, args: string[], value: number, by: Provenance): void {
    const call = ModuleWriter.call(fact, ...args), known = this.commitments.find(c => c.fact === fact
      && c.args.length === args.length && c.args.every((a, i) => a === args[i]));
    if (known) {
      if (known.value !== value) { throw new Error(`${fact}(${args.join(', ')}) is already ${known.value}, not ${value}`); }
      return;
    }
    this.current = this.current.apply([{ kind: 'set', call, value: ModuleWriter.number(value) }]);
    this.commitments.push({ fact, args, value, by });
  }
  // The people the ledger knows of, as a list an author reads: each one who practises a craft, what they practise,
  // and the settlement they live in (practises, dwells), in the order they were committed.
  people(): { person: string; practises: string[]; dwells?: string }[] {
    const known = new Map<string, { person: string; practises: string[]; dwells?: string }>();
    for (const c of this.commitments.filter(x => x.fact === 'practises' || x.fact === 'dwells')) {
      const person = c.args[0]!, one = known.get(person) ?? { person, practises: [] };
      known.set(person, one);
      if (c.fact === 'practises') { one.practises.push(c.args[1]!); } else { one.dwells = c.args[1]!; }
    }
    return [...known.values()];
  }
  // The commitments that name an entity, for explaining where it came from.
  about(id: string): Commitment[] { return this.commitments.filter(c => c.args.includes(id)); }
}
