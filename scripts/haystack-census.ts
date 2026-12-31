#!/usr/bin/env bun
import { readFileSync, writeFileSync } from 'node:fs';

// The names haystack holds us to (ratchets/haystack-census.json): one that the provider gives no longer is a fault, and
// hs then gives no reading of the register at all until it is put right. Written again at each landing
// (scripts/landing/rebase-register.sh; OR-14096). A row's id or a ruling's, once given, is held for ever: one gone is
// a row lost, and is left here for hs to say so. A proved scenario with no id is named by its title
// (haystack-provider.ts), and one reworded had blinded hs until somebody edited this file by hand: those follow their
// titles.
//   bun scripts/haystack-census.ts          what it would hold that it does not, and what it would let go
//   bun scripts/haystack-census.ts --write  written
type Kind = 'items' | 'pins' | 'capabilities';
export type Census = Record<Kind, string[]>;
export class HaystackCensus {
  static readonly file = 'ratchets/haystack-census.json';
  private static readonly kinds: readonly Kind[] = ['items', 'pins', 'capabilities'];
  static given(): Census {
    const run = Bun.spawnSync(['bun', 'scripts/haystack-provider.ts'], { stderr: 'pipe' });
    if (run.exitCode) { throw new Error(`the provider failed: ${run.stderr.toString()}`); }
    const manifest = JSON.parse(run.stdout.toString()) as Record<Kind, { id: string }[]>;
    return { items: manifest.items.map(i => i.id), pins: manifest.pins.map(p => p.id),
      capabilities: manifest.capabilities.map(c => c.id) };
  }
  static next(held: Census, given: Census): Census {
    const next = { items: [], pins: [], capabilities: [] } as Census;
    for (const kind of this.kinds) {
      const now = new Set(given[kind]);
      next[kind] = [...new Set([...now, ...held[kind].filter(id => now.has(id) || !id.includes('/'))])].sort();
    }
    return next;
  }
  static main(args: string[]): void {
    const held = JSON.parse(readFileSync(this.file, 'utf8')) as Census, next = this.next(held, this.given());
    for (const kind of this.kinds) {
      const was = new Set(held[kind]), now = new Set(next[kind]);
      console.log(`${kind}: ${next[kind].filter(id => !was.has(id)).length} new, ${
        held[kind].filter(id => !now.has(id)).length} let go`);
    }
    if (args.includes('--write')) { writeFileSync(this.file, `${JSON.stringify(next, null, 2)}\n`); }
  }
}
if (import.meta.main) { HaystackCensus.main(process.argv.slice(2)); }
