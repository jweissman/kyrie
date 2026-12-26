import { describe, expect, it } from 'bun:test';
import { PendingPlacements } from '../src/campaign/pending-placements';
import { WhyFact } from '../src/cli/why-fact';
import { Digest } from '../src/session/digest';
import { TownLife, type Toll } from './support/town-life';
import { TwoRoads } from './support/two-roads';

// A town prepared once and opened twice (OR-11960, DR-439), through the ordinary campaign: what one life does to the
// inn's trade is that life's alone, goes by both its roads, is kept and taken up again as it was, and is said to
// whoever comes in. It wanted nothing new of the engine: this holds what is so.
const grumbling = 'Everyone here is grumbling about the toll on the road: food is dearer for it, and there is less of it.';
const open: Toll = [false, true, 0], tolled: Toll = [true, false, 1];
describe('a town prepared once and opened twice', () => {
  it('is dear in the life that had a road tolled, and in the other as it was', async () => {
    const town = TwoRoads.prepared(), a = await town.open(), b = await town.open(), as = Digest.of(b.campaign);
    expect([a.inn, a.tolls, Digest.of(a.campaign)]).toEqual([[2, 4], [open, open], as]);
    await a.bar('east', 'put down');
    expect([a.inn, a.tolls, a.offered, a.said]).toEqual([[3, 4], [tolled, open], 'Buy one ration from Finnan · 3 coin', [grumbling]]);
    // One dawn in each: no ration comes in to the tolled inn, and one to the other.
    await a.play('=day 2 06:10'); await b.play('=day 2 06:10');
    expect([a.inn, b.inn, b.tolls, b.offered]).toEqual([[3, 4], [2, 5], [open, open], 'Buy one ration from Finnan · 2 coin']);
    await b.play('To the green', 'To the Bell');
    expect(b.said).toEqual([]);
    // And a third, opened after: the town as it was prepared.
    const c = await town.open();
    expect([c.inn, Digest.of(c.campaign)]).toEqual([[2, 4], as]);
  }, 20000);
  it('stays dear with one toll lifted and the other standing, and is cheap when both are', async () => {
    const a = await TwoRoads.prepared().open();
    await a.bar('east', 'put down'); await a.bar('west', 'put down');
    expect([a.inn[0], a.tolls]).toEqual([3, [tolled, tolled]]);
    await a.bar('east', 'taken up');
    expect([a.inn[0], a.tolls, a.said]).toEqual([3, [open, tolled], [grumbling]]);
    await a.bar('west', 'taken up');
    expect([a.inn[0], a.tolls, a.said]).toEqual([2, [open, open], []]);
  }, 20000);
  it('kept before dawn and opened again, goes on as the life played straight through: price, stock and order', async () => {
    const a = await TwoRoads.prepared().open();
    await a.bar('west', 'put down');
    // Kept at the inn, the page it opens on says why its food is dear.
    expect(a.reopened().journey.screen().prose).toContain(grumbling);
    await a.play('To the green', 'To the west road', '=day 2 05:30');
    const again = a.reopened(), dawn = (life: TownLife) => TownLife.fired(() =>
      life.play('Have the west bar taken up', 'To the green', 'To the Bell', '=day 2 09:00'));
    expect([again.inn, again.tolls]).toEqual([[3, 4], [open, tolled]]);
    const [straight, kept] = [await dawn(a), await dawn(again)];
    expect(kept).toEqual(straight);
    expect(straight.filter(f => f.startsWith('town__')).map(f => f.split(':')[0])).toEqual(['town__oak_cheap', 'town__oak_restock']);
    expect([a.inn, again.inn, Digest.of(again.campaign)]).toEqual([[2, 5], [2, 5], Digest.of(a.campaign)]);
  }, 20000);
  it('with whoever tolls the road held back, misses its dawn and answers as the town made whole does', async () => {
    const town = TwoRoads.prepared({ placed: true }), whole = await town.open(), held = await town.open({ held: true });
    for (const [life, waiting] of [[whole, 0], [held, 1]] as const) {
      await life.play('=day 2 06:10');
      expect(PendingPlacements.held(life.campaign)).toHaveLength(waiting);
      expect([life.inn, life.tolls]).toEqual([[3, 4], [tolled, open]]);
      // Neared, he is there, and the two are one game.
      await life.play('To the green', 'To the east road', 'map:Easton');
      expect(PendingPlacements.held(life.campaign)).toHaveLength(0);
      expect([life.inn, life.tolls]).toEqual([[3, 4], [tolled, open]]);
    }
    expect(Digest.of(held.campaign)).toBe(Digest.of(whole.campaign));
  }, 20000);
  it('says to an author who asks what the price is, and which act, which rule and whose toll set it', async () => {
    const a = await TwoRoads.prepared().open(), price = 'goodsPrice(town__oak_innkeeper, rations)', asked = WhyFact.parse(price)!;
    const played = await WhyFact.play(a.journey, ['To the green', 'To the east road', 'Have the east bar put down'], asked);
    expect(await WhyFact.report(a.journey, undefined, asked, played)).toEqual([`why ${price}:`, `  holds: ${price} = 3`,
      `  held as play began: ${price} = 2`, '  in play: "Have the east bar put down" (town__bar_east(party,town__east)):',
      `    - ${price} = 2, by rule town__oak_dear@town__east_keeper`, `    + ${price} = 3, by rule town__oak_dear@town__east_keeper`]);
  }, 20000);
  // Nobody at the inn can be asked: the trade's lines (settlement.kyrt) are an observation and three rules, and give
  // whoever keeps the inn no question to answer (OR-11961).
  it.failing('is explained by whoever keeps the inn, asked why food is dear', async () => {
    const a = await TwoRoads.prepared().open();
    await a.bar('east', 'put down'); await a.play('Talk to Finnan');
    expect(a.journey.choices().map(c => c.label).filter(l => /dear|toll|price/i.test(l))).toHaveLength(1);
  });
  // The trade's rules set the price to one of two numbers and hold it there, so what a haggle won is put back within
  // the watch: the page says "asks a coin less for each thing on the shelf", and the ration is three coin (OR-11962).
  it.failing('is haggled down while a road is tolled, as its keeper says', async () => {
    const a = await TwoRoads.prepared().open();
    await a.bar('east', 'put down'); a.campaign.forced = 'pass'; await a.play('Haggle with Finnan');
    expect(a.journey.latest).toContain('asks a coin less for each thing on the shelf');
    expect(a.inn[0]).toBe(2);
  });
});
