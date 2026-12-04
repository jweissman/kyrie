#!/usr/bin/env bun
import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Orsino's gemstone tables, from the catalog's stones (data/catalog/items/gems.json): the stones by rank, and the
// cuts, sizes and clarities a stone found may have. Written as a file of the generation setting, so that the Deem CLI
// (`deem browse`, `deem lint`) reads the same tables the engine does; test/small/generation-setting holds it current.
//   bun scripts/generation-stones.ts [--write]
interface Gems { items: Record<string, { rank: string }>; cuts: object; sizes: object; qualities: object }
export class GenerationStones {
  static readonly file = 'data/generation/tables/stones.generated.json';
  static tables(root: string): Record<string, unknown> {
    const gems = JSON.parse(readFileSync(join(root, 'data/catalog/items/gems.json'), 'utf8')) as Gems;
    const byRank: Record<string, string[]> = {};
    for (const [id, g] of Object.entries(gems.items)) { (byRank[g.rank] ??= []).push(id); }
    return { gems: { discriminator: 'tier', groups: byRank }, gemCut: this.any(gems.cuts),
      gemSize: this.any(gems.sizes), gemQuality: this.any(gems.qualities) };
  }
  static any(of: object) { return { discriminator: 'any', groups: { any: Object.keys(of) } }; }
  static text(root: string): string { return `${JSON.stringify(this.tables(root), null, 1)}\n`; }
  static write(root: string): void {
    const target = join(root, this.file), temporary = `${target}.${randomUUID()}.tmp`;
    try { writeFileSync(temporary, this.text(root)); renameSync(temporary, target); }
    finally { rmSync(temporary, { force: true }); }
  }
}

if (import.meta.main) {
  const root = join(import.meta.dir, '..');
  if (process.argv.includes('--write')) { GenerationStones.write(root); }
  else { process.stdout.write(GenerationStones.text(root)); }
}
