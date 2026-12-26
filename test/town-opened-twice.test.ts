import { describe, expect, it } from 'bun:test';
import { PendingPlacements } from '../src/campaign/pending-placements';
import { WhyFact } from '../src/cli/why-fact';
import { Digest } from '../src/session/digest';
import { TownLife, type Toll } from './support/town-life';
import { TwoRoads } from './support/two-roads';

// A town prepared once and opened twice (OR-11960, DR-439), through the ordinary campaign: what one life does to the
// inn's trade is that life's alone, goes by both its roads, is kept and taken up again as it was, and is said to
// whoever comes in. It wanted nothing new of the engine: this holds what is so.
const grumbling = 'Everyone here grumbles about the east keeper and the toll on the road.';
const west = grumbling.replace('east', 'west');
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
    expect([a.inn[0], a.tolls, a.said]).toEqual([3, [open, tolled], [west]]);
    await a.bar('west', 'taken up');
    expect([a.inn[0], a.tolls, a.said]).toEqual([2, [open, open], []]);
  }, 20000);
  it('kept before dawn and opened again, goes on as the life played straight through: price, stock and order', async () => {
    const a = await TwoRoads.prepared().open();
    await a.bar('west', 'put down');
    // Kept at the inn, the page it opens on says why its food is dear.
    expect(a.reopened().journey.screen().prose.join(' ')).toContain(west);
    await a.play('To the green', 'To the west road', '=day 2 05:30');
    const again = a.reopened(), dawn = (life: TownLife) => TownLife.fired(() =>
      life.play('Have the west bar taken up', 'To the green', 'To the Bell', '=day 2 09:00'));
    expect([again.inn, again.tolls]).toEqual([[3, 4], [open, tolled]]);
    const [straight, kept] = [await dawn(a), await dawn(again)];
    expect(kept).toEqual(straight);
    expect(straight.filter(f => f.startsWith('town__')).map(f => f.split(':')[0])).toEqual(['town__oak_cheap', 'town__oak_toll_over',
      'town__oak_restock']);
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
  it('is explained by whoever keeps the inn, asked why food is dear, and said once to be over', async () => {
    const a = await TwoRoads.prepared().open();
    const asks = () => a.journey.choices().map(c => c.label).filter(l => /dear/.test(l));
    await a.play('Talk to Finnan');
    expect(asks()).toEqual([]);
    await a.bar('east', 'put down'); await a.play('Talk to Finnan');
    expect(asks()).toEqual(['Ask why food is dear']);
    await a.play('Ask why food is dear');
    expect(a.journey.latest).toContain('The carter pays at the bar, and I pay the carter. It is a coin on each meal');
    await a.bar('east', 'taken up');
    expect(a.journey.latest).toContain('‘No more toll,’ Finnan says. ‘Meals are a coin cheaper.’');
    await a.play('To the green', 'To the Bell', 'Talk to Finnan');
    expect([a.journey.latest.includes('No more toll'), asks()]).toEqual([false, []]);
  }, 20000);
  // The toll's coin goes on once and comes off once, whatever else has moved the price between (OR-11962).
  it('is haggled down while a road is tolled, as its keeper says, and stays a coin less when the toll is lifted', async () => {
    const a = await TwoRoads.prepared().open();
    await a.bar('east', 'put down'); a.campaign.forced = 'pass'; await a.play('Haggle with Finnan');
    expect(a.journey.latest).toContain('asks a coin less for each thing on the shelf');
    expect(a.inn[0]).toBe(2);
    await a.bar('east', 'taken up');
    expect(a.inn[0]).toBe(1);
  }, 20000);
  it('keeps a haggle won under two tolls through a dawn and a restart, and another life pays the public price', async () => {
    const town = TwoRoads.prepared(), a = await town.open();
    await a.bar('east', 'put down'); await a.bar('west', 'put down');
    a.campaign.forced = 'pass'; await a.play('Haggle with Finnan');
    const again = a.reopened();
    await again.play('=day 2 06:10'); await again.bar('east', 'taken up');
    expect(again.inn[0]).toBe(2);
    await again.bar('west', 'taken up');
    expect([again.inn[0], (await town.open()).inn[0]]).toEqual([1, 2]);
  }, 20000);
  it('keeps the coin a haggle that failed put on, with the roads open', async () => {
    const a = await TwoRoads.prepared().open();
    a.campaign.forced = 'fail'; await a.play('Haggle with Finnan'); await a.play('To the green', 'To the Bell');
    expect(a.inn[0]).toBe(3);
  }, 20000);
  it('keeps what thanks took off, and never comes to nothing', async () => {
    const also = `Action thank "Do Finnan a good turn" at oak_green {
      Time 1 minutes. Requires not grateful(oak_innkeeper, actor). On success { Assert grateful(oak_innkeeper, actor). } Result "Done.". }`;
    const a = await TwoRoads.prepared({ also }).open();
    a.campaign.forced = 'pass'; await a.play('Haggle with Finnan');
    expect(a.inn[0]).toBe(1);
    await a.bar('east', 'put down');
    expect(a.inn[0]).toBe(2);
    await a.play('To the green', 'Do Finnan a good turn', 'To the Bell');
    expect(a.inn[0]).toBe(1);
    await a.bar('east', 'taken up');
    expect(a.inn[0]).toBe(1);
  }, 20000);
});
