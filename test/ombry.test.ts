import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { Endings } from 'kyr-lang';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/ombry/journey.json';

// When the Moths Are Late, played by the labels a player sees. The moths wait on the scarp from watch 60 (dusk) and go
// over the ridge at watch 108 (two in the morning); the village rings Old Gammer at watch 84 if Hesper has not been
// brought round. What they sing is drawn once from the seed: 'a' draws a climb, 'b' a fall, 'd' one note held.
const campaign = 'data/campaigns/ombry.campaign.json';
const S: typeof steps & Record<string, string[]> = steps;
const L = (n: string) => 'ombry__' + n;
const title = (j: Journey) => Endings.reached(j.campaign.world)?.title;
const flight = (j: Journey) => j.measure(L('flight'));
const start = async (seed: string, ...parts: string[]) => {
  const j = await Journey.start(campaign, seed);
  for (const p of parts) { await j.play(...S[p]!); }
  return j;
};
// What a company that has heard the phrase must sing back: a climb is answered by a fall, a fall by a climb, a note
// by a note.
const turned = (phrase: number) => ['', 'a fall that stops short', 'a climb that hangs', 'one note, held'][phrase]!;
const copied = (phrase: number) => ['', 'a climb that hangs', 'a fall that stops short', 'one note, held'][phrase]!;
const prepared = ['nettie', 'hesper_trust', 'cottage', 'corwen', 'lamps'];

describe('When the Moths Are Late', () => {
  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);

  it('draws what the moths sing from the seed, and each phrase is answered by its shape turned over', async () => {
    for (const [seed, phrase] of [['a', 1], ['b', 2], ['d', 3]] as const) {
      const j = await start(seed, ...prepared);
      expect(j.measure(L('phrase'))).toBe(phrase);
      await j.play(...S.listen!);
      expect(j.holds('knows', 'party', L(['', 'heard_rise', 'heard_fall', 'heard_held'][phrase]!))).toBe(true);
      await j.play('>ombry__calling', `Answer them on the glass harp: ${turned(phrase)}`);
      expect(flight(j)).toBe(1);
    }
  }, 240000);

  it('has Hesper answer them herself, when the company has made its peace with her scarp', async () => {
    const j = await start('d', ...prepared, 'listen');
    await j.play('>ombry__sweep', 'Ask Hesper to come up to the terrace tonight and answer them', '>ombry__calling');
    expect(j.at(L('hesper'))).toBe(L('calling'));
    await j.play('Tell Hesper what you heard: one note, held, that shakes');
    expect(flight(j)).toBe(1);
    expect(j.measure(L('singer'))).toBe(2);
    expect(j.measure(L('spared'))).toBe(1);
    await j.play('=144');
    expect(title(j)).toBe("The Caller's Daughter");
  }, 240000);

  it('lets Hesper sing a wrong shape without losing the night: she is told to try again, and the company can answer', async () => {
    const j = await start('d', ...prepared, 'listen');
    await j.play('>ombry__sweep', 'Ask Hesper to come up to the terrace tonight and answer them', '>ombry__calling',
      'Tell Hesper what you heard: a climb that hangs');
    expect(flight(j)).toBe(0);
    expect(j.measure(L('calm'))).toBe(1);
    await j.play('Answer them on the glass harp: one note, held');
    expect(flight(j)).toBe(1);
  }, 240000);

  it('makes Hesper the Caller when the company sang and told her she could, in seven years', async () => {
    const j = await start('a', ...prepared, 'listen');
    await j.play('>ombry__calling', `Answer them on the glass harp: ${turned(1)}`);
    expect(flight(j)).toBe(1);
    expect(j.at(L('hesper'))).toBe(L('calling'));
    await j.play('Tell Hesper she could do it herself, in seven years');
    expect(j.measure(L('taught'))).toBe(1);
    await j.play('=144');
    expect(title(j)).toBe("The Caller's Daughter");
  }, 240000);

  it('reads the lintel by the shutter, sings in its own voice, and argues the thorn kept: The Lampfall', async () => {
    const j = await start('b', 'nettie', 'shutter', 'corwen', 'lamps');
    expect(j.holds('knows', 'party', L('turn_known'))).toBe(true);
    await j.play(...S.listen!, '>ombry__calling');
    j.roll('pass');
    await j.play(`Answer them with your voice: ${turned(2)}`);
    expect(flight(j)).toBe(1);
    expect(j.measure(L('singer'))).toBe(1);
    await j.play('Ask Sister Cuthra why the thorn should not be swept', '=132');
    expect(j.measure(L('trust'))).toBe(0);
    await j.play('Argue that the thorn must not be swept');
    expect(j.measure(L('spared'))).toBe(1);
    await j.play('=144');
    expect(title(j)).toBe('The Lampfall');
  }, 240000);

  it('sweeps the thorn, if nobody says what is in it: The Swept Thorn', async () => {
    const j = await start('b', ...prepared, 'listen');
    await j.play('>ombry__calling', `Answer them on the glass harp: ${turned(2)}`, '=144');
    expect(flight(j)).toBe(1);
    expect(j.measure(L('spared'))).toBe(0);
    expect(title(j)).toBe('The Swept Thorn');
  }, 240000);

  it('brings the moths down on the village, if its lights are still lit: Streetlight', async () => {
    const j = await start('d', 'nettie', 'shutter');
    await j.play(...S.listen!, '>ombry__calling');
    expect(j.measure(L('furnace'))).toBe(0);
    j.roll('pass');
    await j.play(`Answer them with your voice: ${turned(3)}`);
    expect(flight(j)).toBe(2);
    await j.play('=144');
    expect(title(j)).toBe('Streetlight');
  }, 240000);

  it('rings Old Gammer when the company asks for it at dusk: Old Gammer', async () => {
    const j = await start('a', 'nettie');
    await j.play('>ombry__yard', '=62', 'Pull Old Gammer\'s rope');
    expect(flight(j)).toBe(3);
    await j.play('=144');
    expect(title(j)).toBe('Old Gammer');
  }, 240000);

  it('has the village ring it by itself at ten, unless Hesper has been given her scarp back', async () => {
    const lost = await start('a');
    await lost.play('=90');
    expect(flight(lost)).toBe(3);
    const held = await start('a', 'nettie', 'hesper_trust');
    await held.play('=95');
    expect(flight(held)).toBe(0);
    expect(held.holds('state', L('old_gammer'), 'hung')).toBe(true);
  }, 240000);

  it('lets them go over the ridge at two if nobody answers: The Flight Goes By', async () => {
    const j = await start('a', 'nettie', 'hesper_trust');
    await j.play('=110');
    expect(flight(j)).toBe(4);
    await j.play('=132');
    expect(title(j)).toBe('The Flight Goes By');
  }, 240000);

  it('sends them over the ridge after two wrong answers, and the first is only a shifting', async () => {
    const j = await start('a', ...prepared, 'listen');
    await j.play('>ombry__calling', `Answer them on the glass harp: ${copied(1)}`);
    expect(flight(j)).toBe(0);
    expect(j.measure(L('calm'))).toBe(1);
    await j.play('Answer them on the glass harp: one note, held');
    expect(flight(j)).toBe(4);
  }, 240000);

  it('turns them over the ridge from a light carried on the scarp', async () => {
    const j = await start('a', 'nettie');
    await j.play('>ombry__ledge', '=62', 'a candle: Light', '=+2');
    expect(j.measure(L('shied'))).toBe(1);
    expect(j.measure(L('calm'))).toBe(1);
  }, 240000);

  it('reads the eggs under the moss by brushing the bark', async () => {
    const j = await start('a');
    await j.play('>ombry__thorns', 'Brush the moss off a branch');
    expect(j.holds('knows', 'party', L('egg_known'))).toBe(true);
  }, 240000);

  describe('mended at integration', () => {
    it('pitches its own night, not the template\'s words', async () => {
      const c = JSON.parse(await Bun.file(campaign).text()) as { pitch: { text: string } };
      expect(c.pitch.text).toContain('Caller');
    });
    it('has the talks that were only words teach what they tell, and Corwen mend only once he has said he can', async () => {
      const j = await start('a', 'nettie', 'hesper_trust', 'cottage');
      await j.play('>ombry__lower', 'Ask Nettie about the thorn', '>ombry__sweep', 'Ask Hesper about her mother');
      expect(j.holds('knows', 'party', L('moss_hint'))).toBe(true);
      expect(j.holds('knows', 'party', L('listening_known'))).toBe(true);
      await j.play('>ombry__furnace');
      expect(j.page).not.toContain('Say nothing for an hour while Corwen mends the harp');
      await j.play('Ask Corwen about the Caller\'s glass harp');
      expect(j.holds('knows', 'party', L('mend_known'))).toBe(true);
      await j.play('Say nothing for an hour while Corwen mends the harp');
      expect(j.holds('state', L('harp'), 'mended')).toBe(true);
    }, 240000);
    // One cycle with the Seventh Dark: the Keeper tells where the moths come from (Selve's lampwings).
    it('has Sister Cuthra tell where the moths come from: Selve, and its night of the dark', async () => {
      const j = await start('a');
      await j.play('>ombry__yard', 'Ask Sister Cuthra what the knots are', 'Ask Sister Cuthra where the moths come from');
      expect(j.holds('knows', 'party', L('cycle_known'))).toBe(true);
    }, 120000);
  });
});
