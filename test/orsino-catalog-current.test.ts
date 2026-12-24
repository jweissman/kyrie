import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { OrsinoTranslate } from '../src/registry/orsino-translate';
import { OrsinoBestiary } from '../src/registry/orsino-bestiary';
import { OrsinoCatalog } from '../src/cli/orsino-catalog';
import { OrsinoVariantsBuild } from '../src/cli/orsino-variants-build';
import { OrsinoVariants } from '../src/registry/orsino-variants';
import { Canon } from '../src/canon/canon';
import { Content } from '../src/content';
import { OrsinoWorldBuild } from '../src/cli/orsino-world-build';
import type { RegistryEntry } from '../src/registry/orsino-extract';

// COR-20: the generated Orsino catalog had fallen behind its generator, so that a regeneration would bring what nobody
// chose: a summoning of constructs calling up bombs, turrets, barriers and a phylactery. What a summoning calls is a
// creature, of the beasts, the magical kinds or another plane; and the catalog is what its generator makes of the
// snapshot, so that nothing waits in a regeneration.
// Built in a tree of its own: written into the working tree, its files' temporaries were read into the tree's hash as
// other specs of the shard started worlds, and those starts failed ("plongman is no head", OR-10827). What it builds is
// what is kept.
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
describe('the generated Orsino catalog', () => {
  let root = '';
  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), 'kyrie-orsino-'));
    for (const path of ['data/sources/orsino', 'data/catalog/vocabulary.json', 'data/generation/tables/trade.json']) {
      cpSync(path, join(root, path), { recursive: true });
    }
  });
  afterAll(() => { rmSync(root, { recursive: true, force: true }); });
  const built = (path: string): unknown => {
    const made = read(join(root, path));
    expect(made, path).toEqual(read(path));
    return made;
  };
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
    await OrsinoVariantsBuild.write(root);
    const actual = built('data/catalog/orsino/variants.json') as { aspects: unknown; rarity: unknown };
    expect(actual.aspects).toEqual(expected.aspects);
    expect(actual.rarity).toEqual(expected.rarity);
  });
  it('builds the recorded wonder and shop adaptations', async () => {
    await OrsinoWorldBuild.write(root);
    const world = built('data/generation/scenes/orsino-world.json') as {
      wonders: Record<string, { effect?: string; omits?: object }>;
      shops: Record<string, { stock: [string, number][] }> };
    expect(world.wonders.mystic_conduit?.effect).toBeUndefined();
    expect(world.wonders.mystic_conduit?.omits).toBeDefined();
    expect(world.shops.magic_items!.stock).toContainEqual(['ironglass_dagger', 150]);
    expect(world.shops.apothecary!.stock.some(([id]) => id === 'foxglove')).toBe(false);
  });
  it('builds the catalog from the snapshot', async () => {
    await OrsinoCatalog.write(root);
    const vocabulary = read('data/catalog/vocabulary.json') as { saveKinds: Record<string, string>; damageTypes: string[] };
    const generated = new OrsinoTranslate(entries, { saveKinds: Object.keys(vocabulary.saveKinds),
      damageTypes: vocabulary.damageTypes, bestiary: OrsinoBestiary.vocabulary(entries) }).generate();
    // Its items are authored records now (data/catalog/items/), no longer generated.
    for (const [family, made] of Object.entries(generated).filter(([f]) => f !== 'items')) {
      expect(JSON.parse(JSON.stringify(made)), family)
        .toEqual((built(`data/catalog/orsino/${family}.json`) as Record<string, unknown>)[family]);
    }
  }, 60000);
});
