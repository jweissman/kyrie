import { describe, expect, it } from 'bun:test';
import { DoneReceiptPrototype } from '../../scripts/research/done-receipt-prototype';

describe('the done receipt prototype', () => {
  it('records only a successful once action and keeps it across save, restore and replay', () => {
    const prototype = new DoneReceiptPrototype();
    expect(prototype.commit('mend_roof', {}, 'failure', 1)).toBeUndefined();
    expect(prototype.done('mend_roof', {})).toBe(false);

    const receipt = prototype.commit('mend_roof', {}, 'success', 2);
    expect(receipt).toMatchObject({ action: 'mend_roof', outcome: 'success', sequence: 2 });
    expect(prototype.done('mend_roof', {})).toBe(true);

    const saved = JSON.parse(JSON.stringify(prototype.save()));
    const restored = new DoneReceiptPrototype().restore(saved);
    expect(restored.done('mend_roof', {})).toBe(true);
    expect(restored.done('mend_roof', { actor: 'someone_else' })).toBe(false);
  });

  it('separates parameterized actions and never creates a done_<id> latch', () => {
    const prototype = new DoneReceiptPrototype();
    prototype.commit('deliver', { town: 'a1', rider: 'wenna' }, 'success', 3);
    prototype.commit('deliver', { town: 'b2', rider: 'wenna' }, 'success', 4);

    expect(prototype.done('deliver', { rider: 'wenna', town: 'a1' })).toBe(true);
    expect(prototype.done('deliver', { town: 'c3', rider: 'wenna' })).toBe(false);
    expect(prototype.save().some(r => r.action.startsWith('done_'))).toBe(false);
  });
});
