// The Orsino registry and the catalogs, tables and inventory generated from it (bin/kyrie orsino <command>).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AtomicFile } from './atomic-file';
import { OrsinoCorpus } from './orsino-corpus';
import { Options } from './options';
import { OrsinoExtract } from '../registry/orsino-extract';
import { OrsinoRegistry } from '../registry/orsino-registry';
import { OrsinoReport } from '../registry/orsino-report';
import { KyrLinks } from '../registry/kyr-links';
import { CatalogLedger } from '../registry/catalog-ledger';
import { OrsinoBestiary } from '../registry/orsino-bestiary';
import type { Species } from '../rules/catalog-schema';
import type { RegistryEntry } from '../registry/orsino-extract';
import { OrsinoCatalog } from './orsino-catalog';
import { OrsinoVariantsBuild } from './orsino-variants-build';
import { OrsinoWorldBuild } from './orsino-world-build';

type Snapshot = { entries: RegistryEntry[] };
export class OrsinoRegistryTool {
  static readonly usage = 'usage: bin/kyrie orsino generate|report|check|catalog|bestiary|world|variants|inventory'
    + ' [--source ../orsino] [--out data/sources/orsino/registry.json] [--root .]';
  static async main(args: string[]): Promise<number> {
    const [command = 'generate', ...rest] = args, options = new Options(rest);
    switch (command) {
      case 'generate': this.generate(options.get('source', '../orsino'), options.get('out', 'data/sources/orsino/registry.json')); return 0;
      case 'report': case 'check': return this.check(command, options);
      case 'catalog': await OrsinoCatalog.write(process.cwd(), true); return 0;
      case 'variants': await OrsinoVariantsBuild.write(process.cwd(), true); return 0;
      case 'bestiary': this.bestiary(); return 0;
      case 'world': await OrsinoWorldBuild.write(process.cwd(), true); return 0;
      case 'inventory': await this.inventory(options.get('root', '.')); return 0;
      default: console.error(this.usage); return 1;
    }
  }
  private static snapshot(): Snapshot {
    return JSON.parse(readFileSync('data/sources/orsino/registry.json', 'utf8')) as Snapshot;
  }
  private static registry(): OrsinoRegistry {
    return new OrsinoRegistry(JSON.parse(readFileSync('data/sources/orsino/registry.json', 'utf8')),
      CatalogLedger.combined(JSON.parse(readFileSync('data/sources/orsino/adaptations.json', 'utf8'))));
  }
  private static generate(source: string, out: string) {
    const snapshot = OrsinoExtract.snapshot(OrsinoCorpus.load(source));
    writeFileSync(out, `${JSON.stringify(snapshot, null, 1)}\n`);
    const unresolved = snapshot.entries.flatMap(e => e.references.filter(r => !r.resolved).map(r => `${e.id} -> ${r.ref}`));
    console.log(`${snapshot.entries.length} entries in ${Object.keys(snapshot.families).length} families from orsino@${snapshot.source.revision.slice(0, 12)}`);
    console.log(`${unresolved.length} unresolved references`);
  }
  private static check(command: string, options: Options): number {
    const registry = this.registry(), problems = [...registry.problems(), ...KyrLinks.problems(registry.ledger)];
    problems.forEach(p => console.error(p));
    if (command === 'report') {
      writeFileSync(options.get('report', 'doc/architecture/orsino-coverage.md'), OrsinoReport.render(registry));
    }
    for (const g of registry.gaps().slice(0, 12)) { console.log(`${String(g.entries).padStart(4)}  ${g.feature}`); }
    return problems.length ? 1 : 0;
  }
  private static species(file: string): Record<string, Species> {
    return (JSON.parse(readFileSync(file, 'utf8')) as { species: Record<string, Species> }).species;
  }
  // Orsino's monster types, elementals and animals against the authored catalogs (animals.json, monsters.json): what
  // Orsino has that no record there stands for, as the record the translator would propose. It writes nothing: the
  // authored files are the one truth, and a proposal is copied into them by hand.
  private static bestiary() {
    const hand = { ...OrsinoRegistryTool.species('data/catalog/animals.json'),
      ...OrsinoRegistryTool.species('data/catalog/monsters.json') };
    const missing = new OrsinoBestiary(this.snapshot().entries, hand).generate();
    for (const [id, s] of Object.entries(missing)) { console.log(`${id}: ${s.source.orsino ?? ''}\n${JSON.stringify(s, null, 1)}`); }
    console.log(`bestiary: ${Object.keys(missing).length} of Orsino's kinds have no authored record`);
  }
  // Where every Orsino entry went in Kyr, computed from what Kyr has and draws (run after world and catalog), written
  // under a root: a spec's own, since a new file under data/ is another tree to all that is kept by its hash
  // (OR-10827).
  private static async inventory(root: string) {
    const { OrsinoInventory } = await import('../registry/orsino-inventory');
    const { OrsinoInventoryReport } = await import('../registry/orsino-inventory-report');
    const inventory = new OrsinoInventory(this.registry()).build();
    AtomicFile.writeSync(join(root, 'data/sources/orsino/inventory.json'), `${JSON.stringify(inventory, null, 1)}\n`);
    AtomicFile.writeSync(join(root, 'doc/architecture/orsino-inventory.md'), OrsinoInventoryReport.render(inventory));
    for (const p of OrsinoInventory.placements) {
      console.log(`${p}: ${inventory.entries.filter(e => e.status === p).length}`);
    }
  }
}
