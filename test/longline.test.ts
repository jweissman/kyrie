import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import walks from './fixtures/longline/journey.json';

// The Long Line, played by the labels a player sees. Each ending is a journey of its own; the checks are forced where a
// roll would decide the branch, so a journey is a property of the story and not of a seed.
describe("The Long Line", () => {
  const campaign = 'data/campaigns/longline.campaign.json';
  const start = () => Journey.start(campaign, "longline");
  const toDusk: string[] = [];
  const toTurn = ['Wait an hour', 'Wait an hour', 'Wait an hour'];
  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);
  it('is played from the road to the green, where a girl mends a spar', async () => {
    const j = await start();
    await j.play("To the Tail-Pole green");
    expect(j.at('party')).toBe("longline__green");
    expect(j.page).toContain("Merrin Pennow");
  }, 60000);
  it('gathers three rags for the tail from a child, a harbour-master and a widow', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...walks.rags);
    expect(j.measure('tail', 'longline__widow')).toBe(3);
    expect(j.holds('veilGiven', 'party')).toBe(true);
  }, 60000);
  it('lets the whole truth light a fire on the Anvil, and Merrin ride to it', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...walks.truth, ...toDusk, "Buckle Merrin");
    expect(j.holds('beaconLit', 'party')).toBe(true);
    expect(j.holds('riderMerrin', 'party')).toBe(true);
    expect(j.page).toContain("Merrin goes up off the Launch");
  }, 120000);
  it('sends the Widow out empty when the line has been answered', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...walks.truth, ...toDusk, "Let the Widow go out empty");
    expect(j.page).toContain("Corvin does not touch it");
  }, 120000);
  it('lets Aldith cross in a coracle when she is told a kind lie, and take the line herself', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...walks.soft, ...toTurn);
    expect(j.holds('aldithAshore', 'party')).toBe(true);
    expect(j.offers("Give Aldith the line")).toBe(true);
    expect(j.offers("Buckle Merrin")).toBe(false);
    await j.play("Give Aldith the line");
    expect(j.page).toContain("Aldith Voss stands at the reel-post");
  }, 120000);
  it('lands a rider in the dark when nothing was sent', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...walks.silent, ...toTurn, "Let the Widow go out empty");
    expect(j.page).toContain("no fire in it");
  }, 120000);
  it('tears the tail off a loaded kite that has no bait and no skiff', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...walks.bare, ...toTurn, "Buckle Merrin");
    expect(j.holds('torn', 'party')).toBe(true);
    expect(j.page).toContain("Old Bonxie");
  }, 120000);
  it('lets Ysolt ride once the girl has given leave', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...walks.ysolt, "Ask Ysolt to take the harness");
    expect(j.holds('riderYsolt', 'party')).toBe(true);
    expect(j.page).toContain("Ysolt takes the lift");
  }, 120000);
  it('pulls a rider out of the Quern when the skiff stands off', async () => {
    const j = await start();
    j.roll('pass');
    await j.play(...walks.skiff, ...toTurn, "Buckle Merrin");
    expect(j.holds('torn', 'party')).toBe(true);
    expect(j.holds('skiffStanding', 'party')).toBe(true);
    expect(j.page).toContain("skiff is already moving");
  }, 120000);
  it('lets the wind drop on a town that argued', async () => {
    const j = await start();
    await j.play("To the Tail-Pole green", "Wait until dark", "Wait until first light", "Wait until dark");
    expect(j.page).toContain("Corvin buries the ashes");
  }, 120000);
});
