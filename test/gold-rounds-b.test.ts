import { describe, expect, it } from 'bun:test';
import { GoldRounds, type Life } from './support/gold-rounds';

// The gold over twenty lives, the second ten (test/gold-rounds.test.ts holds the first ten and why they are apart).
describe('the gold over twenty lives, the second ten', () => {
  it('never goes round between two places, nor stops without a word', async () => {
    const found: string[] = [];
    for (let i = 10; i < 20; i++) {
      const r = await GoldRounds.walk(i, 80);
      found.push(...r.rounds.map(x => `${r.life}: ${x}`), ...r.stopped ? [`${r.life}: ${r.stopped}`] : [],
        ...r.breaches.map(x => `${r.life}: ${x}`));
    }
    expect(found).toEqual([]);
  }, 900000);
});

// An aim across the hex (OR-8852; the owner's play of 19 December, night, on pufopude: "I got told to go climb a tower
// at cloudtower ... but there's no map, so I can't go"; the owner, 24 December: "there's basically no way to access
// world map before level 4", DR-409). A life of the fourth level, which has the map of the land by its level (never
// given it by a harness), begun on the road as a new life is (DR-376), then told of a work across the hex (a harness's
// reach: the word the priest or the innkeeper tells). Followed by the page's leads alone (HonestPlayer), the aim sets
// out across the country (the map's ways). Every turn keeps the gold's contract (GoldRounds.breach) and no frontier
// stands unmoved (GoldRounds.stalls). On pufopude, the seed it was found on, and s1; CI's suite and the night's. Before
// the map is had the aim is not held at all (OR-11254): test/small/aims-past-the-edge, test/aims-across-the-hex.
// (A commoner's life till 24 December, given the map at the first level: what keeps either work is told as beyond one
// alone, and nothing led out to it, as it should not.)
const fourth = (seed: string): Life => ({ seed, origin: 'wanderer', calling: 'warrior', standing: '', level: 4 });
describe('an aim across the hex', () => {
  for (const seed of ['pufopude', 's1']) {
    it(`sets out across the country in a life that has the map by its level (${seed})`, async () => {
      const r = await GoldRounds.across(fourth(seed));
      expect({ work: !!r.work, mapped: r.mapped, set: r.set, breaches: r.breaches }, r.log.join('\n'))
        .toEqual({ work: true, mapped: true, set: true, breaches: [] });
    }, 300000);
  }
});

// And on past setting out, into the tower (OR-8980; the same play: "there is _not_ a tower there"). On pufopude the
// work is Cloudtower, its broken stair to the door wanting climbing or a coil of rope; before, its foot said "Nothing
// here bears on your aim now" and the gold wandered the fells. What keeps it is far beyond one alone: that is said
// before the journey is led, and what the town and the country have to do leads first (OR-10761). In at move 73 of 160
// (25 December), by a warrior of the fourth level, who climbs the stair. (A commoner's life, given the map at the
// first level, had been led back to the town's store for iron spikes, and in at move 136 of 160.)
describe('an aim at a tower whose way in wants climbing', () => {
  it('is led to and on in, what keeps it told of first (pufopude)', async () => {
    const r = await GoldRounds.across(fourth('pufopude'), 'in');
    expect({ work: r.work, within: r.within >= 0, far: r.far, breaches: r.breaches }, r.log.join('\n'))
      .toEqual({ work: 'region__w1_sought', within: true, far: true, breaches: [] });
  }, 300000);
});
