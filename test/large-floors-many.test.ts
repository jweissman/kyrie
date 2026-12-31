import { expect, it } from 'bun:test';
import { GreatHouse } from './support/great-house';

// What test/large-floors holds of sixteen keys, of two hundred (OR-13971): the night's, for its length.
it('two hundred floors of many rooms are laid by their parts, and can be walked', () => {
  expect(Array.from({ length: 200 }, (_, n) => GreatHouse.wrong(n)).flat()).toEqual([]);
}, 180_000);
