import { describe, expect, it } from 'bun:test';
import { QuantityOrigins } from '../../../scripts/quantity/origins';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › Every life finds the deep (the owner's play
// of 28 November: "I kept wandering about looking for a dungeon or anything meaningful to do"; register OR-1972). Each
// life the creation page offers in the reference country, begun and followed by the page's leads alone, stands at the
// stair under the fallen stones within a dozen moves: its first errand, or the step after it, sends the company up
// into the old woods and down. The brothers' errand, the life creation gives most often, had been told the door
// between the stones and no way to them, so that nothing in the town was gold, and the shops and the landing were
// walked first (20 moves); come over the hills had slept a night at the shrine on the way (17 moves, eleven hours).
describe('World › Every life finds the deep', () => {
  it('leads every life creation offers on s0 to the stair under the fallen stones within twelve moves', async () => {
    const offered = await QuantityOrigins.offered('s0');
    expect(offered.length).toBeGreaterThanOrEqual(5);
    const found = await QuantityOrigins.run(['s0']);
    expect(found.map(f => f.origin)).toEqual(offered);
    expect(found.filter(f => f.moves === null || f.moves > 12).map(f => `${f.origin} ${f.moves}`)).toEqual([]);
  }, 120000);
});
