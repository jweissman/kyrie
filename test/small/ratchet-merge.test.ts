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
  it('rejects weakening, deletion and incompatible directions', () => {
    expect(() => RatchetMerge.merge(base, { ...base, falling: { direction: 'min', value: 11 } }, base)).toThrow();
    expect(() => RatchetMerge.merge(base, { rising: base.rising }, base)).toThrow();
    expect(() => RatchetMerge.merge(base, base, { ...base, rising: { direction: 'min', value: 10 } })).toThrow();
  });
  it('unions independently added keys', () => {
    expect(RatchetMerge.merge({}, { a: base.falling }, { b: base.rising }))
      .toEqual({ a: base.falling, b: base.rising });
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
  it('measures a removed category at zero', () => {
    expect(Ratchets.falling('canon-ports', {})['canon-ports.resolution']).toEqual({ direction: 'min', value: 0 });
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