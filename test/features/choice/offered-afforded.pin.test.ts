import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { CoinReading } from '../../../src/presentation/coin-reading';
import { PlayerFrame } from '../../../src/presentation/player-frame';
import { Withheld } from '../../../src/ui/withheld';

// Nothing offered that cannot be afforded (the owner's play, 30 November: "Unaffordable tasks, items and companions
// must not be offered … the engine should simply not offer an act that isn't valid"), and Trade not led with where
// nothing worth trading is ("Promote one-shots (rope, rations, lanterns) instead, and only when they are useful"). On
// the reference seed, one warrior come into Oakhythe, played once.
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
const labels = (s: Said) => s.offer.primary.map(o => o.label);
describe('Choice & Consequence › Nothing offered that cannot be paid for', () => {
  it('leads a trader with Trade only for a trade worth making, draws nothing dearer than the purse', async () => {
    const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Aud']));
    // Re-pinned on purpose: OR-8722's rename in the library's Common (Oakhythe is Streamhold).
    // Levan is the trader at the village's gate since 28 December (DR-510).
    await j.play('>s1_shop');
    const r = new Runner(j.session), talk = () => r.ask(JSON.stringify({ act: 'talk:region__s1_merchant' }));
    // A torch, a candle and two rations carried, and nothing found to sell: what Levan says leads, and Trade, bearing
    // no colour, stands after it where there is room (DR-405; until 24 December it had waited a page down).
    const first = said(await talk()), trade = first.offer.primary.find(o => o.label === 'Trade');
    expect(labels(first).at(-2)).toBe('Trade');
    expect(trade?.aspects).toEqual([]);
    // Without a light (the torch and the candle set down), the cheapest light stands before Trade, one row, the
    // purchase itself, as many as last a day below where the purse has them (OR-13726); and the place leads Levan's
    // row with it. (It stood in Trade's place until 29 December, when the leave of a talk gave up its row: DR-332.)
    for (const step of ['a torch: Set down here', 'a candle: Set down here']) { await j.step(step); }
    const lit = labels(said(await talk()));
    const lights = lit.filter(l => /^Buy \S+ (torch|candle)/.test(l));
    expect(lights).toHaveLength(1);
    expect(lit.indexOf(lights[0]!)).toBeLessThan(lit.indexOf('Trade'));
    // An empty purse at the town's inn: a penny a hand at Morwen's table is read as short, and not drawn; only a
    // counter's dear wares are kept, for its own page.
    await j.play('>s3_taproom');
    j.coin(0);
    const c = j.campaign;
    expect(CoinReading.read(c).some(s => s.action.schema === 'region__s3_cards_sit')).toBe(true);
    const withheld = Withheld.rows(c, PlayerFrame.of(c).rows).filter(w => w.wanting?.startsWith('It costs'));
    expect(withheld.some(w => w.action.schema === 'region__s3_cards_sit')).toBe(false);
    expect(withheld.every(w => Withheld.browsed.has(w.action.schema ?? ''))).toBe(true);
    expect(j.choices().some(o => /deal you in/.test(o.label))).toBe(false);
  }, 60000);
});
