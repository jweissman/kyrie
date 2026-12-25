import { describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Canon } from '../src/canon/canon';
import { OrsinoRegistry } from '../src/registry/orsino-registry';
import { CatalogLedger } from '../src/registry/catalog-ledger';
import { OrsinoInventory } from '../src/registry/orsino-inventory';
import { OrsinoInventoryReport } from '../src/registry/orsino-inventory-report';
import { OrsinoRegistryTool } from '../src/cli/orsino-registry';

// Every entry of Orsino's corpus has a place in the inventory: where its family goes in Kyr, and its own status read
// off what Kyr has and draws. Nothing is integrated without a destination that exists; nothing short of integrated is
// without its blocker; and the committed inventory is the one the code computes.
class Inventoried {
  static registry() {
    return new OrsinoRegistry(JSON.parse(readFileSync('data/sources/orsino/registry.json', 'utf8')),
      CatalogLedger.combined(JSON.parse(readFileSync('data/sources/orsino/adaptations.json', 'utf8'))));
  }
  // The files a destination names: data/…, packages/…, src/…, test/… paths, without anchors.
  static paths(text: string): string[] {
    return [...text.matchAll(/\b((?:data|packages|src|test|doc)\/[\w./-]+?)(?=[#\s,;)]|$)/g)].map(m => m[1]!.replace(/[.,]$/, ''));
  }
}

describe('the Orsino inventory', () => {
  const registry = Inventoried.registry(), inventory = new OrsinoInventory(registry).build();

  it('reads the installed spells, including hand adaptations and both traditions of summoning', () => {
    for (const id of ['arcaneSpell:maze', 'arcaneSpell:plane_shift', 'arcaneSpell:dispel_magic',
      'arcaneSpell:summon_elemental', 'divineSpell:summon_elemental']) {
      expect(inventory.entries.find(e => e.id === id)?.status, id).toBe('integrated');
    }
    for (const a of Object.values(Canon.abilities)) {
      if (a.source?.orsino && a.unsupported && Object.keys(a.unsupported).length) {
        expect(inventory.entries.find(e => e.id === a.source?.orsino)?.status, a.name).not.toBe('integrated');
      }
    }
  });
  it('decides every family of the corpus, and no family it does not have', () => {
    expect(Object.keys(OrsinoInventory.families).sort()).toEqual(Object.keys(registry.snapshot.families).sort());
    expect(inventory.entries.length).toBe(registry.snapshot.entries.length);
  });

  it('names destinations and tests that exist, for every family any of whose entries is met in play', () => {
    for (const [name, f] of Object.entries(inventory.families).filter(([, x]) => x.counts.integrated > 0)) {
      const where = Inventoried.paths(f.destination);
      expect({ name, where: where.length }).not.toEqual({ name, where: 0 });
      for (const path of [...where, ...f.tests]) {
        expect({ name, path, exists: existsSync(path) }).toEqual({ name, path, exists: true });
      }
      expect({ name, tests: f.tests.length > 0 }).toEqual({ name, tests: true });
    }
  });

  it('gives every entry not met in play its blocker', () => {
    for (const e of inventory.entries.filter(x => x.status !== 'integrated')) {
      const given = (e.blockers ?? []).filter(Boolean).length > 0;
      expect({ id: e.id, given }).toEqual({ id: e.id, given: true });
    }
  });

  // In a tree of its own: the inventory is kept in no checkout, and written into the working tree it had changed the
  // tree's hash for every world another spec was starting (OR-10827).
  it('builds the inventory as computed', async () => {
    const root = mkdtempSync(join(tmpdir(), 'kyrie-inventory-')), read = (path: string) => readFileSync(join(root, path), 'utf8');
    try {
      expect(await OrsinoRegistryTool.main(['inventory', '--root', root])).toBe(0);
      expect(JSON.parse(read('data/sources/orsino/inventory.json'))).toEqual(JSON.parse(JSON.stringify(inventory)));
      expect(read('doc/architecture/orsino-inventory.md')).toBe(OrsinoInventoryReport.render(inventory));
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
