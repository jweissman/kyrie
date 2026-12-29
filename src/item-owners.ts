import type { Creature } from './creature';
import type { LooseItems } from './loose-items';

interface Held { owner: string; kind: string }

// Whose each thing of a store's creatures is, and of what kind: made once of them all, and after that changed as their
// records are (OR-12938). A commit had gathered the things of every creature there is three times over to hold that one
// of them is no two people's and is of the kind it was; that is now asked of what those committed hold.
export class ItemOwners {
  private constructor(private readonly things: Map<string, Held>) {}
  static among(creatures: Iterable<Creature>): ItemOwners {
    const owners = new ItemOwners(new Map());
    for (const c of creatures) { owners.take(c); }
    return owners;
  }
  copy(): ItemOwners { return new ItemOwners(new Map(this.things)); }
  has(id: string): boolean { return this.things.has(id); }
  // Theirs from now on.
  take({ id: owner, state }: Creature) {
    for (const i of state.inventory ?? []) { this.things.set(i.id, { owner, kind: i.definition }); }
  }
  // These records written in place of those: all that the first held let go, then what the second hold taken.
  replace(before: readonly Creature[], after: readonly Creature[]) {
    for (const c of before) {
      for (const i of c.state.inventory ?? []) { this.things.delete(i.id); }
    }
    for (const c of after) { this.take(c); }
  }
  // Holds that what these creatures would now hold, in place of what they did, is of the kinds it was, but for those
  // whose state says they are now another (remade), and that none of it is anyone else's, nor lies loose.
  check(next: readonly Creature[], loose: LooseItems, remade: ReadonlyMap<string, string> = new Map()) {
    const theirs = new Set(next.map(c => c.id)), held = next.flatMap(c => c.state.inventory ?? []);
    if (held.some(i => this.things.has(i.id) && (remade.get(i.id) ?? this.things.get(i.id)!.kind) !== i.definition)
      || [...remade].some(([id, kind]) => (this.another(id, theirs)?.kind ?? kind) !== kind)) {
      throw new Error('Cannot replace instantiated item identity');
    }
    const ids = new Set(held.map(i => i.id));
    if (ids.size !== held.length || held.some(i => this.another(i.id, theirs))
      || [...loose.ids].some(id => ids.has(id) || this.another(id, theirs))) {
      throw new Error('Item has multiple owners');
    }
  }
  // A thing that somebody besides these holds.
  private another(id: string, these: ReadonlySet<string>): Held | undefined {
    const held = this.things.get(id);
    return held && !these.has(held.owner) ? held : undefined;
  }
}
