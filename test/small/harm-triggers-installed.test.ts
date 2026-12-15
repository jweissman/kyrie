import { describe, expect, it } from 'bun:test';
import { HarmTriggers } from '../../src/rules/harm-triggers';
import { CatalogContext } from '../../src/item-catalog';
import { AbilityRows } from '../../src/ui/ability-rows';
import { CreationEntries } from '../../src/creation/creation-entries';
import { Installed, type InstalledDomain } from '../../src/ports/installed';
import type { Condition } from '../../src/rules/catalog-schema';

// The conditions a kind of harm sets off are the installation's (Creatures.statuses), so two campaigns in one process
// each set off their own (campaign isolation, AGENTS.md's standing rulings; r4 §6). They had been kept once a kind for
// the whole process, by whichever installation asked first: a campaign whose rules define frostbite on cold harm gave
// it to the next campaign's cold blows, or withheld it from its own if another had asked first. So had a composed
// thing (a base and what varies it), kept by its id for the process whatever the installation's catalog made of it;
// and so had a member's ability rows, kept by the abilities' ids whatever the installation said each did; and a
// creation card's entry, kept by its id whatever the installation's trade was.
const frostbite = { name: 'frostbite', description: 'A made-up bite of the cold.', lifetime: 'persistent', modifiers: {},
  trigger: 'cold' } as unknown as Condition;
const domain = (id: string, bitten: boolean): InstalledDomain => {
  const base = Installed.current(), creatures = base.creatures!;
  // The domain's own questions, each put to it as it is (as test/small/installed-alternating spies them), but statuses.
  const asked = creatures as unknown as Record<string, (...a: unknown[]) => unknown>;
  const own = Object.fromEntries(Object.keys(asked).map(k => [k, (...a: unknown[]) => asked[k]!(...a)]));
  own.statuses = () => bitten ? { ...creatures.statuses(), frostbite } : creatures.statuses();
  return { ...base, id, creatures: own as unknown as typeof creatures } as InstalledDomain;
};
const triggered = (type: string): string[] => HarmTriggers.of(type).map(([id]) => id);
describe('the conditions a kind of harm sets off', () => {
  it('are each installation\'s own, asked alternately in one process', () => {
    const plain = domain('plain', false), bitten = domain('bitten', true);
    const first = Installed.within(plain, () => triggered('cold'));
    expect(first).not.toContain('frostbite');
    expect(Installed.within(bitten, () => triggered('cold'))).toContain('frostbite');
    expect(Installed.within(plain, () => triggered('cold'))).toEqual(first);
  });
  it('compose each installation\'s own things, asked alternately in one process', () => {
    const base = Installed.current(), catalog = base.catalog!;
    const asked = catalog as unknown as Record<string, (...a: unknown[]) => unknown>;
    const own = Object.fromEntries(Object.keys(asked).map(k => [k, (...a: unknown[]) => asked[k]!(...a)]));
    // Its great dagger is the torch: another catalog's making of the same id.
    own.item = (id: unknown) => catalog.item(id === 'dagger/great' ? 'torch' : id as string);
    const other = { ...base, id: 'other', catalog: own as unknown as typeof catalog } as InstalledDomain;
    const first = Installed.within(base, () => CatalogContext.canon.find('dagger/great')?.name);
    expect(first).toBe('great dagger');
    expect(Installed.within(other, () => CatalogContext.canon.find('dagger/great')?.name)).not.toBe(first);
    expect(Installed.within(base, () => CatalogContext.canon.find('dagger/great')?.name)).toBe(first);
  });
  it('tell each installation\'s own abilities in a member\'s rows, asked alternately in one process', () => {
    const base = Installed.current(), creatures = base.creatures!, id = creatures.abilities()[0]!.id;
    const asked = creatures as unknown as Record<string, (...a: unknown[]) => unknown>;
    const own = Object.fromEntries(Object.keys(asked).map(k => [k, (...a: unknown[]) => asked[k]!(...a)]));
    const renamed = creatures.abilities().map(a => a.id === id ? { ...a, name: 'Another Name' } : a);
    own.abilities = () => renamed;
    const other = { ...base, id: 'other', creatures: own as unknown as typeof creatures } as InstalledDomain;
    const name = () => AbilityRows.of({ abilities: [id], level: 1 })[0]?.name;
    const first = Installed.within(base, name);
    expect(Installed.within(other, name)).toBe('Another Name');
    expect(Installed.within(base, name)).toBe(first);
  });
  it('make each installation\'s own creation cards, asked alternately in one process', () => {
    const trade = (gear: string) => ({ id: 'tester', name: 'Tester', gear: [gear], qualities: {}, coin: 0 }) as never;
    const other = { ...Installed.current(), id: 'other' } as InstalledDomain;
    const carries = (gear: string) => CreationEntries.trade(trade(gear)).facts.find(([k]) => k === 'Carries')?.[1];
    expect(Installed.within(Installed.current(), () => carries('a lantern'))).toBe('A lantern');
    expect(Installed.within(other, () => carries('a rope'))).toBe('A rope');
  });
});

