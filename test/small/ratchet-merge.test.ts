import { describe, expect, it } from 'bun:test';
import { RatchetMerge } from '../../scripts/ratchet-merge';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { RatchetEdges } from '../../scripts/ratchet-edges';
import { ReadsRatchets } from '../../scripts/performance/reads-ratchets';
import { KnowledgeRatchets } from '../../scripts/knowledge-ratchets';

describe('ratchet ledger merge', () => {
  const base = { falling: { direction: 'min' as const, value: 10 }, rising: { direction: 'max' as const, value: 10 } };
  it('keeps the stronger value for each direction', () => {
    const ours = { falling: { direction: 'min' as const, value: 8 }, rising: { direction: 'max' as const, value: 11 } };
    const theirs = { falling: { direction: 'min' as const, value: 9 }, rising: { direction: 'max' as const, value: 12 } };
    expect(RatchetMerge.merge(base, ours, theirs)).toEqual({ falling: ours.falling, rising: theirs.rising });
  });
  it('writes one key per line in locale-independent order', () => {
    const text = Ratchets.text({ z: base.falling, A: base.rising, a: base.falling });
    expect(text.split('\n').slice(1, 4).map(line => JSON.parse(`{${line.replace(/,$/, '')}}`)))
      .toEqual([{ A: base.rising }, { a: base.falling }, { z: base.falling }]);
  });
  it('rejects weakening and incompatible directions, by the key', () => {
    expect(() => RatchetMerge.merge(base, { ...base, falling: { direction: 'min', value: 11 } }, base))
      .toThrow('Weakened ratchet: falling');
    expect(() => RatchetMerge.merge(base, base, { ...base, rising: { direction: 'max', value: 9 } }))
      .toThrow('Weakened ratchet: rising');
    expect(() => RatchetMerge.merge(base, base, { ...base, rising: { direction: 'min', value: 10 } }))
      .toThrow('Incompatible ratchet: rising');
    expect(() => RatchetMerge.merge({}, { a: base.falling }, { a: { direction: 'max', value: 10 } })).toThrow();
  });
  // OR-8609: the cases of 14 December's four stopped rebases, each resolved by hand to main's file.
  const min = (value: number) => ({ direction: 'min' as const, value });
  const max = (value: number) => ({ direction: 'max' as const, value });
  it('keeps a key new on either side, and the stricter of one new on both', () => {
    expect(RatchetMerge.merge({}, { a: base.falling }, { b: base.rising }))
      .toEqual({ a: base.falling, b: base.rising });
    const main = { kept: min(5) }, branch = { kept: min(5), 'quantity.texts': min(21159), 'quantity.words': min(9) };
    expect(RatchetMerge.merge(main, main, branch)).toEqual(branch);
    expect(RatchetMerge.merge({}, { a: min(4), b: max(4) }, { a: min(3), b: max(5) }))
      .toEqual({ a: min(3), b: max(5) });
  });
  it('takes a value lowered on one side and unchanged on the other', () => {
    const fork = { 'layers.player->setting': min(20), 'canon-reads.player creature': min(4) };
    const lowered = { ...fork, 'layers.player->setting': min(12) };
    expect(RatchetMerge.merge(fork, fork, lowered)).toEqual(lowered);
    expect(RatchetMerge.merge(fork, lowered, fork)).toEqual(lowered);
  });
  it('takes the stricter for its direction where both sides changed a key', () => {
    const fork = { 'quality.local.readings': min(224), 'perk-map.boosted': max(10) };
    const main = { 'quality.local.readings': min(223), 'perk-map.boosted': max(12) };
    const branch = { 'quality.local.readings': min(220), 'perk-map.boosted': max(11) };
    expect(RatchetMerge.merge(fork, main, branch)).toEqual({ 'quality.local.readings': min(220),
      'perk-map.boosted': max(12) });
    expect(RatchetMerge.both(fork, main, branch)).toEqual(['perk-map.boosted', 'quality.local.readings']);
    expect(RatchetMerge.remeasure(RatchetMerge.both(fork, main, branch)))
      .toEqual(['bun scripts/quality/quality.ts --update']);
  });
  it('removes a key removed on one side and unchanged on the other, and keeps one tightened against a removal', () => {
    const moved = 'knowledge-door.["src/ui/services.ts","facts"]';
    const fork = { [moved]: min(2), kept: min(5) };
    expect(RatchetMerge.merge(fork, { kept: min(5) }, { ...fork, kept: min(4) })).toEqual({ kept: min(4) });
    expect(RatchetMerge.merge(fork, { ...fork, kept: min(4) }, { kept: min(5) })).toEqual({ kept: min(4) });
    expect(RatchetMerge.merge(fork, { kept: min(5) }, { ...fork, [moved]: min(1) }))
      .toEqual({ [moved]: min(1), kept: min(5) });
    expect(RatchetMerge.merge(fork, { kept: min(5) }, { kept: min(5) })).toEqual({ kept: min(5) });
    expect(() => RatchetMerge.merge(fork, { kept: min(5) }, { ...fork, [moved]: min(3) })).toThrow();
  });
  // OR-8706: December's stops on a weakening that was none against main (scripts/ratchet-merge.ts, the bar).
  it('reads a weakening against main\'s own ledger where it is given', () => {
    const at = (value: number) => ({ words: min(value) });
    expect(RatchetMerge.merge(at(80), at(80), at(84), at(100))).toEqual(at(84));
    expect(() => RatchetMerge.merge(at(80), at(80), at(84))).toThrow('Weakened ratchet: words (theirs 80 -> 84');
    expect(() => RatchetMerge.merge(at(80), at(80), at(101), at(100))).toThrow('Weakened ratchet: words');
    expect(RatchetMerge.merge(at(100), at(120), at(100), at(120))).toEqual(at(120));
    expect(() => RatchetMerge.merge(at(100), at(120), at(90), at(120))).toThrow('Weakened ratchet: words (ours');
    // A key the branch brought and main never had; one main removed is not the branch's to weaken.
    expect(RatchetMerge.merge(at(80), at(80), at(84), {})).toEqual(at(84));
    expect(() => RatchetMerge.merge(at(80), {}, at(84), {})).toThrow('Weakened ratchet: words');
  });
  it('takes an exact count moved on one side as a recount, and refuses one moved two ways', () => {
    const at = (value: number) => ({ 'reads-census.held.max': max(value), 'reads-census.held.min': min(value) });
    expect(RatchetMerge.merge(at(585), at(585), at(584))).toEqual(at(584));
    expect(RatchetMerge.merge(at(585), at(586), at(585))).toEqual(at(586));
    expect(() => RatchetMerge.merge(at(585), at(584), at(583))).toThrow('Exact count moved on both sides');
    const band = { 'x.max': max(3), 'x.min': min(9) };
    expect(() => RatchetMerge.merge(band, band, { ...band, 'x.max': max(2) })).toThrow('Weakened ratchet: x.max');
  });
  it('names every key it refuses, and what a ledger holds weaker than main\'s', () => {
    const main = { a: min(1), b: max(5), c: min(3) }, now = { a: min(2), b: max(4), c: min(2), d: min(9) };
    expect(() => RatchetMerge.merge(main, main, now)).toThrow(/ a \(.*; .* b \(/);
    expect(RatchetMerge.loosened(main, now)).toEqual(['a 1 -> 2', 'b 5 -> 4']);
  });
  it('never raises a falling limit or lowers a rising limit', () => {
    const ledger = Ratchets.read('ratchets.json');
    for (const [key, ratchet] of Object.entries(ledger)) {
      const ancestor = { [key]: ratchet };
      const weakened = ratchet.direction === 'min'
        ? { [key]: { direction: 'min' as const, value: ratchet.value + 1 } }
        : { [key]: { direction: 'max' as const, value: ratchet.value - 1 } };
      expect(() => RatchetMerge.merge(ancestor, weakened, ancestor)).toThrow();
    }
  });
  it('gives no line to a count at none in a census held at none, and keeps every other', () => {
    const ledger = { 'layers.a -> b': min(0), 'layers.c -> d': min(1), 'quality.ci.told': min(0), 'item-pipeline.x': max(0) };
    expect(Object.keys(JSON.parse(Ratchets.text(ledger)) as object))
      .toEqual(['item-pipeline.x', 'layers.c -> d', 'quality.ci.told']);
    const kept = Ratchets.read('ratchets.json');
    expect(Object.keys(kept).filter(key => RatchetMerge.ruled(key, kept[key]!))).toEqual([]);
  });
  it('takes a new key into such a census only as a move within it, and says one brought from none', () => {
    const kept = { 'canon-reads.a': min(3), 'corpus.read': min(9) };
    expect(RatchetMerge.brought(kept, { ...kept, 'canon-reads.b': min(1) })).toEqual(['canon-reads.b']);
    expect(RatchetMerge.brought(kept, { ...kept, 'canon-reads.a': min(1), 'canon-reads.b': min(2) })).toEqual([]);
    expect(RatchetMerge.brought(kept, { ...kept, 'untimed-specs': min(4) })).toEqual([]);
    expect(RatchetMerge.loosened(kept, { ...kept, 'canon-reads.b': min(1) })).toEqual(['canon-reads.b 0 -> 1']);
  });
  it('only removes known forbidden edges, never exchanges or restores one', () => {
    const kept = { first: 1, removed: 0 };
    expect(RatchetEdges.measure(kept, [])).toEqual({ first: 0, removed: 0 });
    expect(() => RatchetEdges.measure(kept, ['new'])).toThrow();
    expect(() => RatchetEdges.measure(kept, ['removed'])).toThrow();
  });
  it('updates census improvements while holding the exact rule count', () => {
    const ledger = Ratchets.read('ratchets.json');
    // Read from the ledger as it is kept, so that a census written back does not move what this asks.
    const kept = (name: string) => ledger[`reads-census.${name}`]!.value;
    const now = { held: kept('held.min'), rules: kept('rules') - 45, groundings: kept('groundings'),
      nothing: kept('nothing') + 1, unmet: kept('unmet') + 2, attackUnmet: kept('attackUnmet') };
    expect(ReadsRatchets.improvements(ledger, now)).toEqual({
      'reads-census.rules': { direction: 'min', value: now.rules },
      'reads-census.unmet': { direction: 'max', value: now.unmet },
    });
    expect(() => ReadsRatchets.improvements(ledger, { ...now, held: now.held + 1 })).toThrow();
  });
  it('refuses new or restored knowledge reads', () => {
    const key = KnowledgeRatchets.key('src/example.ts', 'world');
    const kept = { [key]: { direction: 'min' as const, value: 1 } };
    expect(KnowledgeRatchets.improvements(kept, {})[key]).toEqual({ direction: 'min', value: 0 });
    expect(() => KnowledgeRatchets.improvements(kept, { 'src/example.ts': { world: 2 } })).toThrow();
    expect(() => KnowledgeRatchets.improvements({}, { 'src/example.ts': { world: 1 } })).toThrow();
  });
});