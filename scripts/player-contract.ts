#!/usr/bin/env bun
// The player's reach into the campaign (OR-10374; DR-350): every file of the player layer (src/session, presentation,
// ui, frame, narrative, creation) that imports anything of src/campaign, a type or a value, counted by its folder. The
// layers allow it (the runtime is beneath the player: scripts/layers.ts), so nothing else holds how wide it is; each
// folder's count only falls (ratchets.json, test/small/player-contract), as its files come to read the contract.
//   bun scripts/player-contract.ts [--list]      --list: each file, with the modules of src/campaign it imports
import { readFileSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { Layers } from './layers';

export class PlayerContract {
  static files(): string[] {
    return Layers.files(join(Layers.root, 'src')).map(f => relative(Layers.root, f))
      .filter(f => Layers.of(f) === 'player').sort();
  }
  // The modules of src/campaign a file's text imports, by their paths from the root.
  static reached(file: string, text: string): string[] {
    const targets = Layers.imports(text).map(spec => normalize(join(dirname(file), spec)).replace(/\.ts$/, ''));
    return [...new Set(targets.filter(t => t.startsWith('src/campaign/')))].sort();
  }
  static census(): Record<string, string[]> {
    return Object.fromEntries(this.files().map(f => [f, this.reached(f, readFileSync(join(Layers.root, f), 'utf8'))] as const)
      .filter(([, to]) => to.length));
  }
  static count(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const file of Object.keys(this.census())) {
      const folder = file.split('/')[1]!;
      out[folder] = (out[folder] ?? 0) + 1;
    }
    return out;
  }
  static main(argv: string[]): void {
    if (argv.includes('--list')) {
      for (const [file, to] of Object.entries(this.census())) { console.log(`${file}\t${to.join(' ')}`); }
    }
    const count = this.count(), all = Object.values(count).reduce((n, v) => n + v, 0);
    console.log(Object.entries(count).map(([folder, n]) => `${n}\t${folder}`).join('\n'));
    console.log(`${all} of ${this.files().length} files`);
  }
}

if (import.meta.main) { PlayerContract.main(process.argv.slice(2)); }
