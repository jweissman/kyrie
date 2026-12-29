import { describe, expect, it } from 'bun:test';
import { TallyTown as T } from './support/tally-town';
import { Environment } from '../src/campaign/environment';
import { ModuleWriter } from 'kyr-lang';
import { Undertakings } from '../src/presentation/undertakings';
import { TownReturn } from '../src/world/town-return';

// The second expedition set by the first return (data/generation/town/notice.kyrt's return groups,
// src/world/town-return.ts; the owner's focus strike, 29 November, late night), in the tally-board's fragment
// (TallyTown) with a stair between its first and second levels: the keeper meets the first return by name and by what
// the world records of it; one of the Company's own is overdue at the foot of the stair; the Company stands one of two
// things to go after him, its hand or the shrine-keeper's blessing, and the one not taken is closed and says why; the
// way walked is chalked on the board and gone down in one act; and the delver brought up is paid for, recorded and owes
// the company his life. The whole life on s0, both choices, is CI's walk (test/features/world/the-second-expedition).
const go = (t: Awaited<ReturnType<typeof T.start>>, ...rooms: string[]) => rooms.reduce(async (at, r) => {
  await at; await t.play(`^(To|Down to|Up to|Back to|Out to|In to|Back up to|On to|Into) ${T.names[r]}$`);
}, Promise.resolve());
const down = async (t: Awaited<ReturnType<typeof T.start>>) => {
  await go(t, 'oak_green', 'oak_ud'); await t.play('?^a torch: Light');
  await go(t, 'oak_ud_a', 'oak_ud_b', 'oak_ud_c');
};
describe('the second expedition', () => {
  it('meets the first return by name and deed, sets the matter, and chalks the way walked to go down in one act', async () => {
    const t = await T.second();
    await down(t);
    await go(t, 'oak_ud_b', 'oak_ud_a', 'oak_ud', 'oak_green');
    // Come home, though not yet met: what the town gives of the country round is seen from now (OR-8125).
    expect([T.n(t, 't__oak_deepest', 'party') >= 1, T.holds(t, 't__oak_hail', 'party')]).toEqual([true, false]);
    await go(t, 'oak_taproom');
    expect(T.told(t)).toMatch(/'Wenna,' says Finnan\. 'Swein Pendle's party/);
    expect(T.told(t)).toMatch(/'Swein Pendle's party went down the stair three days ago and is not up\.'/);
    expect(T.told(t)).toMatch(/Your way down to the far room is chalked on the tally-board/);
    // His rescue is not handed to it with the word of him: it is an aim once the company asks after him (OR-11923).
    const find = 'Find Swein Pendle, at the foot of the stair.';
    expect(T.aims(t)).not.toContain(find);
    await t.play('^Ask Finnan after Swein Pendle');
    expect(T.told(t)).toMatch(/'He was to wait at the foot of the stair,' says Finnan/);
    expect(T.aims(t)).toContain(find);
    // Made sure (data/rules/passages.kyr's secured): gone down to from the town in one act (Descents; CI's walk).
    expect(T.holds(t, 'secured', 't__oak_ud_c')).toBe(true);
  });
  // Met on the first trip and left lying, he had been said to be "not up" to the very company that had talked with him
  // (OR-12171: three led lives of the three that came to him before they came to the keeper).
  it('knows of a company come back that it has met him, and says what bringing him up is worth', async () => {
    const t = await T.second();
    await down(t); await go(t, 'oak_ud_d');
    expect(T.told(t)).toMatch(/My leg is broken,' says Swein Pendle/);
    await go(t, 'oak_ud_c', 'oak_ud_b', 'oak_ud_a', 'oak_ud', 'oak_green', 'oak_taproom');
    expect(T.told(t)).toMatch(/'Wenna,' says Finnan\. 'Swein Pendle is still down there/);
    // The country's news waits until that is said and the house left: met below, he had let it go already, and a
    // warrior come home was told of a mule train two marches off and of him in one breath (OR-12583).
    expect(T.holds(t, 'holdsNews', 't__oak_innkeeper')).toBe(true);
    expect(T.told(t)).toMatch(/Bring him up for twenty coin/);
    expect(T.told(t)).not.toMatch(/three days ago/);
    expect(T.aims(t)).toContain('Get Swein Pendle up, and bring him out.');
    // And it is that aim his words raise, which the page then has a row for (OR-12186; test/small/raised-question).
    expect([...Undertakings.raised(t.campaign)]).toEqual(['t__oak_stake_lift']);
    await go(t, 'oak_green');
    expect(T.holds(t, 'holdsNews', 't__oak_innkeeper')).toBe(false);
  });
  it('stands one of two, and the one not taken is closed where it is asked, saying why', async () => {
    for (const kit of ['hand', 'bless'] as const) {
      const t = await T.second({ hailed: true });
      await t.play('^Ask Finnan after Swein Pendle');
      expect(T.told(t))
        .toMatch(/Juliana Pendle to go down with you, or Samwise's blessing against the dead/);
      // Who may come in below while the company is up, rumoured where the choice is put (the first level's newcomers).
      expect(T.told(t)).toMatch(/And the gnolls have been seen on the hills, digging at graves,[’'] says Finnan/);
      if (kit === 'hand') {
        await t.play('^Ask Juliana Pendle to go down with you, on the Company');
        // She has joined by it: "I would have gone anyway" had been said by one who waited on a second row (OR-12183).
        expect([T.holds(t, 'travelsWith', 't__oak_cohand', 'party'), T.labels(t).filter(l => /Juliana Pendle to join/.test(l))])
          .toEqual([true, []]);
        await go(t, 'oak_green', 'oak_shrine');
        await t.play('^Ask Samwise to bless you against the dead');
        expect(T.told(t)).toMatch(/The Company spent its offering on Juliana Pendle/);
        expect(T.holds(t, 't__oak_blessed', 'party')).toBe(false);
      } else {
        await go(t, 'oak_green', 'oak_shrine');
        await t.play('^Ask Samwise to bless you against the dead');
        expect(T.holds(t, 't__oak_blessed', 'party')).toBe(true);
        await go(t, 'oak_green', 'oak_taproom');
        expect(T.labels(t)).not.toContain('Ask Juliana Pendle to go down with you, on the Company');
        await t.play('^Ask Juliana Pendle to come down with you');
        expect(T.told(t)).toMatch(/Twenty coin, then/);
        // She would come, at her own price: more than a first return pays.
        expect(T.holds(t, 'willing', 't__oak_cohand', 'party')).toBe(true);
        expect(T.n(t, 'hire', 't__oak_cohand')).toBe(20);
      }
    }
  });
  it('tells the town of whoever came in below since, forewarned the company meets them ready, and blessed they break', async () => {
    const gnolls = 't__oak_ud_one_newcomers';
    for (const kit of ['none', 'bless'] as const) {
      const t = await T.second({ hailed: true, comers: true });
      // Told in the town by whoever the company is with (the board's keeper at her fire, here), grounded in who has
      // come in; else as the town has it.
      await t.play('^Ask Finnan after Swein Pendle');
      expect(T.holds(t, 'forewarned', 'party', gnolls)).toBe(true);
      expect(T.told(t)).toMatch(/The gnolls have gone down into the first level since you came up,[’'] says Finnan\./);
      expect(T.told(t)).toMatch(/A charcoal-burner saw them go/);
      if (kit === 'bless') {
        await go(t, 'oak_green', 'oak_shrine'); await t.play('^Ask Samwise to bless you against the dead');
        expect(T.told(t)).toMatch(/So will what digs at them/);
      }
      await down(t);
      // Met where they came in: ready for them (Environment.ready); before the shrine's ash, they hold off, and would
      // break once half are down.
      expect(Environment.encounter(t.world, 'party', ['party'], gnolls).ready).toEqual(['party']);
      expect([T.holds(t, 'tolerates', gnolls, 'party'), T.holds(t, 'breaks', gnolls)])
        .toEqual([kit === 'bless', kit === 'bless']);
      if (kit === 'bless') { expect(T.told(t)).toMatch(/The gnolls catch the ash on your brow and draw back/); }
    }
  });
  // Newcomers of the dead are the dead's as whoever the deep was written with (OR-4661): the blessing's rules read
  // both by the one relation, told of each band by its kind.
  it('counts the dead who come in later among the dead the blessing holds off', () => {
    const town = T.town(T.quiet, true), at = { ...town, ...town.overdue, overdue: 'Swein Pendle',
      bands: town.bands.map(b => b.id === T.comers.id ? { ...b, species: 'skeleton' } : b),
      undead: (species: string) => species === 'skeleton' } as unknown as Parameters<typeof TownReturn.lines>[0];
    expect(TownReturn.lines(at).join('\n')).toContain(`Initially Assert oak_dead(${T.comers.id}).`);
  });
  // Never to a company still below (OR-7002: "since you came up" had been told in the passage-grave's guard-chamber,
  // the deep's levels being within the town): the news waits until it is up.
  it('keeps the town\'s news of who came in below from a company still in the deep', async () => {
    const t = await T.second({ hailed: true, comers: true });
    const gnolls = 't__oak_ud_one_newcomers', forget = () => t.campaign.commitWorld(t.campaign.world.apply([
      { kind: 'retract', call: ModuleWriter.call('forewarned', 'party', gnolls) }]));
    await t.play('^Ask Finnan after Swein Pendle');
    await down(t);
    forget();
    await t.play('^Wait a while');
    expect(T.holds(t, 'forewarned', 'party', gnolls)).toBe(false);
    expect(T.told(t)).not.toMatch(/since you came up/);
  });
  it('brings the overdue delver up: paid, the deed recorded, and owing the company his life', async () => {
    const t = await T.second({ hailed: true });
    await down(t); await go(t, 'oak_ud_d');
    expect(T.told(t)).toMatch(/My leg is broken,' says Swein Pendle/);
    await t.play('^Ask (him|Swein Pendle) to come with you');
    const coin = T.n(t, 'quantity', 'party', 'gold'), deeds = T.n(t, 'deedsFor', 'party', 't__oak_co');
    await go(t, 'oak_ud_c', 'oak_ud_b', 'oak_ud_a', 'oak_ud', 'oak_green', 'oak_taproom');
    expect(T.holds(t, 't__oak_saved', 'party')).toBe(true);
    expect(T.n(t, 'quantity', 'party', 'gold')).toBe(coin + 20);
    expect(T.n(t, 'deedsFor', 'party', 't__oak_co')).toBe(deeds + 2);
    expect(T.n(t, 'standingWith', 't__oak_overdue', 'party')).toBe(6);
    // What he owes is said as he is set down: it had waited to be asked for, on no row (OR-12371).
    expect(T.told(t)).toMatch(/did not come back,' says Swein Pendle\. 'When my leg mends, I go down with you/);
    expect(T.holds(t, 'knows', 'party', 't__oak_sw_story1')).toBe(true);
  });
  // His sister sat there as he was brought in, and the page said nothing of her (a blind player: OR-12613).
  it('shows the hurt man met by his sister, once', async () => {
    const t = await T.pendles();
    const met = /Juliana takes Swein's face in both hands\. 'I never took his name off the board,' Juliana tells you\./;
    await down(t); await go(t, 'oak_ud_d');
    await t.play('^Ask (him|Swein Pendle) to come with you');
    await go(t, 'oak_ud_c', 'oak_ud_b', 'oak_ud_a', 'oak_ud', 'oak_green', 'oak_taproom');
    expect(T.told(t)).toMatch(met);
    await go(t, 'oak_green', 'oak_taproom');
    expect(T.told(t)).not.toMatch(met);
  });
  // Carried up and taken about the town and down again, the hurt man had not been spoken of once (OR-11890).
  it('hears from him in the town, and sees him turn home where it goes down again; the Company pays after', async () => {
    const t = await T.second({ hailed: true });
    await down(t); await go(t, 'oak_ud_d');
    await t.play('^Ask (him|Swein Pendle) to come with you');
    await go(t, 'oak_ud_c', 'oak_ud_b', 'oak_ud_a', 'oak_ud', 'oak_green');
    expect(T.told(t)).toMatch(/'Take me to Finnan's,' says Swein Pendle, leaning on you\./);
    // And is taken there: the gold had gone back up to the stones he was carried out from (OR-12172).
    t.follow('oak_stake_home');
    expect(t.glance.lead).toMatchObject({ aim: 't__oak_stake_home', next: ['t__oak_taproom'] });
    const coin = T.n(t, 'quantity', 'party', 'gold');
    await go(t, 'oak_shrine', 'oak_green');
    expect(T.told(t)).not.toMatch(/Take me to Finnan's/);
    await go(t, 'oak_ud', 'oak_ud_a');
    expect(T.told(t)).toMatch(/'Not down there again,' says Swein Pendle, and turns back for Finnan's/);
    expect([t.where('t__oak_overdue'), T.holds(t, 'following', 't__oak_overdue', 'party')])
      .toEqual(['t__oak_taproom', false]);
    await go(t, 'oak_ud', 'oak_green', 'oak_taproom');
    expect(T.told(t)).toMatch(/'Swein Pendle came in on a stick,' says Finnan/);
    expect(T.n(t, 'quantity', 'party', 'gold')).toBe(coin + 20);
  });
});
