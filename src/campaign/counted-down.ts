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
    return was.state.conditions.length === is.state.conditions.length && this.uncounted(was) === this.uncounted(is)
      && !this.halved(was, is).some(([id, before, now]) => this.lasting(id, declared, catalog)
        .some(turns => before * 2 > turns !== now * 2 > turns));
  }
  private static uncounted({ state, ...record }: Creature): string {
    const { conditions, spellHistory, ...rest } = state;
    const held = conditions.map(c => c.clock === 'world-time' ? { ...c, remaining: Math.sign(c.remaining) } : c);
    return JSON.stringify([record, rest, held, Object.keys(spellHistory ?? {})]);
  }
  // Each condition whose time has run, with what was left of it and what is: the same conditions, in their order.
  private static halved(was: Creature, is: Creature): [string, number, number][] {
    return is.state.conditions.flatMap((c, i) => {
      const before = was.state.conditions[i]!.remaining;
      return c.remaining === before ? [] : [[c.id, before, c.remaining] as [string, number, number]];
    });
  }
  // How long a condition lasts as anything the world declares lays it: a spell of the field's, or a thing used up.
  private static lasting(status: string, declared: Declared, catalog: ItemCatalog): number[] {
    return [...declared.field, ...declared.kinds.flatMap(k => Relief.of(catalog, k.id) ?? [])]
      .flatMap(a => OutsideFight.lays(a, status));
  }
}
