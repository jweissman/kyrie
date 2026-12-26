import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/bounds/journey.json';

// The Bumping at Fendley, played by the labels a player sees (see Journey for the steps it takes).
describe("The Bumping at Fendley", () => {
  const campaign = 'data/campaigns/bounds.campaign.json';
  const start = () => Journey.start(campaign, "bounds");
  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);
  it('is played from the road onto the green', async () => {
    const j = await start();
    await j.play(...steps.arrive);
    expect(j.at('party')).toBe("bounds__green");
  }, 60000);
  it('the procession is at the ford by one o\'clock', async () => {
    const j = await start();
    await j.play(...steps.lapse);
    expect(j.at('bounds__rector')).toBe("bounds__ford");
    expect(j.at('bounds__bram')).toBe("bounds__ford");
  }, 60000);
  it('Mabyn, once bumped-with, gives up the wand and Sibba lets the elder stone stand', async () => {
    const j = await start();
    await j.play(...steps.quiet);
    expect(j.holds('sibbaTold', 'party')).toBe(true);
    await j.play("^Ask Sibba to let the elder");
    expect(j.holds('lineQuiet', 'party')).toBe(true);
  }, 60000);
  it('the buried Kneeler, found by its smell and its spire, puts the line through the Lady Well', async () => {
    const j = await start();
    await j.play(...steps.well);
    expect(j.holds('dug', 'party')).toBe(true);
    expect(j.holds('rectorKnows', 'party')).toBe(true);
    j.roll('pass');
    await j.play("^Propose that the line");
    expect(j.holds('lineWell', 'party')).toBe(true);
  }, 60000);
  it('the line can be given back, with Fendley to ask for the water', async () => {
    const j = await start();
    await j.play(...steps.well);
    j.roll('pass');
    await j.play("^Give the line back");
    expect(j.holds('lineBack', 'party')).toBe(true);
  }, 60000);
  it('a bout with Bram can be lost in the brook', async () => {
    const j = await start();
    await j.play(...steps.bout);
    j.roll('fail');
    await j.play("^Offer to settle it in the brook");
    expect(j.holds('boutLost', 'party')).toBe(true);
  }, 60000);
  it('a bout with Bram can be won', async () => {
    const j = await start();
    await j.play(...steps.bout);
    j.roll('pass');
    await j.play("^Offer to settle it in the brook");
    expect(j.holds('boutWon', 'party')).toBe(true);
  }, 60000);
  it('dusk with nothing settled ends in seven more years', async () => {
    const j = await start();
    await j.play(...steps.lapse);
    await j.play("^Wait until dark");
    expect(j.holds('resolved', 'party')).toBe(false);
  }, 60000);
});
