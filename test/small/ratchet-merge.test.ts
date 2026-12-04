import { describe, expect, it } from 'bun:test';
import { RatchetMerge } from '../../scripts/ratchet-merge';
import { Ratchets } from '../../scripts/ratchets';

describe('ratchet ledger merge', () => {
  const base = { falling: { direction: 'min' as const, value: 10 }, rising: { direction: 'max' as const, value: 10 } };
  it('keeps the stronger value for each direction', () => {
    const ours = { falling: { direction: 'min' as const, value: 8 }, rising: { direction: 'max' as const, value: 11 } };
    const theirs = { falling: { direction: 'min' as const, value: 9 }, rising: { direction: 'max' as const, value: 12 } };
    expect(RatchetMerge.merge(base, ours, theirs)).toEqual({ falling: ours.falling, rising: theirs.rising });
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
  it('measures a removed category at zero', () => {
    expect(Ratchets.falling('canon-ports', {})['canon-ports.resolution']).toEqual({ direction: 'min', value: 0 });
  });
});