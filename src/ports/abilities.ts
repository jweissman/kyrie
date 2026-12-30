import { Caches } from 'kyr-lang';
import { Installed } from './installed';
import type { Ability } from '../rules/catalog-schema';

// What the rules ask of an ability, through a domain a setting installs (as src/ports/conditions.ts, the platform's
// stage 4): by its id, and all of them; from the installation in scope (src/ports/installed.ts). Asked of with none
// installed, it says so rather than answering that there is no such ability.
export interface AbilityDomain {
  ability(id: string): Ability | undefined;
  all(): [string, Ability][];
  study?(way: string, level: number): readonly string[];
}
export class Abilities {
  static of(id: string): Ability | undefined { return this.installed().ability(id); }
  static all(): [string, Ability][] { return this.installed().all(); }
  static study(way: string | undefined, level: number): readonly string[] {
    return way ? this.installed().study?.(way, level) ?? [] : [];
  }
  // What is worked out of the whole catalog, kept as long as what is installed is (a spellbook: Creation.spellbook).
  private static weigh(key: string, { ids }: { ids: readonly string[] }): number {
    return ids.reduce((n, id) => n + Caches.text(id), Caches.text(key));
  }
  private static readonly books = Caches.make<string, { of: AbilityDomain; ids: readonly string[] }>({ name: 'spellbooks',
    layer: 'runtime', scope: 'process', weigh: Abilities.weigh });
  static book(key: string, made: () => string[]): readonly string[] {
    const of = this.installed(), had = this.books.get(key);
    if (had?.of === of) { return had.ids; }
    const ids = made();
    this.books.set(key, { of, ids });
    return ids;
  }
  private static installed(): AbilityDomain { return Installed.need('abilities'); }
}
