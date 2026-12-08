import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { Canon } from '../../src/canon/canon';
import { QuantityWorn } from '../../scripts/quantity/worn';

// Something worth saving for between the greater potion and the wand (OR-7390, OR-5443): the first town's dealer keeps
// one wonder worn that makes a body better below, rolled on Deem's keptWonder by the town's own key
// (ReferenceSettlement.wonder), at the catalog's worth, in the gap the town's wares had left between 120 and 250; and
// the world gate's careful player buys it only where it helps the body that wears it.
describe('the first town\'s kept wonder', () => {
  it('is rolled on Deem, a ring of strength or boots of swiftness, priced between 120 and 250', () => {
    const kinds = Array.from({ length: 16 }, (_, n) =>
      (new Content(`town${n}`).generate('keptWonder', {}) as unknown as { kind: string }).kind);
    expect(new Set(kinds)).toEqual(new Set(['ring_of_strength', 'boots_of_swiftness']));
    for (const kind of kinds) {
      const worth = Canon.item(kind)?.value ?? 0;
      expect(worth).toBeGreaterThan(120);
      expect(worth).toBeLessThanOrEqual(250);
    }
  });
  it('is a buy the careful player makes only where it makes the body better', () => {
    expect(QuantityWorn.helps('ring_of_strength')).toBe(true);
    expect(QuantityWorn.helps('boots_of_swiftness')).toBe(true);
    expect(QuantityWorn.helps('helm_of_intellect')).toBe(false);
    expect(QuantityWorn.helps('torch')).toBe(false);
  });
});
