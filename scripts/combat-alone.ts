#!/usr/bin/env bun
// The rules and the fights as a unit of their own (OR-8703): compiled with what they import alone, and proved by the
// specs of theirs that need no campaign, run with none loaded (test/alone.bunfig.toml: a spec that comes to load one
// fails by its name). The seconds' answer while either is worked on; every spec here is in the suite's lanes too, and
// the specs of theirs that start a world are the suite's alone (bun run test:for combat chooses among both).
//   bun run test:combat              compile, then the specs
//   bun run test:combat --list       the specs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { Components } from './components';
import { ImportGraph } from './import-graph';
import { Layers } from './layers';
import { TestFor } from './test-for';

export class CombatAlone {
  static readonly boot = 'test/alone.bunfig.toml';
  static files(): string[] { return [...Components.files('rules'), ...Components.files('combat')]; }
  // Every file of src they are compiled with, types too, each with the one that brought it in.
  static compiled(): Map<string, string> {
    const by = new Map(this.files().map(file => [file, ''])), stack = [...by.keys()];
    while (stack.length) {
      const file = stack.pop()!;
      for (const path of Layers.imports(readFileSync(file, 'utf8'))) {
        const found = ImportGraph.resolved(file, path) ?? normalize(join(dirname(file), path));
        if (!by.has(found)) { by.set(found, file); if (/\.tsx?$/.test(found)) { stack.push(found); } }
      }
    }
    return by;
  }
  // Their specs that load no campaign, by what each imports when it runs.
  static specs(): string[] {
    const own = new Set(this.files()), specs = TestFor.specs();
    const campaign = ImportGraph.distances(specs, new Set(Components.files('campaign')));
    return specs.filter(spec => !campaign.has(spec) && ImportGraph.deps(spec).some(dep => own.has(dep)));
  }
  static compile(): number {
    const dir = 'node_modules/.cache/kyrie-alone', config = join(dir, 'tsconfig.json');
    mkdirSync(dir, { recursive: true });
    writeFileSync(config, JSON.stringify({ extends: '../../../tsconfig.json', include: [],
      files: this.files().map(file => `../../../${file}`) }));
    return Bun.spawnSync(['bunx', 'tsgo', '--noEmit', '-p', config], { stdout: 'inherit', stderr: 'inherit' }).exitCode;
  }
  static async main(args: string[]): Promise<number> {
    const specs = this.specs(), kept = TestFor.timings().files;
    if (args.includes('--list')) { console.log(specs.join('\n')); return 0; }
    const compiled = this.compile();
    if (compiled !== 0) { return compiled; }
    console.log(`compiled alone: ${this.files().length} files of the rules and the fights; ${specs.length} specs`);
    return TestFor.run(specs.map(spec => ({ spec, near: 1, ms: TestFor.cost(spec, kept) })), { boot: this.boot });
  }
}
if (import.meta.main) { process.exit(await CombatAlone.main(process.argv.slice(2))); }
