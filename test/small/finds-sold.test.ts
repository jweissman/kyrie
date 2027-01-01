import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { TradeQuestion } from '../../src/frame/trade-question';
import { Attending } from '../../src/presentation/attending';
import { ChoiceKind } from '../../src/presentation/choice-kind';
import { SceneModel } from '../../src/presentation/scene';
import { TalkFocus } from '../../src/presentation/talk-focus';

// All that was found, sold in one act to whoever here buys such things (belongings.kyr's sell_finds, OR-13283): nine
// finds of ninety coin had been nine presses of a warrior's homecoming. The row says how many they are and the coin,
// and what each is before it is pressed. What is worn or could be, and what an aim or somebody else still asks after,
// is left out; and each thing is still sold by itself.
const market = (...facts: string[]) => `
  Place town "Hythe" is settlement. Place gate "the gate" is room within town outdoors.
  Place shop "the store" is room within town indoors. Place den "the den" is region outdoors.
  Passage shop_door "the store's door" is door between gate and shop.
  Passage track "the track" is path between gate and den taking 20 minutes.
  Kind ore "a lump of star-iron" is treasure worth 8.
  Person osk "Osk" at gate { Role "a trader". Ancestry human. Peaceable. Pronouns he. }
  Person mabel "Mabel" at shop { Role "a jeweller". Ancestry human. Peaceable. Pronouns she. }
  Initially Assert buysValuables(osk). Initially Set quantity(osk, gold) to 500. Initially Set pays(osk, ore) to 7.
  Item gem is aquamarine at den. Item ring is garnet at den. Item lump_a is ore at den. Item lump_b is ore at den.
  Item jerkin is leather at den.
  Relation told(group).
  Company party "You" of 1 at den. Initially Set quantity(party, gold) to 10.
  ${facts.join('\n  ')}
  Goal false.`;
const home = async (...facts: string[]) => {
  const t = await Tiny.start(market(...facts), { horizon: ['services', 'inhabitants', 'people'], unread: true });
  await t.play('^Gather up', '^To the gate|^To Hythe|^Enter Hythe');
  expect(t.where()).toBe('t__gate');
  return t;
};
const sales = (t: Tiny) => t.screen.people.flatMap(p => ChoiceKind.leaves(p.acts)).filter(a => /^sell/.test(a.does ?? ''));
// The same, as the talk's Trade reads them.
const offers = (t: Tiny) => Attending.all(Attending.place(SceneModel.build(t.screen)).subjects.flatMap(s => s.choices))
  .filter(c => /^sell/.test(c.does ?? ''));
const all = (t: Tiny) => sales(t).find(a => a.does === 'sell_finds');
const purse = (t: Tiny, who = 'party') => t.journey.measure('quantity', who, 'gold');
describe('all that was found, sold at once', () => {
  it('is one row that says how many and the coin, and what each is before it is pressed', async () => {
    const t = await home(), row = all(t)!;
    expect([row.label, row.price]).toEqual(['Sell the 4 things you found — 169 coin', 169]);
    expect(row.about).toBe('An aquamarine at 125 coin, a garnet at 30 coin and two lumps of star-iron at 7 coin each.');
    // Beside each thing by itself.
    expect(sales(t).map(a => a.label)).toContain('Sell a garnet — 30 coin');
  });
  it('comes first of what the buyer would buy, in Trade opened on that side', async () => {
    const t = await home(), { sales: offered, rest } = TalkFocus.parted(offers(t));
    const { rows } = TradeQuestion.rows({ sales: offered, services: rest, wares: [], short: [] },
      { page: 0, who: 'Osk', purse: 10 });
    expect(rows[0]!.label).toStartWith('Sell the 4 things you found');
    expect(rows.map(r => r.label)).toContainEqual(expect.stringContaining('Sell a garnet'));
  });
  it('brings that coin from the buyer, gives them every thing, and says so', async () => {
    const t = await home();
    await t.perform(all(t)!.command!);
    expect([purse(t), purse(t, 't__osk')]).toEqual([179, 331]);
    expect(t.world.related('keeps', 't__osk').map(r => r.args[1]).sort()).toEqual(['t__gem', 't__lump_a', 't__lump_b', 't__ring']);
    const told = t.leaf.exchange!.lines.map(l => l.text).join(' ');
    expect(told).toContain('two lumps of star-iron');
    expect(told).toContain('169 coin');
    // What could be worn went into the pack with the rest, and stays there.
    expect(t.world.test({ kind: 'call', name: 'carries', args: ['party', 't__jerkin'] })).toBe(true);
    expect(all(t)).toBeUndefined();
  });
  it('goes as far as the buyer\'s coin does, the dearest first', async () => {
    const t = await home('Initially Set quantity(osk, gold) to 134.');
    expect(all(t)!.about).toBe('An aquamarine at 125 coin and a lump of star-iron at 7 coin.');
    await t.perform(all(t)!.command!);
    expect([purse(t), purse(t, 't__osk')]).toEqual([142, 2]);
  });
  it('leaves out what an aim held asks after, what its person buys, and what a story asks for by name', async () => {
    const left = async (...facts: string[]) => all(await home(...facts))?.about;
    expect(await left('Objective ring_home when carries(party, ring) toward mabel "Bring the garnet to Mabel.".'))
      .not.toContain('garnet');
    expect(await left('Initially Assert wants(mabel, ore). Objective iron when not told(party) toward mabel "See Mabel.".'))
      .not.toContain('star-iron');
    expect(await left('Topic gems with mabel "Show Mabel the gem" when holding(actor, aquamarine) once { Says "Fine.". }'))
      .not.toContain('aquamarine');
    // But not what is asked of whoever has bought one (28 December: five lumps of star-iron were five presses).
    expect(await left(`Topic rest with osk "Ask Osk where the rest went" when keeps(osk, ?o) and itemKind(?o, ore) once {
      Says "Down.". }`)).toContain('two lumps of star-iron');
  });
  it('leaves out what somebody of the town has named a better price for', async () => {
    expect(all(await home('Initially Set pays(mabel, ore) to 9.'))!.about).not.toContain('star-iron');
  });
  it('is not offered for one thing, which is sold by itself, nor by one who will not deal', async () => {
    const t = await home('Initially Set quantity(osk, gold) to 125.');
    expect([all(t), sales(t).length > 0]).toEqual([undefined, true]);
    expect(all(await home('Initially Retract buysValuables(osk). Initially Set pays(osk, ore) to 0.'))).toBeUndefined();
  });
  // "Sell the 0 things you found" had led a counter shut from end to end (r6-0101e-impatient, T19: OR-14270).
  it('is no row of a buyer who will not serve the company: each thing by itself is shown refused', async () => {
    const t = await home('Initially Assert refusesService(osk, party).');
    expect(all(t)).toBeUndefined();
    expect(sales(t).map(a => [a.label.startsWith('Sell a garnet'), !!a.disabled])).toContainEqual([true, true]);
  });
});
