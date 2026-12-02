import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/skirl/journey.json';

// The Skirl, played by the labels a player sees: one journey to each of its endings.
describe("The Skirl", () => {
  const campaign = 'data/campaigns/skirl.campaign.json';
  const play = async (key: keyof typeof steps) => { const j = await Journey.start(campaign, "skirl"); await j.play(...steps[key]); return j; };
  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);
  it('Both Voices: the old tuning learned, Hesper brought round, the Span sung whole', async () => {
    const j = await play('whole');
    expect(j.page).toContain("a bridge that was not there at breakfast");
    expect(j.page).toContain("a third voice comes up the gorge");
    expect(j.page).not.toContain("Haldo Ebbet comes up");
  }, 60000);
  it('Both Voices, and a Ferryman: Haldo is told what Hesper said of Wat', async () => {
    const j = await play('haldo');
    expect(j.page).toContain("Haldo Ebbet comes up the Four Hundred Steps");
  }, 60000);
  it('The Flat Way: Corrie alone, in the old tuning, with the wedding single file', async () => {
    const j = await play('flat');
    expect(j.page).toContain("four hours late");
    expect(j.page).toContain("a flat, comfortable note"); // the goose crosses the narrow Span unafraid
  }, 60000);
  it('What the Span Gave: the wedding led out on a thin Span', async () => {
    const j = await play('thin');
    expect(j.page).toContain("goose walks to the sag");
    expect(j.page).toContain("Haldo Ebbet takes eleven people out of the river");
  }, 60000);
  it('By the Rope: the wedding goes down the Steps and over the ferry', async () => {
    const j = await play('rope');
    expect(j.page).toContain("Forty geese arrive unharmed and angry");
  }, 60000);
  it('The Wedding Goes Without You: the second dusk comes', async () => {
    const j = await play('without');
    expect(j.page).toContain("Odile Pauncefoot is married off at dusk");
  }, 60000);
});
