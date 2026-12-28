import type { Creature } from '../creature';
import { CreatureVariants } from '../creature-variants';
import type { ItemCatalog } from '../item-catalog';

// The kinds a forecast's fight is fought by, as their campaign makes them (OR-13220): each fighter's people and body,
// its body's own arms and hide, what it wears, what it would use up, and what works carried (a charm, a tool). A fight
// reads no other kind (CombatProjection.fighter, Parley), so a story installed between two pages, bringing kinds that
// nobody here is or holds, leaves every forecast kept; one that makes a kind here otherwise is another fight.
export class ForecastKinds {
  // What works for its bearer though it is not worn (a black card, thieves' tools), by kind.
  static borne(catalog: ItemCatalog, c: Creature): string[] {
    return (c.state.inventory ?? []).filter(i => !i.equipped && this.works(catalog, i.definition))
      .map(i => i.definition);
  }
  private static works(catalog: ItemCatalog, id: string): boolean {
    const kind = catalog.find(id);
    return !!kind && (!!kind.charm || !!kind.capability);
  }
  // Each of its kinds as it is made, by its words' own hash: the same in any process, whichever catalog holds it.
  // used: what it would use up in a fight, by the ability each is used as (ItemCatalog.stock).
  static of(catalog: ItemCatalog, c: Creature, used: Record<string, string[]>): string[] {
    const body = catalog.isBody(c.raceId) ? catalog.creature(c.raceId) : undefined, natural = body?.statistics;
    const spent = new Set(Object.values(used).flat()), held = (c.state.inventory ?? [])
      .filter(i => i.equipped || spent.has(i.id) || this.works(catalog, i.definition)).map(i => i.definition);
    const arms = [CreatureVariants.weapon(c, natural?.weapon) ?? 'fist', ...natural?.attacks ?? [],
      ...natural?.armor ? [natural.armor] : [], ...held];
    const kinds = [catalog.ancestry(c.raceId), body, ...[...new Set(arms)].map(id => catalog.find(id))];
    return kinds.flatMap(kind => kind ? [this.digest(kind)] : []);
  }
  // A kind is frozen (CatalogContext), so it is written out once.
  private static readonly digests = new WeakMap<object, string>();
  private static digest(kind: object): string {
    let digest = this.digests.get(kind);
    if (digest === undefined) { digest = this.hash(JSON.stringify(kind)); this.digests.set(kind, digest); }
    return digest;
  }
  // A short name for a text, the same in any process (53 bits, cyrb53).
  static hash(text: string): string {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
}
