import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/lowlight/journey.json';

// Act Three at Lowlight, played by the labels a player sees. The masks are dealt from the seed, so the journeys that need
// one gift (the plain mask) look for it by wearing each mask, as a player would; the others take roads every deal allows
// (Maugh to Holin, Quince's whetstone to Cue's shears, a bought lantern).
describe('Act Three at Lowlight', () => {
  const campaign = 'data/campaigns/lowlight.campaign.json';
  const play = async (...parts: string[][]) => {
    const j = await Journey.start(campaign, 'lowlight');
    await j.play(...parts.flat());
    return j;
  };
  // The first of a few seeds that deal a mask which will not let its wearer lie: worn at the green room, on the way to the stage.
  const withPlain = async (...before: string[][]) => {
    for (const seed of ['lowlight', 'a', 'b', 'c', 'd', 'e']) {
      const j = await Journey.start(campaign, seed);
      await j.play(...before.flat(), 'To the ribbed sand', 'To the Playhouse forecourt', 'To the pit', 'To the stage', 'To the green room');
      for (const m of ['Widow', 'Pilot', 'Fool', 'Sea']) {
        if (/tongue lies down/.test(await j.step(`Put on the ${m}'s mask`))) { await j.play('To the stage'); return j; }
        await j.step(`Take off the ${m}'s mask`);
      }
    }
    throw new Error('no seed dealt a plain mask');
  };
  const ended = (j: Journey, id: string) => j.holds('reached', 'lowlight__' + id);

  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);

  it('is finished by the Reeve in her own words: Thirty-One Years', async () => {
    const j = await play(steps.own);
    expect(ended(j, 'thirty_one_years')).toBe(true);
  }, 120000);

  it('is finished as written, if the Reeve is let: The Salt Wife', async () => {
    const j = await play(steps.toSea, steps.written, steps.maughHolin, steps.fetchMarde, steps.sceneWritten);
    expect(ended(j, 'salt_wife')).toBe(true);
  }, 120000);

  it('is played by a stranger in the mask that cannot lie: A True Sentence', async () => {
    const j = await withPlain(steps.toSea, steps.maughHolin);
    await j.play(...steps.scenePlain);
    expect(ended(j, 'true_sentence')).toBe(true);
    expect(ended(j, 'good_understudy')).toBe(false);
  }, 120000);

  it('lets Quince and Tibyl see it, and Cue say so', async () => {
    const j = await Journey.start(campaign, 'lowlight');
    const told = await j.play(...steps.ownCompany);
    expect(ended(j, 'thirty_one_years')).toBe(true);
    expect(told).toContain('Five stars');
    expect(told).toContain('career in the dark');
  }, 120000);

  it('goes down to Holin with the mask that breathes water, and brings him up', async () => {
    for (const seed of ['lowlight', 'a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      const j = await Journey.start(campaign, seed);
      await j.play('To the Ebb market', 'Ask Tibyl whether the sand is safe', 'Buy › A lantern', 'To the end of the rope', 'To the ribbed sand', 'To the Playhouse forecourt', 'To the pit', 'To the stage', 'To the green room');
      let gilled = false;
      for (const m of ['Widow', 'Pilot', 'Fool', 'Sea']) {
        if (/thick and sweet/.test(await j.step(`Put on the ${m}'s mask`))) { gilled = true; break; }
        await j.step(`Take off the ${m}'s mask`);
      }
      if (!gilled) continue;
      await j.play('To the stage', ...steps.holinBelow);
      expect(j.matches('Play the Wife yourselves').length).toBeGreaterThan(0);
      return;
    }
    throw new Error('no seed dealt a gill mask');
  }, 120000);

  it('sets the company down on the Stair if it is on the Flats when the Bore comes', async () => {
    const j = await play(steps.ropeOut, steps.wait);
    expect(ended(j, 'set_down')).toBe(true);
  }, 120000);

  it('passes quietly for a company that never leaves the Stair', async () => {
    const j = await play(['To the Ebb market'], steps.wait);
    expect(ended(j, 'quiet_night')).toBe(true);
  }, 120000);

  it('does not let a scene be played in the dark', async () => {
    const j = await withPlain(steps.toSea.filter(s => !s.startsWith('Buy')), steps.maughHolin);
    expect(j.matches('Play the Wife yourselves')).toEqual([]);
    expect(ended(j, 'true_sentence')).toBe(false);
  }, 120000);
});
