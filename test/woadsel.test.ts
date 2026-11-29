import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/woadsel/journey.json';

// The Blue Hour at Woadsel, played by the labels a player sees: one hour of light, and who is to have it.
describe("The Blue Hour at Woadsel", () => {
  const campaign = 'data/campaigns/woadsel.campaign.json';
  const play = async (...parts: string[][]) => {
    const j = await Journey.start(campaign, "woadsel");
    await j.play(...parts.flat());
    return j;
  };
  const ended = (j: Journey, id: string) => j.holds('reached', 'woadsel__' + id);

  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);
  it('is climbed to the hut, where the painter has the hour', async () => {
    const j = await play(steps.up, [">woadsel__hut"]);
    expect(j.at('party')).toBe("woadsel__hut");
  }, 60000);
  it('ends in a grey winter if nothing is done before the barges', async () => {
    expect(ended(await play(steps.grey), 'grey_winter')).toBe(true);
  }, 60000);
  it('ends out to the west for forty crowns', async () => {
    const j = await play(steps.west);
    expect(ended(j, 'out_west')).toBe(true);
    expect(j.measure('quantity', 'party', 'gold')).toBeGreaterThanOrEqual(50);
  }, 60000);
  it('gives the blue back, overruling a painter who was not asked', async () => {
    expect(ended(await play(steps.overruled), 'overruled')).toBe(true);
  }, 60000);
  it('gives the blue back with her blessing once she has been heard', async () => {
    expect(ended(await play(steps.givenBack), 'given_back')).toBe(true);
  }, 60000);
  it('shares the hour through a half-silvered pane', async () => {
    expect(ended(await play(steps.split), 'two_blues')).toBe(true);
  }, 60000);
  it('brings the whole town up the Ridge for the hour', async () => {
    expect(ended(await play(steps.wide), 'ridge_hour')).toBe(true);
  }, 60000);
  it('tells the grey hour at the Ladder, and the blue blade on the Ridge and in the hut', async () => {
    const ladder = await play([">woadsel__ladder", "=17:00"]);
    expect(JSON.stringify(ladder.seen())).toContain('pigeon');
    const hut = await play([">woadsel__hut", "=17:00"]);
    expect(JSON.stringify(hut.seen())).toContain('blade of blue');
  }, 60000);
  it('cannot be brought up the Ridge without Hester, Aubrey and the painter all agreed', async () => {
    const j = await play(steps.up, ["?^Open the nine glasses wide"]);
    expect(j.holds('state', 'woadsel__glasses', 'flood')).toBe(false);
  }, 60000);
});
