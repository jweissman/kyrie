#!/usr/bin/env bun
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AtomicFile } from '../src/cli/atomic-file';
import { KeptFormulas, type Formulas } from '../src/rules/kept-formulas';

// Every formula of the generation setting, its scenes, and the situations, goings-on and kits drawn from it, read by
// Deem's grammar once, here, and kept as the tree it comes to (OR-7850): a life's start had read some 190 of them
// afresh in every process, a twelfth of a start into a country kept. A formula no file holds (one a scene writes as it
// is drawn) is read as it always was. test/small/kept-formulas holds that each tree kept is the grammar's own.
//   bun scripts/generation-formulas.ts [--write]
export class GenerationFormulas {
  static readonly file = 'data/generation/formulas.generated.json';
  static readonly from = ['data/generation', 'data/situations', 'data/goings-on', 'data/kits'] as const;
  static texts(root: string): string[] {
    const found = new Set<string>();
    for (const file of this.from.flatMap(d => (readdirSync(join(root, d), { recursive: true }) as string[])
      .filter(name => name.endsWith('.json')).map(name => `${d}/${name}`))) {
      if (file !== this.file) { this.within(JSON.parse(readFileSync(join(root, file), 'utf8')), found); }
    }
    return [...found].sort();
  }
  private static within(value: unknown, found: Set<string>): void {
    if (typeof value === 'string') {
      if (!value.startsWith('=')) { return; }
      found.add(value.slice(1));
      for (const m of value.matchAll(/#\{(.*?)\}/g)) { found.add(m[1]!); }
    } else if (value && typeof value === 'object') { for (const v of Object.values(value)) { this.within(v, found); } }
  }
  // Only a tree JSON gives back as it was, and only a text that is a formula.
  static trees(root: string): Formulas {
    const out: Formulas = {};
    for (const text of this.texts(root)) {
      const tree = KeptFormulas.read(text);
      if (tree && Bun.deepEquals(JSON.parse(JSON.stringify(tree)), tree, true)) { out[text] = tree; }
    }
    return out;
  }
  static async write(root: string): Promise<void> {
    await AtomicFile.write(join(root, this.file), `${JSON.stringify(this.trees(root))}\n`);
  }
}

if (import.meta.main) {
  const root = join(import.meta.dir, '..');
  if (process.argv.includes('--write')) { await GenerationFormulas.write(root); }
  else { process.stdout.write(`${JSON.stringify(GenerationFormulas.trees(root))}\n`); }
}
