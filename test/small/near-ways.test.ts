import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Itineraries } from '../../src/presentation/itinerary';
import { KnownWays } from '../../src/presentation/known-ways';
import { Ways } from '../../src/process';
import { EntityIndex } from 'kyr-lang';

// A way laid across the open country, found without the country where the ways about here come to it first (NearWays,
// OR-7614): at the first taproom of a life, some fourteen hundred ways of the country had been read to find the way
// back out of its own door. A town in a corner of a country eight stretches by five, each of them open to those beside
// it: the taproom off its green and the cellar under the taproom open on no stretch, the green on the one it stands
// in, and a mill lies off across the country, a crawl through from the cellar to it for the longer way about.
const W = 8, H = 5;
// told: whether the company has been told of the mill (toward which the whole country is to be searched).
const country = (crawl: number, at = 'green', told = true) => {
  const cells = [...Array(W * H).keys()];
  const beside = cells.flatMap(c => [...c % W < W - 1 ? [[c, c + 1]] : [], ...c + W < W * H ? [[c, c + W]] : []]);
  return Tiny.start(`
    Place region "the Reedlands" is region.
    Place wild "the open country" is wilderness within region at 2, 0.
    ${cells.map(c => `Place t${c} "open fields" is room within wild at ${c % W}, ${Math.floor(c / W)} outdoors.`)
    .join('\n')}
    ${beside.map(([a, b]) => `Passage tw${a}_${b} "the way across country" is overland between t${a} and t${b} `
      + 'taking 30 minutes.').join('\n')}
    Place hithe "Hithe" is settlement within region at 0, 0.
    Place green "the green" is room within hithe at 0, 0 outdoors.
    Passage tl_green "the way across country" is overland between t0 and green taking 10 minutes.
    Place taproom "the taproom" is room within hithe at 1, 0 indoors.
    Passage inn_door "the inn door" is door between green and taproom taking 2 minutes.
    Place cellar "the cellar" is room within hithe at 1, 1 underground.
    Passage cellar_stair "the cellar stair" is stair between taproom and cellar taking 1 minute.
    Place mill "the mill" is site within region at 7, 0.
    Place race "the mill-race" is room within mill at 0, 0 outdoors.
    Passage tl_race "the way across country" is overland between t7 and race taking 10 minutes.
    Passage crawl "a long crawl" is passage between cellar and race taking ${crawl} minutes.
    Entity mill_told: fact "a mill out east".
    ${told ? `Initially Assert established(mill_told). Initially Assert leadsTo(mill_told, mill).
    Initially Assert knows(party, mill_told).` : ''}
    Company party "You" of 1 at ${at}.
    Goal false.`, { horizon: [], earned: true, chart: { width: W, height: H, cover: '.'.repeat(W * H), rivers: [],
    parts: {}, roads: {}, places: Object.fromEntries([...cells.map(c => [`t${c}`, c]), ['hithe', 0], ['mill', 7]]) } });
};
// The ways read (Ways.way) while something is done.
const read = async (work: () => Promise<unknown>) => {
  const its = Ways.prototype as unknown as { way: (...a: unknown[]) => unknown }, way = its.way;
  let n = 0;
  its.way = function (this: unknown, ...a) { n++; return way.apply(this, a); };
  try { await work(); } finally { its.way = way; }
  return n;
};
// The way to a place by the whole search over the open country, as it is found with every way of the country read.
const whole = (t: Tiny, to: string) => {
  const from = t.where()!, tree = KnownWays.tree(t.campaign, from, { clear: true, roam: true });
  const at = KnownWays.firstWithin(tree, EntityIndex.of(t.campaign.module.entities).byId, to);
  return at && tree.best.get(at)!.legs;
};

describe('a way across the open country, found without it where the ways about here come first', () => {
  it('reads none of the country for the way back out of a taproom', async () => {
    let t!: Tiny;
    const ways = await read(async () => {
      t = await country(300, 'taproom', false);
      Itineraries.plan(t.campaign, 't__green');
    });
    expect(ways).toBeLessThan(20);
    expect(Itineraries.plan(t.campaign, 't__green')!.legs.map(l => l.to)).toEqual(['t__green']);
    // The country's ways, for what is not come to so: the count would see them.
    expect(await read(async () => { whole(t, 't__green'); })).toBeGreaterThan(100);
  });
  it('lays every way as the whole search does, from each place, near or across the country', async () => {
    for (const crawl of [300, 20]) {
      const t = await country(crawl);
      const places = ['green', 'taproom', 'cellar', 'race', 'mill', 'hithe'].map(p => `t__${p}`);
      for (const step of ['the taproom', 'the cellar', 'the mill-race']) {
        await t.play(step);
        for (const to of places.filter(p => p !== t.where() && whole(t, p)?.length)) {
          expect([step, to, Itineraries.plan(t.campaign, to)?.legs]).toEqual([step, to, whole(t, to)]);
        }
      }
    }
  });
});
