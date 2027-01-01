import type { Declared } from './creature-declared';
import { OutsideFight, type Creature, type ItemCatalog } from './creature-rules';
import { Relief } from './creature-sources/relief';

// A creature's record with only its time run down since it was last read: of its conditions on the world's clock, or of
// the spells it remembers casting (OR-14250). Such a one is made again at each watch that somebody carries any, and is
// the same to all that the world asks of a creature, which reads two things alone of how long is left: whether any is,
// and whether half of what would be laid anew is spent, as a ward is worth renewing then (OutsideFight.helps). A
// condition run out is gone from the record, and that is a change. test/small/counted-down holds every source to it.
export class CountedDown {
  static alone(was: Creature, is: Creature, declared: Declared, catalog: ItemCatalog): boolean {
    if (was.id !== is.id || was.state.conditions.length !== is.state.conditions.length) { return false; }
    const halves = this.halves(declared, catalog);
    return this.uncounted(was, halves) === this.uncounted(is, halves);
  }
  private static uncounted({ state, ...record }: Creature, halves: ReadonlyMap<string, readonly number[]>): string {
    const { conditions, spellHistory, ...rest } = state;
    const held = conditions.map(c => c.clock !== 'world-time' ? c : { ...c, remaining: Math.sign(c.remaining),
      unspent: (halves.get(c.id) ?? []).filter(turns => c.remaining * 2 > turns).length });
    return JSON.stringify([record, rest, held, Object.keys(spellHistory ?? {})]);
  }
  // How long each condition lasts as anything the world declares lays it: a spell of the field's, or a thing used up.
  // Found once for what a module declares.
  private static readonly lasting = new WeakMap<Declared, ReadonlyMap<string, readonly number[]>>();
  private static halves(declared: Declared, catalog: ItemCatalog): ReadonlyMap<string, readonly number[]> {
    const kept = this.lasting.get(declared);
    if (kept) { return kept; }
    const found = new Map<string, number[]>();
    for (const a of [...declared.field, ...declared.kinds.flatMap(k => Relief.of(catalog, k.id) ?? [])]) {
      for (const { status, turns } of OutsideFight.lays(a)) { found.set(status, [...found.get(status) ?? [], turns]); }
    }
    this.lasting.set(declared, found);
    return found;
  }
}
