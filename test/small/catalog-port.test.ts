import { describe, expect, it } from 'bun:test';
import { CanonRuntime } from '../../src/canon/canon-runtime';
import { FantasyRules } from '../../src/canon/canon';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import { CatalogPort, type CatalogDomain } from '../../src/ports/catalog';
import { ItemCatalog } from '../../src/item-catalog';
import type { KindsMade } from 'kyr-lang';
import { ModuleKinds } from '../../src/rules/module-kinds';
import { ForecastKeys } from '../../src/presentation/forecast-key';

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

// A story taken up in play joins every module's kinds into a new whole, of the very kinds there were (OR-11925). A
// catalog made new of it had let go every fight reckoned while the player read, for a forecast is kept by its rules
// and its rules are the catalog's: on the golden walk five times, with not one of its 106 kinds another.
const kind = (name: string) => ({ name, description: `${name}, plain.`, category: 'gear', value: 3 });
const town = { items: { town_key: kind('a key'), town_seal: kind('a seal') } } as unknown as KindsMade;
const mill = { items: { mill_wages: kind('a purse of wages') } } as unknown as KindsMade;
const joined = (...of: KindsMade[]) => ItemCatalog.of(ModuleKinds.merge(...of).catalog);
describe('the kinds of a campaign\'s modules, joined afresh', () => {
  it('are the same catalog where every kind is the one it was, and what was reckoned by it stands', () => {
    const before = joined(town, mill), rules = ForecastKeys.rules(before);
    expect(ModuleKinds.merge(town, mill).catalog).not.toBe(ModuleKinds.merge(town, mill).catalog);
    expect(joined(town, mill) === before).toBe(true);
    expect(ForecastKeys.rules(joined(town, mill))).toBe(rules);
  });
  it('are another where one is new, is made otherwise, or stands in another order', () => {
    const before = joined(town, mill);
    const dearer = { items: { mill_wages: { ...kind('a purse of wages'), value: 30 } } } as unknown as KindsMade;
    const others = [joined(town), joined(town, dearer), joined(mill, town)];
    expect(others.map(o => o === before)).toEqual([false, false, false]);
    expect(joined(town, dearer).get('mill_wages').value).toBe(30);
    expect(joined(town, mill).get('mill_wages').value).toBe(3);
  });
});
