import { describe, expect, it } from 'bun:test';
import { WindowTable } from '../../support/window-table';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Pleasure › Fog's odds, by play (OR-2533: the
// procgen lineage study's lesson from Verdigris, a card set balanced by simulated play; doc/design/
// arcana-2026-11-29.md).
// Hands of Fog dealt headlessly, ten tables of eight, played honestly (watch her hands, then play straight), carrying
// each card of the arcana and none (scripts/table-odds.ts plays more). Each card's shift of the share won over none is
// held within its band: at least five points (the owner: "the possession of any card for now improves your chances at
// play"), at most thirty-five (no card makes the table a purse). A black card's hands are counted until it is taken.
// About thirty seconds: CI's suite and the night's, not the push lane's (test/lanes.json).
describe('Pleasure › Fog\'s odds, by play', () => {
  it('shifts the share won by each card carried within its band', async () => {
    const none = await WindowTable.odds([], 10, 8);
    expect(none.share).toBeGreaterThan(0.35);
    expect(none.share).toBeLessThan(0.75);
    for (const card of WindowTable.cards) {
      const o = await WindowTable.odds([card], 10, 8), shift = o.share - none.share;
      expect({ card, within: shift >= 0.05 && shift <= 0.35 }).toEqual({ card, within: true });
    }
  }, 120000);
});
