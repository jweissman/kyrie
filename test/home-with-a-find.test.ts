import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { HonestPlayer } from './support/honest-player';
import { RunnerFidelity } from '../src/cli/runner-fidelity';
import type { CreatureStore } from '../src/creature-store';
import { RowDepth } from '../src/frame/row-depth';

// A company home with a find worth coin is led to whoever in the town would buy it (OR-12210): a row beside the others,
// said by what the thing is and what it would bring, in a deal's green, and gold only where the aim followed is short
// of coin. Kite's warrior had carried an aquamarine worth a hundred and twenty-five coin past its buyer four
// times over, ten coin in her purse (test/town-return).
const hythe = (...facts: string[]) => `
  Place hythe "Hythe" is settlement. Place green "the green" is room within hythe outdoors.
  Place shop "Mabel's shop" is room within hythe indoors. Place inn "the Bell" is room within hythe indoors.
  Place den "the den" is region outdoors. Place mill "the old mill" is region outdoors.
  Passage shop_door "the shop door" is door between green and shop.
  Passage inn_door "the inn door" is door between green and inn.
  Place mine "the mine" is room within hythe underground 1 down.
  Passage adit "the adit" is path between green and mine.
  Passage track "the track" is path between green and den taking 20 minutes.
  Passage road "the road" is road between green and mill taking 60 minutes.
  Place wood "the wood over Hythe" is room within hythe outdoors.
  Passage ride "the ride" is path between green and wood taking 80 minutes.
  Person mabel "Mabel" at shop { Role "a jeweller". Ancestry human. Peaceable. Pronouns she. }
  Person hob "Hob" at inn { Role "innkeeper". Ancestry human. Peaceable. Pronouns he. }
  Topic loan with hob "Pay Hob the thirty coin" when quantity(party, gold) >= 30 and not paid(party) once {
    Says "'That is that,' says Hob.". On discuss { Assert paid(party). Decrease quantity(party, gold) by 30. } }
  Relation paid(group). Relation drowned(entity). Relation raised(group).
  Initially Assert buysValuables(mabel). Initially Set quantity(mabel, gold) to 500.
  Item gem is aquamarine at den.
  Company party "You" of 2 at den. Initially Set quantity(party, gold) to 10.
  Objective far when not been(party, mill) toward mill "Go to {mill}.".
  Objective down when not been(party, mine) toward mine "Go down {mine}.".
  Objective word when not raised(party) toward inn "Have a word at {inn}.".
  ${facts.join('\n  ')}
  Goal false.`;
const start = (...facts: string[]) => Tiny.start(hythe(...facts), { horizon: ['services', 'inhabitants', 'people'],
  party: ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human', classId: 'warrior' })) });
// Home on the green, the gem in the pack.
const home = async (aim: string | undefined, ...facts: string[]) => {
  const t = await start(...facts);
  await t.play('^Take|^Pick up|^Collect', '^To the green|^To Hythe|^Enter Hythe');
  expect(t.where()).toBe('t__green');
  return t.follow(aim);
};
const four = (t: Tiny) => t.glance.acts.map(a => `${a.continues ? '*' : ''}${a.label}`);
const sale = (t: Tiny) => t.glance.acts.find(a => /to sell|Talk to Mabel/.test(a.label));
const purse = (t: Tiny) => t.journey.measure('quantity', 'party', 'gold');

describe('a company home with a find worth coin', () => {
  it('is led to its buyer before it leaves the town, by what the thing is and what it brings, and in green', async () => {
    const t = await home('far');
    expect(four(t).slice(0, 2)).toEqual(["To Mabel's shop, to sell the aquamarine", '*To the old mill']);
    expect([sale(t)!.note, sale(t)!.aspects[0]]).toEqual(['125 coin', 'payoff']);
    // By the page alone: there, sold, and on to the mill with the coin.
    const h = new HonestPlayer(t.session), been: string[] = [];
    for (let i = 0; i < 8 && been.at(-1) !== 't__mill'; i++) { expect(await h.step()).toBe(true); been.push(t.where()!); }
    expect(been).toEqual(['t__shop', 't__shop', 't__green', 't__mill']);
    expect(purse(t)).toBe(135);
  });
  // The way there promises the buyer, not the coin of a sale not yet made (OR-12458: seventy-seven promises in one
  // night's walks had been read as broken).
  it('keeps what that row promises by whoever buys being there', async () => {
    const t = await home('far'), out = await home('far');
    const read = await RunnerFidelity.of(t.glance, async () => (await home('far')).session);
    expect([read.drawn.includes('payoff'), read.broken]).toEqual([true, []]);
    // Mabel gone from the shop by the time the company comes.
    const gone = await RunnerFidelity.of(out.glance, async () => (await home('far', `Rule leaves when at(party, shop)
      and at(mabel, shop) { Retract at(mabel, shop). Assert at(mabel, den). }`)).session);
    expect(gone.broken).toEqual(["To Mabel's shop, to sell the aquamarine: drawn payoff, brought none"]);
  });
  // And from under the town, a leg short of the shop, by coming nearer it (OR-13522).
  it('keeps what the way up from under the town promises, the buyer a street further on', async () => {
    const under = async (...facts: string[]) => {
      const t = await home('down', ...facts);
      await t.play('^Down to the mine');
      expect(t.where()).toBe('t__mine');
      return t;
    };
    const t = await under(), up = t.glance.acts.find(a => /^Up to the green/.test(a.label));
    expect([up?.aspects[0], up?.note]).toEqual(['payoff', '125 coin']);
    const read = await RunnerFidelity.of(t.glance, async () => (await under()).session);
    expect([read.drawn.includes('payoff'), read.broken]).toEqual([true, []]);
  });
  // A reader told to take the bell to Aiden hunted four presses for "To Aiden's house", which had become "To sell the
  // cantor's token" (careful-reader-v3-13, P116 to P121; OR-12757).
  it('keeps the place\'s name where the row is too narrow for both, and says the sale beside it', () => {
    const row = "To Letice's jewel-shop, to sell the sack of grave-goods", { intent, title, says } = RowDepth.of(row);
    expect([RowDepth.intent(row, RowDepth.desk), title]).toEqual([row, row]);
    expect([intent, says]).toEqual(["To Letice's jewel-shop", 'To sell the sack of grave-goods']);
    expect(RowDepth.of("To Aiden's house, to sell the cantor's token").intent).toBe("To Aiden's house");
  });
  it('is led to its buyer before it goes down under the town, whose ground that is', async () => {
    expect(four(await home('down')).slice(0, 2)).toEqual(["To Mabel's shop, to sell the aquamarine", '*Down to the mine']);
  });
  it('is led to its buyer before an aim of the daylight, which the evening takes and the morning gives back', async () => {
    const t = await home('sloes', `Relation light(group).
      Rule dawn when hour(clock) >= 7 and hour(clock) < 18 and not light(party) { Assert light(party). }
      Rule dusk when (hour(clock) < 7 or hour(clock) >= 18) and light(party) { Retract light(party). }
      Objective sloes when light(party) and not been(party, mill) toward mill "Pick the sloes at {mill} by daylight.".`);
    expect(four(t).slice(0, 2)).toEqual(["To Mabel's shop, to sell the aquamarine", '*To the old mill']);
  });
  it('sells to one who has asked something of the company too, the talk before the way out', async () => {
    const t = await home('far', `Topic news with mabel "Ask Mabel for the news" when true once {
        Says "'None. And how was the road?' says Mabel.". }
      Topic fair with mabel "Say it was fair" answering news when true once { Says "'Good,' says Mabel.". }`);
    await t.play("^To Mabel's shop", '^Ask Mabel for the news', '^To the green', "^To Mabel's shop");
    expect(four(t).slice(0, 2)).toEqual(['Talk to Mabel', '*To the green']);
    const h = new HonestPlayer(t.session);
    for (let i = 0; i < 6 && purse(t) < 100; i++) { expect(t.where()).toBe('t__shop'); await h.step(); }
    expect(purse(t)).toBe(135);
  });
  it('is led there beside a step the aim has in the town, and with none followed', async () => {
    // With another aim held, its row next to the gold (HeldLead.besides).
    expect(four(await home('word'))).toEqual(['*To the Bell', 'Resolve to go to the old mill', 'Down to the mine',
      "To Mabel's shop, to sell the aquamarine"]);
    const t = await home(undefined);
    expect(sale(t)?.aspects[0]).toBe('payoff');
    expect(t.gold).toEqual([]);
  });
  it('has the sale in gold where the aim is short of coin, and none of it once the coin is there', async () => {
    const owed = 'Objective short when not paid(party) and quantity(party, gold) < 30 toward inn "You owe thirty at {inn}.".'
      + ' Objective ready when not paid(party) and quantity(party, gold) >= 30 toward inn "Pay the thirty at {inn}.".';
    const t = await home('short', owed);
    expect(four(t)[0]).toBe("*To Mabel's shop, to sell the aquamarine");
    t.journey.coin(40);
    expect(sale(t.follow('ready'))).toBeUndefined();
    expect(four(t)[0]).toBe('*To the Bell');
  });
});
describe('a sale is not led', () => {
  const none = async (t: Tiny) => { expect(sale(t)).toBeUndefined(); };
  // One of the company brought to so many hit points, and slain or not.
  const brought = (t: Tiny, n: number, hp: number, slain = false): Tiny => {
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...t.campaign.readout.partyIds]), { state } = lease.creatures[n]!;
    try {
      state.hp = hp;
      if (slain) { state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' }); }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    t.campaign.refreshProjection();
    return t.look();
  };
  // To the hurt it is, since they stay in the town for a bed, which costs coin (OR-13283).
  it('with one of the company down, as it is with one dead or hurt', async () => {
    expect(sale(brought(await home('far'), 0, 2))).toBeDefined();
    await none(brought(await home('far'), 1, 0));
    expect(sale(brought(await home('far'), 1, 0, true))).toBeDefined();
  });
  it('before an aim that the day would take', async () => {
    // The tide takes the boy at that watch, and Hob could be sent for him before it: today, or ten days on.
    const tide = (watch: number) => `Entity boy: entity "the boy".
      Rule tide when watch(clock) >= ${watch} and not drowned(boy) { Assert drowned(boy). }
      Topic sent with hob "Send Hob for the boy" when not raised(party) once {
        Says "'I'll go,' says Hob.". On discuss { Assert raised(party). } }
      Objective save when not drowned(boy) and not raised(party) toward mill "The boy is at {mill}, and the tide due.".`;
    const now = (await home('far')).journey.measure('watch', 'clock');
    await none(await home('save', tide(now + 12)));
    expect(sale(await home('save', tide(now + 1440)))).toBeDefined();
  });
  it('from the town\'s own woods, an hour and more from its buyer', async () => {
    const t = await home('far');
    await t.play('^To the wood over Hythe');
    expect(t.where()).toBe('t__wood');
    await none(t);
    expect(four(t)[0]).toMatch(/^\*/);
    await t.play('^(To|Back to) the green');
    expect(four(t)[0]).toBe("To Mabel's shop, to sell the aquamarine");
  });
  it('of what a story asks for by name, but to whoever has named a price for it', async () => {
    // Of the story's own making, taken up on the green: a stone of the catalogue is to be had again, that very one
    // named or not.
    const star = async (...facts: string[]) => {
      const t = await home('far', `Kind blue "a blue star" is treasure worth 180. Item star is blue at green.
        Topic hook with hob "Give Hob the star for his altar" when holding(party, blue) and holding(party, aquamarine)
          and carries(party, gem) and not paid(party) once { Says "'So blue,' says Hob.". On discuss { Assert paid(party). } }`, ...facts);
      await t.play('^Take|^Pick up|^Collect');
      return t;
    };
    expect(sale(await star())?.note).toBe('125 coin');
    await none(await star('Initially Assert wontBuy(mabel, gem).'));
    const t = await star('Initially Set pays(mabel, blue) to 90.', 'Initially Assert wontBuy(mabel, gem).');
    await t.play("^To Mabel's shop", '^To the green');
    expect(sale(t)?.note).toBe('90 coin');
  });
  it('of what an aim held asks after, nor of somebody\'s own, nor to one who has not the coin or will not deal', async () => {
    await none(await home('far', 'Objective back when carries(party, gem) and not raised(party) toward hob "Give {hob} the stone.".'));
    await none(await home('far', 'Initially Assert owns(hob, gem).'));
    await none(await home('far', 'Initially Set quantity(mabel, gold) to 100.'));
    await none(await home('far', 'Initially Assert refusesService(mabel, party).'));
  });
});
