import type { Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';
import { CatalogPort, type CatalogDomain } from '../ports/catalog';
import { ForecastKinds } from './forecast-kinds';

// What a fight's forecast depends on, each part named (OR-7320): a forecast is made once for these and read again
// until one of them changes, whenever it is asked for (ahead, while the player reads, or at the act). Each part is
// written out canonically, so that the same fight is the same key in any process and any client.
export interface ForecastKey {
  // The stable forecast random identity: the band and who fights in it, each as they stand (hit points, mana, level,
  // conditions, what they hold, what they have used today), and the light where one is reckoned in the dark. The
  // trials are seeded by it (`${seed}:${n}`): it is the stable reckoning's own key (reckon-1202), so a forecast keyed
  // here reads as it did before it was kept.
  readonly seed: string;
  // Where and how it is fought: the place's laws, the ground, the weary, the ready, those in the dark, a bout's terms,
  // and the moment a fight joined opens on.
  readonly place: string;
  // What each fighter can do that the seed does not name: their qualities and abilities, learned and prepared (a feat
  // or a spell made ready since is a different fight at the same level and hit points), and the kinds they are of and
  // fight with, as their campaign makes them (ForecastKinds).
  readonly kit: string;
  // The rules it is fought under: the setting's installed catalog, numbered within the process. What a campaign's own
  // modules add to it is read of the kinds in the fight alone (kit): numbered whole, a story installed between two
  // pages had let every forecast go for a kind that nobody there was or held (OR-13220).
  readonly rules: number;
}

export class ForecastKeys {
  private static installed: CatalogDomain | undefined;
  private static count = 0;
  static of(seed: string, place: object, fighters: readonly Creature[], catalog: ItemCatalog): ForecastKey {
    const kit = JSON.stringify(fighters.map(c => this.kit(catalog, c)));
    return { seed, place: JSON.stringify(this.sorted(place)), kit, rules: this.rules };
  }
  // What each holds, as it is made (a sword of silver), and what each carries to use up in a fight, by how many
  // (ItemCatalog.stock: a draught, a flask of fire), and what works unworn; not what else is in the pack, which the
  // fight never reads.
  private static kit(catalog: ItemCatalog, c: Creature): unknown[] {
    const stock = catalog.stock(c);
    return [c.id, c.raceId, c.classId, c.base, c.traits ?? null, c.state.learnedAbilities ?? [], c.state.ready ?? [],
      (c.state.inventory ?? []).filter(i => i.equipped).map(i => [i.definition, i.charges ?? null, i.material ?? null,
        ...i.hits === undefined ? [] : [i.hits]]),
      Object.entries(stock).map(([use, ids]) => [use, ids.length]), ForecastKinds.borne(catalog, c),
      ForecastKinds.of(catalog, c, stock)];
  }
  // The rules' number: another whenever another setting's catalog is installed in this process (one at a time).
  static get rules(): number {
    const of = CatalogPort.domain;
    if (of !== this.installed) { this.installed = of; this.count++; }
    return this.count;
  }
  // The key written out whole, its parts in a fixed order.
  static canonical(key: ForecastKey): string {
    return JSON.stringify([key.seed, key.place, key.kit, key.rules]);
  }
  // The key as it was written out whole, its rules numbered as this process numbers them (a key kept by another).
  static read(canon: string, rules: number): ForecastKey {
    const [seed, place, kit] = JSON.parse(canon) as [string, string, string];
    return { seed, place, kit, rules };
  }
  // A short, stable name for the key (53 bits, cyrb53): what its forecast and its trials are kept by. A kept forecast
  // is read only where its whole key is the same (ForecastKept): two keys of one name are never taken for each other.
  static id(key: ForecastKey): string { return ForecastKinds.hash(this.canonical(key)); }
  // An object's keys in order, at every depth, and what is undefined left out: the same place written the same way.
  private static sorted(value: unknown): unknown {
    if (Array.isArray(value)) { return value.map(v => this.sorted(v)); }
    if (!value || typeof value !== 'object') { return value; }
    return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k, v]) => [k, this.sorted(v)]));
  }
}
