import { describe, expect, it } from 'bun:test';
import { CanonRuntime } from '../../src/canon/canon-runtime';
import { FantasyRules } from '../../src/canon/canon';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import { CatalogPort, type CatalogDomain } from '../../src/ports/catalog';
import { ItemCatalog } from '../../src/item-catalog';

// The item catalog and a fighter's gathered modifiers read the setting's catalog lowered for play through a port the
// setting answers (OR-8590's CatalogPort): the fantasy rules' (CanonRuntime) where the canon is loaded; an
// installation's own within its scope (one whose catalog holds a lantern alone), the canon's after; one that brings
// none refused by name.
const fantasy = FantasyRules.catalog!;
const lantern = { name: 'lantern', description: 'A lantern.', category: 'gear' as const };
const shed: CatalogDomain = { ...fantasy, items: () => ({ lantern }), itemIds: () => ['lantern'] };
const lone: InstalledDomain = { ...Installed.current(), id: 'shed', catalog: shed };
describe('the catalog port', () => {
  it('is the fantasy rules\' where the canon is loaded', () => {
    expect(CatalogPort.domain).toBe(fantasy);
    expect([...ItemCatalog.canon.definitions]).toEqual(CanonRuntime.itemIds());
    expect(ItemCatalog.canon.find('longsword')).toEqual(CanonRuntime.items().longsword);
    expect(CatalogPort.domain.passives(['tough'])).toEqual(CanonRuntime.passives(['tough']));
  });
  it('is the installation\'s in scope, and the canon\'s after', () => {
    const before = ItemCatalog.canon;
    expect(Installed.within(lone, () => [ItemCatalog.canon.ids, ItemCatalog.canon.has('longsword')]))
      .toEqual([['lantern'], false]);
    expect(ItemCatalog.canon.has('longsword')).toBe(true);
    expect(ItemCatalog.canon.ids).toEqual(before.ids);
  });
  it('says so of an installation that brings none', () => {
    expect(() => Installed.within({ ...Installed.current(), id: 'allotment', catalog: undefined },
      () => ItemCatalog.canon)).toThrow(/allotment installs no catalog/);
  });
});
