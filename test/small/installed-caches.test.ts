import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Campaign isolation by construction (r4 §6; OR-8702): a process-wide Map kept by a module that reads an installation
// (its ports, Installed, Content, the catalog) is a cache two campaigns in one process share, kept by whichever asked
// first, unless it is keyed by what it is made from. Four were (the conditions a harm sets off, composed things, a
// member's ability rows, creation cards), each now kept by the installation's own record (a WeakMap). The rest are
// named here with why each is sound; a new one fails until it is keyed by its installation or named with its reason.
const sound: Record<string, string> = {
  'src/campaign/items.ts:consumables': 'kept by the kind and its use, what it is made from (the review\'s H7)',
  'src/item-catalog.ts:uses': 'kept by the kind, its name, use and caster level, what it is made from (H7)',
  'src/presentation/character-sheet.ts:sheets': 'keeps the creature and the catalog it was made of, and is read only for those',
  'src/canon/canon.ts:composedItems': 'the setting\'s one canon, not an installation\'s',
  'src/canon/effects-read.ts:read': 'the setting\'s one canon\'s effects, by id',
  'src/canon/setting-install.ts:voices': 'a constant table of the setting\'s',
  'src/world/tongue-names.ts:made': 'the setting\'s tongues, drawn from its own tables',
  'src/world/tongue-names.ts:chains': 'the setting\'s tongues, drawn from its own tables',
  // Not yet shown sound: kept by its texts, but parsed in a fork of the asking installation's vocabulary.
  'src/campaign/module-canon.ts:parsed': 'open: kept by its texts; the vocabulary it is parsed in is the installation\'s',
};
const reads = /from '(\.\.\/)+ports\/|Installed\.|Content\.|CatalogPort|Creatures\.|Canon\./;
const files = (dir: string): string[] => readdirSync(dir).flatMap(f => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
});
describe('the caches over an installation\'s answers', () => {
  it('are each kept by the installation, or named here with why they are sound', () => {
    const root = join(import.meta.dir, '../..'), found: string[] = [];
    for (const f of files(join(root, 'src'))) {
      const text = readFileSync(f, 'utf8');
      if (!reads.test(text)) { continue; }
      for (const m of text.matchAll(/static (?:readonly |private )*([a-zA-Z]+) = new Map</g)) {
        found.push(`${f.slice(root.length + 1)}:${m[1]}`);
      }
    }
    expect(found.filter(k => !(k in sound))).toEqual([]);
    expect(Object.keys(sound).filter(k => !found.includes(k))).toEqual([]);
  });
});
