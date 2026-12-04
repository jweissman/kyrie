import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { OrsinoTranslate } from '../src/registry/orsino-translate';
import { OrsinoBestiary } from '../src/registry/orsino-bestiary';
import { OrsinoCatalog } from '../src/cli/orsino-catalog';
import { OrsinoVariantsBuild } from '../src/cli/orsino-variants-build';
import { OrsinoVariants } from '../src/registry/orsino-variants';
import { Canon } from '../src/canon/canon';
import { Content } from '../src/content';
import type { RegistryEntry } from '../src/registry/orsino-extract';

// COR-20: the generated Orsino catalog had fallen behind its generator, so that a regeneration would bring what nobody
// chose: a summoning of constructs calling up bombs, turrets, barriers and a phylactery. What a summoning calls is a
// creature, of the beasts, the magical kinds or another plane; and the catalog is what its generator makes of the
// snapshot, so that nothing waits in a regeneration.
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
describe('the generated Orsino catalog', () => {
  const entries = (read('data/sources/orsino/registry.json') as { entries: RegistryEntry[] }).entries;
  it('summons creatures, never a fighting object', () => {
    // The fighting objects are devices now (data/catalog/devices.json), not monsters.
    const objects = Object.keys((read('data/catalog/devices.json') as { devices: Record<string, unknown> }).devices);
    expect(objects.length).toBeGreaterThan(3);
    const called = Object.values(OrsinoBestiary.vocabulary(entries).byType).flat();
    expect(called.filter(id => objects.includes(id))).toEqual([]);
  });
  it('builds variants from the snapshot and current canon', async () => {
    const expected = new OrsinoVariants(entries, { abilities: new Set(Content.abilities.map(ability => ability.id)),
      traits: new Set(Object.keys(Canon.traits)) }).generate();
    await OrsinoVariantsBuild.write(process.cwd());
    const actual = read('data/catalog/orsino/variants.json') as { aspects: unknown; rarity: unknown };
    expect(actual.aspects).toEqual(expected.aspects);
    expect(actual.rarity).toEqual(expected.rarity);
  });
  it('builds the catalog from the snapshot', async () => {
    await OrsinoCatalog.write(process.cwd());
    const vocabulary = read('data/catalog/vocabulary.json') as { saveKinds: Record<string, string>; damageTypes: string[] };
    const generated = new OrsinoTranslate(entries, { saveKinds: Object.keys(vocabulary.saveKinds),
      damageTypes: vocabulary.damageTypes, bestiary: OrsinoBestiary.vocabulary(entries) }).generate();
    // Its items are authored records now (data/catalog/items/), no longer generated.
    for (const [family, made] of Object.entries(generated).filter(([f]) => f !== 'items')) {
      expect(JSON.parse(JSON.stringify(made)), family)
        .toEqual((read(`data/catalog/orsino/${family}.json`) as Record<string, unknown>)[family]);
    }
  }, 60000);
});
