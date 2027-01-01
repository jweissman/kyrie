import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { RegionWoods } from '../../src/world/region-woods';
import type { Settlement } from '../../src/world/region-writer';
import { Tiny } from '../support/tiny';

// Whoever says "bring me one" takes it from a company that has one (OR-13153; impatient-presser-v3-10, P12 to P17):
// "Bring me a bunch of woundwort," said Aiden, "and I'll make you a healing draught", and in the same breath "I've seen
// the green in your pack": the gatherer's thanks of that morning. None of five pages of talk took it, for the row asked
// for a bunch the company had picked itself. The woods as a country writes them (RegionWoods), a green and a herb-wife.
const woods = [
  'Place n "Newmeet" is settlement.', 'Place n_green "the market-place" is room within n outdoors.',
  'Place n_ud_site "the barrow" is site within n.', 'Place elsewhere "somewhere else" is room.',
  'Person n_innkeeper "Sable" at n_green { Role "herb-wife". Ancestry human. Peaceable. }',
  'Person n_priest "Ida" at n_green { Role "shrine-keeper". Ancestry human. Peaceable. }',
  'Thing sky "the sky" at n is scenery { State weather_fair "Fair.". State weather_rainy "Rain.". }',
  'Initially Assert state(sky, weather_fair).',
  ...RegionWoods.lines({ id: 'n', name: 'Newmeet' } as Settlement,
    { w: 'n_ud', site: 'the barrow', old: 'the Barrow-Kin', sky: ['fair', 'rainy'] }),
  'Action given "Take the gatherer\'s herbs" at n_green { Requires able(actor). Time 0. On success { Give herbs to actor. } }',
  'Company party "You" of 1 at n_green.', 'Goal false.'].join('\n');
const steep = '^Have your herbs steeped for a draught$';
// Where a country's texts ask for a thing to be brought, and the words of the same text, or of the one that stages it,
// by which it is taken: a row that spends it, or a price put on it.
const kept: Record<string, [text: string, taken: RegExp]> = {
  'town/woods.kyrt': ['town/woods.kyrt', /Action \{t\}_wood_steep\([^]*?Spend herbs from actor/],
  'works/keep.kyrt': ['works/keep.kyrt', /Set pays\(\{merchant\}, \{rich\}\)/],
  'works/galleries.kyrt': ['works/galleries.kyrt', /Set pays\(\{merchant\}, \{common\}\)/],
  ...Object.fromEntries(['deep', 'barrow', 'singing', 'waterworks'].map(f =>
    [`deep/${f}.json`, ['deep/sites.kyrt', /Set pays\(\{merchant\}, \{kind\}\)/]])),
  'deep/powers.json': ['deep/rivals.kyrt', /Set pays\(\{head\}, \{kind\}\)/] };
describe('one who asks for a thing to be brought', () => {
  it('takes it from a company that has it in its pack already, once, and after that picked fresh', async () => {
    const t = await Tiny.start(woods, { horizon: ['probing', 'inhabitants', 'belongings'], unread: true });
    await t.play('gatherer', 'Talk to Sable', '^Say you have come for herbs');
    expect(t.journey.latest).toContain('Bring me a bunch of woundwort');
    await t.play('?^Say you do not know');
    expect(t.journey.offers(steep)).toBe(true);
    await t.play(steep);
    expect(t.journey.latest).toContain("'Fresh picked, the next time.'");
    // A second of the dealer's own dried bunches, at a coin each, is no second draught.
    await t.play('?Take your leave', 'gatherer', 'Talk to Sable');
    expect(t.journey.offers(steep)).toBe(false);
  }, 30_000);
  it('has something in the same text that takes it, wherever a country asks', () => {
    const asks = /\b[Bb]ring (?:me|us) (?:an?|any|back|good|bad|what|star-iron|\{prize\})(?!\w)/;
    const read = (f: string) => readFileSync(`data/generation/${f}`, 'utf8');
    const texts = [...new Glob('{scenes,town,works,deep,wild}/*.{kyrt,json}').scanSync('data/generation')].sort();
    expect(texts.filter(f => asks.test(read(f)))).toEqual(Object.keys(kept).sort());
    expect(Object.values(kept).filter(([text, taken]) => !taken.test(read(text))).map(([text]) => text)).toEqual([]);
  });
});
