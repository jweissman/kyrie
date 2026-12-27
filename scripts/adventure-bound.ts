#!/usr/bin/env bun
// The spec files in test/ bound to one adventure
// (doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28), "Specs that belong to
// their adventure"): named for it (quittance-barge, reach-quittance), or reading its folder, its campaign, its
// fixtures or its support (data/adventures/<id>/, data/campaigns/<id>.campaign, fixtures/<id>/, support/<id>). They
// move into the adventure's own specs (data/adventures/<id>/specs, test/adventures.test.ts), and their count is held
// by a ratchet that only falls (test/adventure-bound.baseline.json; test/small/adventure-bound).
//   bun scripts/adventure-bound.ts [--by] [--write]   the count (--by: each adventure's; --write: lower the baseline)
import { Glob } from 'bun';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

export interface Baseline { about: string; count: number; by: Record<string, number> }
export class AdventureBound {
  static readonly root = resolve(import.meta.dir, '..');
  static readonly baseline = 'test/adventure-bound.baseline.json';
  static ids(root = this.root): string[] {
    return readdirSync(join(root, 'data/adventures'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
      .sort((a, b) => b.length - a.length || a.localeCompare(b));
  }
  // Each bound spec file and the adventure it is bound to: its name first, then what it reads.
  static bound(root = this.root): Map<string, string> {
    const ids = this.ids(root), out = new Map<string, string>();
    for (const file of [...new Glob('test/**/*.test.ts').scanSync(root)].sort()) {
      if (file === 'test/adventures.test.ts') { continue; }
      const name = basename(file).replace(/\.test\.ts$/, ''), text = readFileSync(join(root, file), 'utf8');
      const id = ids.find(i => this.named(i, name, text))
        ?? ids.find(i => [`adventures/${i}/`, `campaigns/${i}.campaign`, `fixtures/${i}/`, `support/${i}'`]
          .some(p => text.includes(p)));
      if (id) { out.set(file, id); }
    }
    return out;
  }
  // A spec named for an adventure: its name begins with the id, or holds an id of several words; a word an adventure
  // took for its id (curious-bounds, and `bounds`: Fendley's friction) is its own only where the spec says the id too.
  static named(id: string, name: string, text: string): boolean {
    return new RegExp(`(^|-)${id}(-|\\.|$)`).test(name) && (name.startsWith(id) || id.includes('-')
      || new RegExp(`['"\`/]${id}['"\`/.]|\\b${id}__`).test(text));
  }
  static count(root = this.root): Baseline {
    const by: Record<string, number> = {};
    for (const id of this.bound(root).values()) { by[id] = (by[id] ?? 0) + 1; }
    return { about: 'Spec files in test/ bound to one adventure (scripts/adventure-bound.ts): a ratchet that only falls, as '
      + 'they move into the adventure\'s own specs (data/adventures/<id>/specs, run by test/adventures.test.ts)',
    count: Object.values(by).reduce((a, b) => a + b, 0), by: Object.fromEntries(Object.entries(by).sort()) };
  }
  static main(args: string[]): number {
    const now = this.count(), kept = JSON.parse(readFileSync(join(this.root, this.baseline), 'utf8')) as Baseline;
    console.log(`${now.count} spec files in test/ bound to an adventure (the baseline: ${kept.count})`);
    if (args.includes('--by')) { for (const [id, n] of Object.entries(now.by)) { console.log(`  ${String(n).padStart(3)}  ${id}`); } }
    if (args.includes('--write')) {
      if (now.count > kept.count) { console.error('it only falls: move the new ones into their adventure\'s specs'); return 1; }
      writeFileSync(join(this.root, this.baseline), `${JSON.stringify(now, null, 1)}\n`);
    }
    return 0;
  }
}
if (import.meta.main) { process.exit(AdventureBound.main(process.argv.slice(2))); }
