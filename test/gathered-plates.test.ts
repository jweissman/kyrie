import { describe, expect, it } from 'bun:test';
import { Canon } from '../src/canon/canon';
import { ItemPlates } from '../src/paintings/item-plates';
import { ItemCatalog } from '../src/item-catalog';

// What is gathered from a plant is drawn in the pack (the owner's play of 10 November: flowers gathered had no images):
// by its own plate, else by its plant's painting. Those still with neither are named here, to be painted.
describe('a thing gathered from a plant', () => {
  it('has a picture in the pack, but for those still wanting one', () => {
    // Betony is drawn by its plant's plate (botany viii, 2 December).
    const wanting: string[] = [];
    const undrawn = Object.values(Canon.plants).map(p => p.yields)
      .filter((y): y is string => !!y && !ItemPlates.kind(y, ItemCatalog.canon));
    expect(undrawn).toEqual(wanting);
  });
});
