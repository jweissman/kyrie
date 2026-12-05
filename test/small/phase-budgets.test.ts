import { describe, expect, it } from 'bun:test';
import { Ratchets } from '../../scripts/ratchet-ledger';

describe('Gate 3 phase budgets', () => {
  it('holds compile and bind ceilings in the shared quality ledger', () => {
    const ledger = Ratchets.read('ratchets.json');
    expect(ledger['quality.local.compile']).toEqual({ direction: 'min', value: 941 });
    expect(ledger['quality.local.bind']).toEqual({ direction: 'min', value: 8.1 });
  });
});
