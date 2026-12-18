import { describe, expect, it } from 'bun:test';
import { PurchaseCompare } from '../../src/ui/purchase-compare';

// A ware beside what the buyer has on says "your" once (OR-10161, careful-reader-v3-4: "as good as your your bow").
describe('a purchase compared', () => {
  it('names a thing worn "your" once, its article or its own "your" given up', () => {
    expect(['your shortbow', 'a longsword', 'the leather armor', 'chain mail'].map(n => PurchaseCompare.yours(n)))
      .toEqual(['your shortbow', 'your longsword', 'your leather armor', 'your chain mail']);
  });
});
