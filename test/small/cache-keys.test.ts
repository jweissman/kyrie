import { describe, expect, it } from 'bun:test';
import { Deem } from 'deem';
import { CompiledModules } from '../../src/campaign/compiled-modules';
import { KeptParses, ModuleParser, ParseCache, TextHash, VocabularyContext } from '../../src/lang/index';

// What the process keeps of what it parsed holds each source once, where it is read, and never again as a key
// (OR-1742: the parses' and the compiled modules' keys had been their texts, 8.6 million characters at an s0 start,
// most of them two bytes wide); and Deem keeps an expression as what evaluating it needs, never its ohm match and the
// matcher's memo table with it (OR-1741: 21.6 MB of an s0 start, 0.4 MB compiled).
type Open = Record<string, unknown>;
describe('the caches of what was parsed', () => {
  it('keep a parse by its text\'s hash, and are kept by how much text', () => {
    const context = VocabularyContext.none.fork();
    const text = 'Module cache_keys "Cache keys" { Relation walked(place). '
      + 'Place far_end "the road’s far end" is room at 0, 0 outdoors. }';
    const declared = [{ at: 0, field: { field: 'note', value: 'x'.repeat(400) } }] as never;
    const key = KeptParses.key(context, text, declared);
    expect(key).toContain(TextHash.of(text));
    expect(key).not.toContain('far_end');
    expect(key.length).toBeLessThan(120);
    const module = ModuleParser.parseWithin(context, text);
    expect(ParseCache.get(context, KeptParses.key(context, text), text.length)).toEqual(module);
    const parsed = (ParseCache as unknown as Open).parsed as Map<string, unknown>;
    expect([...parsed.keys()].some(k => k.includes('far_end'))).toBe(false);
    const sizes = (ParseCache as unknown as Open).sizes as Map<string, number>;
    expect(sizes.get(KeptParses.key(context, text))).toBe(text.length);
  });
  it('keep a compiled module by its texts\' hashes', () => {
    const texts = ['Module a "A" { Relation one(place). }', 'Module a "A" { Relation two(place). }'];
    const key = CompiledModules.key(VocabularyContext.none, 'edition', texts);
    expect(key).not.toContain('Relation');
    expect(key).toContain(texts.map(t => TextHash.of(t)).join('\u0001'));
    expect(CompiledModules.key(VocabularyContext.none, 'edition', [texts[1]!, texts[0]!])).not.toBe(key);
  });
  it('keep a Deem expression compiled, no match or memo table with it', () => {
    const deem = new Deem({ seed: 'cache-keys' });
    expect(deem.evaluate('1 + 2 * 3')).toBe(7);
    const compiled = (Deem as unknown as Open).compiled as Map<string, Open>;
    const kept = compiled.get('1 + 2 * 3')!;
    expect(Object.keys(kept).sort()).toEqual(['evaluate', 'tree']);
    expect(JSON.stringify(kept.tree)).not.toContain('memoTable');
    expect(((Deem as unknown as Open).interpreted as Map<string, unknown>).has('1 + 2 * 3')).toBe(false);
  });
});
