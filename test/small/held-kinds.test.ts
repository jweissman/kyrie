import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { ItemCatalog } from '../../src/item-catalog';

// A remedy a placement held back will declare is said by its manifest (LazyUnit.kinds, OR-13896): whom it would relieve
// is written of everyone in the world from its start, so that a first act done before the placement is in leaves the
// record the world installed whole leaves. Every scenario and kit that may wait says each it declares, and no other.
interface Waits { lazy?: boolean | 'frame'; kinds?: string[]; modules: { bundle: string }[] }
class Declared {
  static remedies(path: string, { modules }: Waits): string[] {
    const texts = [...new Set(modules.map(m => dirname(join(dirname(path), m.bundle))))]
      .flatMap(dir => readdirSync(dir).filter(f => f.endsWith('.kyr')).map(f => readFileSync(join(dir, f), 'utf8')));
    const kinds = new Set(texts.flatMap(t => [...t.matchAll(/^\s*Item \w+ "[^"]*" is (\w+)/gm)].map(m => m[1]!)));
    return [...kinds].filter(k => ItemCatalog.canon.has(k) && CreatureFacts.relief(ItemCatalog.canon, k)).sort();
  }
}
describe('the remedies of a placement held back', () => {
  it('are said by every scenario and kit that may wait', () => {
    const scenarios = readdirSync('data/scenarios').filter(f => f.endsWith('.scenario.json'));
    const paths = [...scenarios.map(f => `data/scenarios/${f}`), ...readdirSync('data/kits').map(k => `data/kits/${k}/kit.json`).filter(existsSync)];
    const waits = paths.map(p => [p, JSON.parse(readFileSync(p, 'utf8')) as Waits] as const).filter(([, m]) => m.lazy);
    expect(waits.length).toBeGreaterThan(15);
    for (const [path, m] of waits) {
      expect([path, [...m.kinds ?? []].sort()]).toEqual([path, Declared.remedies(path, m)]);
    }
  });
});
