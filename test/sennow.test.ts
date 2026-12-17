import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/sennow/journey.json';

// The Looking-Water, played by the labels a player sees. The company arrives on the first morning; the water stills at
// ten that night (watch 84) and lifts at four (120); the lamp is riveted at one on the second day (174) and the story
// closes at two (180).
const campaign = 'data/campaigns/sennow.campaign.json';
const S: typeof steps & Record<string, string[]> = steps;
describe("The Looking-Water", () => {
  const start = async (...parts: string[]) => {
    const j = await Journey.start(campaign, "sennow", { pages: 'read' });
    await j.play(...S.arrive);
    for (const p of parts) { await j.play(...S[p]!); }
    return j;
  };
  const ended = (j: Journey) => j.campaign.world.related('reached').map(r => r.args[0]);
  const kind = ['swear', 'tegwen', 'idris', 'tell', 'out', 'read', 'back'];

  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error' || f.level === 'warning')).toEqual([]);
  }, 60000);

  it('keeps the boats drawn up until the rule is sworn and the water stills', async () => {
    const j = await start();
    await expect(j.play('^To the middle of the Looking-Water')).rejects.toThrow();
    await j.play(...S.swear);
    await expect(j.play('^To the middle of the Looking-Water')).rejects.toThrow();
    await j.play(...S.out);
    expect(j.at('party')).toBe('sennow__mid');
  }, 60000);

  it('takes a brother and a sister out in one boat, and the Hart is read in the water', async () => {
    const j = await start(...kind);
    expect(j.at('party')).toBe('sennow__quay');
    expect(j.holds('knows', 'party', 'idris_saw')).toBe(true);
    expect(j.holds('knows', 'party', 'glare_known')).toBe(true);
    expect(j.holds('knows', 'party', 'window_known')).toBe(true);
    expect(j.holds('siblingsMet', 'party')).toBe(true);
    expect(j.holds('knows', 'party', 'bearing_known')).toBe(true);
    expect(j.holds('holding', 'party', 'cv_slate')).toBe(true);
  }, 60000);

  it('The Hooded Lamp: the slate shown to Cadell before the rivets', async () => {
    const j = await start(...kind, 'gate', 'wait');
    expect(j.holds('hoodCut', 'party')).toBe(true);
    expect(j.holds('state', 'hood', 'fitted')).toBe(true);
    expect(ended(j)).toContain('sennow__hooded_lamp');
  }, 60000);

  it('The Bright Pass: nothing done, the lamp goes up as drawn', async () => {
    const j = await start('wait');
    expect(ended(j)).toContain('sennow__bright_pass');
    expect(j.holds('state', 'lens', 'caged')).toBe(true);
  }, 60000);

  it('The Dark Pass: the lens broken in the night', async () => {
    const j = await start('smash', 'wait');
    expect(j.holds('state', 'lens', 'smashed')).toBe(true);
    expect(ended(j)).toContain('sennow__dark_pass');
  }, 60000);

  it('the hood is refused after the rivets', async () => {
    const j = await start(...kind);
    await j.play('=until riveted()', '^To the lamp-house at the Gate', 'Ask Cadell whether the lamp can still be altered');
    expect(j.holds('hoodCut', 'party')).toBe(false);
  }, 60000);

  it('the bearing can be worked out from the sky, without the water', async () => {
    const j = await start();
    await j.play('^Into Tegwen\'s house', 'Ask Tegwen about the Reading', 'Ask Tegwen where the Hart stands at the turning');
    j.roll('pass');
    await j.play('^Out to the quay', '^To the lamp-house at the Gate', 'Work out, from the Hart\'s rising, where the lamp will foul the water', 'Show Cadell where the lamp would foul the water');
    expect(j.holds('hoodCut', 'party')).toBe(true);
  }, 60000);

  it('Tegwen is told what the water showed of her window', async () => {
    const j = await start(...kind);
    await j.play('=120', '^Into Tegwen\'s house', 'Tell Tegwen what the water shows of her window');
    expect(j.holds('knows', 'party', 'window_known')).toBe(true);
  }, 60000);

  it('Tegwen teaches whoever has read the water', async () => {
    const j = await start(...kind);
    await j.play('=120', '^Into Tegwen\'s house', '^Talk to Tegwen');
    await j.play('^Ask Tegwen to teach');
    expect(j.holds('taught', 'party')).toBe(true);
  }, 60000);

  describe('mended at integration', () => {
    it('Tegwen, told her window is dark in the water, comes down to the boat: she would not be at home', async () => {
      const j = await start('swear', 'out', 'read');
      expect(j.holds('knows', 'party', 'window_known')).toBe(true);
      await j.play('^To the quay', '^Into Tegwen\'s house', 'Tell Tegwen what the water shows of her window');
      expect(j.holds('tegwenComes', 'party')).toBe(true);
      await j.play('^Out to the quay');
      expect(j.at('tegwen')).toBe('sennow__quay');
    }, 60000);
    it('pitches its own night, not the template\'s words', async () => {
      const c = JSON.parse(await Bun.file(campaign).text()) as { pitch: { text: string } };
      expect(c.pitch.text).toContain('Sennow');
    });
  });
});
