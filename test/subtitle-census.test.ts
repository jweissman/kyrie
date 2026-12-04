import { describe, expect, it } from 'bun:test';
import { SubtitleCensus } from '../scripts/subtitle-census';

// Never repeat onscreen (the owner, 30 November, night: "We should use subtitles to unpack what the action item is,
// not to mostly repeat its text"): over every row of the census walks (the warrior's golden walk, the gold-follower,
// the wanderer and the adversary on s0, and the lives creation offers on s0), at its intent and at its title, the
// words a second look says under it and its note beside it never begin with its words or mostly repeat them
// (RowDepth.repeats). The count is kept by the ratchet (ratchets.json), which
// may only fall; it was 51 before RowDepth said what a title says beyond its intent instead of the title again, and is
// 0. Its fragment is test/small/row-depths.
describe('the words under a row across the walks', () => {
  it('refuses to update its ratchet from a partial walk', async () => {
    await expect(SubtitleCensus.main(['--only', 'golden', '--write'])).rejects.toThrow('partial subtitle walk');
  });
  it('say its words again no more often than the ratchet keeps', async () => {
    const census = await SubtitleCensus.walked(), found = [...census.found.values()];
    expect(census.rows.size).toBeGreaterThan(100);
    expect(found.length <= SubtitleCensus.kept() ? [] : found.map(f => `${f.walk}#${f.turn} ${f.label} | ${f.said}`))
      .toEqual([]);
  }, 300000);
});
