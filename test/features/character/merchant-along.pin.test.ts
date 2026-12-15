import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { AnswerCensus } from '../../../scripts/answer-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A town's merchant got to know, and
// asked along (the owner's play, 30 November: "I'd love to travel with this little merchant by my side. I'd fight for
// her"). In a1's Lowmouth, Mik of the salt-house: once Mik has said what the matter is, where home was, where next and
// the trade can each be asked, each answered in three sentences or fewer; all three heard, Mik can be asked along, for
// twenty coin to cover the counter. Short of it, the hire is not offered; paid, Mik travels with the company, and the
// salt-house's counter goes too.
describe('Character › A town\'s merchant got to know, and asked along', () => {
  it('tells where home was, where next and the trade, then comes along for twenty coin, the counter shut', async () => {
    const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 'a1', '--as', 'human/warrior/Aud']));
    // Re-pinned on purpose: OR-8722's rename in the library's Common (Lowmouth is Riverview).
    for (const step of ['To the landing at Riverview', 'To Mik\'s salt-house']) { await j.step(step); }
    // Nothing of them asked before Mik has said what the matter is: no grounds for it.
    expect(j.offers('Ask Mik where home was')).toBe(false);
    await j.step('Ask Mik what the matter is');
    for (const ask of ['Ask Mik where home was', 'Ask Mik where next', 'Ask Mik about the trade']) {
      expect(j.offers('Ask Mik to come along')).toBe(false);
      const said = (await j.step(ask)).replace(/^.*?(?=‘|')/s, '');
      expect(AnswerCensus.sentences(said)).toBeLessThanOrEqual(3);
    }
    expect(await j.step('Ask Mik to come along')).toMatch(/Twenty coin to cover the counter/);
    // Twelve coin in the purse: the hire is not offered (nothing dearer than the purse).
    expect(j.offers('Ask Mik to join the company')).toBe(false);
    const buys = () => j.choices().filter(o => /^Buy/.test(o.label)).length;
    expect(buys()).toBeGreaterThan(0);
    j.coin(30);
    await j.step('Ask Mik to join the company');
    expect(j.holds('travelsWith', 'region__s1_merchant', 'party')).toBe(true);
    expect(j.measure('quantity', 'party', 'gold')).toBe(10);
    // The counter goes with Mik: nothing of the salt-house is bought here now.
    expect(buys()).toBe(0);
  }, 60000);
});
