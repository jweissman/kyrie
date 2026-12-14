import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

// The calling guards of the reference country's own content (OR-8165): an act guarded by a calling creation no longer
// offers is unreachable by any life made here (the mystic, one with the monk since 9 December, had held the fading
// hero's counsel shut). The adventures' guards are left out: an adventure's own company may carry a calling of its own.
describe('the calling guards', () => {
  const offered = new Set<string>(JSON.parse(readFileSync('data/origins/making.json', 'utf8')).callings);
  it('name only callings creation offers, outside the adventures', () => {
    const shut: string[] = [];
    for (const file of new Glob('data/**/*.{kyr,kyrt,scene}').scanSync('.')) {
      if (file.startsWith('data/adventures/')) { continue; }
      for (const m of readFileSync(file, 'utf8').matchAll(/hasCalling\(\w+, ?calling_(\w+)\)/g)) {
        if (!offered.has(m[1]!)) { shut.push(`${file}: ${m[1]}`); }
      }
    }
    expect(offered.size).toBeGreaterThan(3);
    expect(shut).toEqual([]);
  });
});
