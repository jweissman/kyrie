import { describe, it } from 'bun:test';
import { Stood } from '../support/stood';

// The time an act takes left the company another on the page after it, though the act did nothing to them, and every
// band was weighed again there: two hours waited in which a ward and a candle went out, 552 fights and 774, and a road
// at the end of which the monk was weary, 330 (OR-13222). The host plays them while the page before is read, by the
// time of the act that page leads with and by the dice it will throw.
describe('the bands about a company, once the time of an act has left it otherwise', () => {
  it('are weighed by fights played before the hour their ward runs out in', () =>
    Stood.same(/^t__mend/, { under: 'mage_armored', led: true }), 20_000);
  it('are weighed by fights played before the hour their light burns out in', () =>
    Stood.same(/^t__mend/, { under: 'torchlit', dark: true, led: true }), 20_000);
  it('are weighed by fights played before the hour they grow weary in, though the page led with nothing for it', () =>
    Stood.same(/^t__mend/, { awake: 105 }), 20_000);
  // A cure guessed at by other dice than its own was 792 fights played for nobody.
  it('are weighed by fights played before a cure, by what it will mend', () =>
    Stood.same(/^field_spell\(.*cure/, { calling: 'cleric', hp: 2, led: true }), 20_000);
});
