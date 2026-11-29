import { describe, expect, it } from 'bun:test';
import variations from '../../data/catalog/item-variations.json';
// What a variation says of a thing follows "This one is" in its description (src/canon/item-overlays.ts): a phrase
// that begins as a thing's part ("its hilt encrusted…") had read "This one is its hilt encrusted with precious gems"
// (OR-3407).
describe('an item variation\'s words', () => {
  it('each read after "This one is"', () => {
    const all = Object.entries((variations as { variations?: Record<string, { says?: string }> }).variations ?? {});
    const says = all.filter(([, v]) => v.says).map(([id, v]) => [id, v.says!] as const);
    expect(says.length).toBeGreaterThan(5);
    expect(says.filter(([, s]) => /^(its|their|his|her)\b/i.test(s)).map(([id]) => id)).toEqual([]);
  });
});
