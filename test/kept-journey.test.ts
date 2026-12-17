import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { Kept } from './support/kept';

// A kept journey (Kept.journey, OR-9510): the adventures' specs played alike resumed from the longest prefix played
// before, each case still its own game. Campaign isolation is an invariant: what a case does after its resume never
// reaches another case, and a journey changed by anything but its steps is no longer kept or resumed.
// The circus's host of three small towns (test/fixtures/circus), not a world.
const campaign = 'test/fixtures/circus/circus.campaign.json', seed = 'kept-journey';
const steps = ['Wait an hour', 'Wait an hour', 'Wait an hour'];
// A fact the steps never teach (the shoes given), given by hand.
const fact = ['knows', 'party', 'circus__shoes_given'] as const;
const seen = (j: Journey) => ({ watch: j.watch(), told: j.taken.map(t => t.told), at: j.at('party') });
let worth = 0;
beforeAll(() => { worth = Kept.worth; Kept.worth = 0; });
afterAll(() => { Kept.worth = worth; });
describe('a kept journey', () => {
  it('is resumed where it was played alike, the same game as one played afresh', async () => {
    const fresh = await Journey.start(campaign, seed);
    await fresh.play(...steps);
    const first = await Kept.journey(campaign, seed), hits = Kept.hits;
    expect(await first.play(...steps)).toBe(fresh.taken.map(t => t.told).join(''));
    const again = await Kept.journey(campaign, seed);
    await again.play(...steps);
    expect(Kept.hits).toBe(hits + 1);
    expect(seen(again)).toEqual(seen(fresh));
    expect(seen(first)).toEqual(seen(fresh));
  }, 60000);
  it('keeps what one case does after its resume from every other case', async () => {
    const one = await Kept.journey(campaign, seed);
    await one.play(...steps);
    one.assert(...fact);
    await one.play('Wait an hour');
    const other = await Kept.journey(campaign, seed);
    await other.play(...steps);
    expect(one.holds(...fact)).toBe(true);
    expect(other.holds(...fact)).toBe(false);
    await other.play('Wait an hour');
    expect(other.holds(...fact)).toBe(false);
  }, 60000);
  it('is no longer kept or resumed once anything but its steps changes it', async () => {
    const j = await Kept.journey(campaign, seed);
    j.assert(...fact);
    const hits = Kept.hits;
    await j.play(...steps);
    expect(Kept.hits).toBe(hits);
    expect(j.holds(...fact)).toBe(true);
    const forced = await Kept.journey(campaign, seed);
    forced.roll('pass');
    await forced.play(...steps);
    expect(Kept.hits).toBe(hits);
  }, 60000);
});
