import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/glassfall/journey.json';

// The Night of the Glassfall, played by the labels a player sees. The Fall comes at midnight on the first night
// (watch 96) and ends at two; dawn is the second morning at eight.
describe("The Night of the Glassfall", () => {
  const campaign = 'data/campaigns/glassfall.campaign.json';
  const start = async () => Journey.start(campaign, "glassfall");
  const reached = (j: Journey, ending: string) => j.holds('reached', 'glassfall__' + ending);
  const gl = (id: string) => 'glassfall__' + id;
  const prepared = async (j: Journey) => { await j.play(...steps.arrive, ...steps.warden, ...steps.felt, ...steps.hood, '=day 2 02:10'); };

  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);

  it('is played from the road into the square', async () => {
    const j = await start();
    await j.play(...steps.arrive);
    expect(j.at('party')).toBe(gl('square'));
  }, 60000);

  it('hands over the nets and the felt, and the Warden names the unnamed stones', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.warden, ...steps.felt);
    expect(j.holds('netted', 'party')).toBe(true);
    expect(j.holds('knows', 'party', gl('nine_known'))).toBe(true);
    expect(j.page).toContain('Tibyl Sark is paid');
  }, 120000);

  it('flays a company that stands in the open on the Catchfield at midnight', async () => {
    const j = await start();
    await j.play(...steps.arrive, 'To the Catchfield', 'Wait until dark');
    j.roll('fail');
    await j.play('Wait an hour', 'Wait an hour', 'Wait an hour', 'Wait an hour');
    expect(j.page).toContain('a thousand small knives');
    expect(reached(j, 'cut')).toBe(true);
  }, 120000);

  it('lets a company under felt watch the Fall unharmed, and hear the field', async () => {
    const j = await start();
    await prepared(j);
    expect(j.page).toContain('Someone is arguing about a cow');
    expect(reached(j, 'cut')).toBe(false);
  }, 120000);

  it('catches the ninth stone whole in the net, and the voice names a boy with a lamp', async () => {
    const j = await start();
    await prepared(j);
    await j.play(...steps.nine);
    expect(j.holds('heardVail', 'party')).toBe(true);
    expect(j.holds('knows', 'party', gl('tenth_known'))).toBe(true);
    expect(j.page).toContain('Hold the lamp higher, Maugh');
  }, 180000);

  it('ends in Two Stones when the son, the father and the voice are all brought together', async () => {
    const j = await start();
    await prepared(j);
    await j.play(...steps.nine, ...steps.tenth, ...steps.maugh, ...steps.holin, '=day 2 08:00');
    expect(j.holds('maughHeard', 'party')).toBe(true);
    expect(j.holds('holinKnows', 'party')).toBe(true);
    expect(reached(j, 'two_stones')).toBe(true);
  }, 240000);

  it('ends at The Ninth Stone when Holin has his mother but is not told whose lamp it was', async () => {
    const j = await start();
    await prepared(j);
    await j.play(...steps.nine, 'To the square of Cullet', 'Into the annealing-house', 'Talk to Holin Kettle', 'Give Holin the bead from the ninth stone', '=day 2 08:00');
    expect(reached(j, 'singer_home')).toBe(true);
    expect(reached(j, 'two_stones')).toBe(false);
  }, 240000);

  it('ends at The Cabinet when the bead is sold, and Holin never has it', async () => {
    const j = await start();
    await prepared(j);
    await j.play(...steps.nine, 'To the square of Cullet', 'Talk to Dorrit Calloway', 'Sell Dorrit the bead from the ninth stone', '=day 2 08:00');
    expect(j.holds('soldVail', 'party')).toBe(true);
    expect(j.measure('quantity', 'party', 'gold')).toBeGreaterThan(300);
    expect(reached(j, 'cabinet')).toBe(true);
  }, 240000);

  it('lets the collector hear it once if Holin allows', async () => {
    const j = await start();
    await prepared(j);
    await j.play(...steps.nine, 'To the square of Cullet', 'Into the annealing-house', 'Talk to Holin Kettle', 'Give Holin the bead from the ninth stone', 'Out to the square of Cullet', 'Talk to Dorrit Calloway', 'Tell Dorrit Holin has heard it');
    expect(j.holds('dorritHeard', 'party')).toBe(true);
    expect(j.page).toContain('so much better than anyone said');
  }, 240000);

  it('gives Tibyl her laugh back from the fourth stone', async () => {
    const j = await start();
    await prepared(j);
    await j.play(...steps.fourth, 'To the square of Cullet', "Into the Sarks' shed", 'Talk to Tibyl Sark', 'Give Tibyl the bead from the fourth stone');
    expect(j.holds('tibylHeard', 'party')).toBe(true);
    expect(j.page).toContain('The Warden’s Hat');
  }, 240000);

  it('leaves only shards of the ninth stone where there is no net, and Holin has the middle missing', async () => {
    const j = await start();
    await j.play(...steps.arrive, 'To the Catchfield', 'Talk to Dame Isaut Pyrrh', 'Ask Dame Isaut what the Fall is', 'Ask Dame Isaut about the stones', 'Take your leave', 'To the square of Cullet', "Into the Sarks' shed", 'Buy a length of quilted felt', 'Out to the square of Cullet', ...steps.hood, '=day 2 02:10');
    await j.play('Pick over the sand at the ninth stone', 'To the square of Cullet', 'Into the annealing-house', 'Talk to Holin Kettle', 'Give Holin the shards', '=day 2 08:00');
    expect(j.holds('holinShards', 'party')).toBe(true);
    expect(reached(j, 'fragments')).toBe(true);
  }, 240000);

  it('shelters the Stand\'s visitors if the felt is hung on it, and nobody is cut', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...steps.warden, ...steps.felt, ...steps.coverStand, '=day 2 03:00');
    expect(j.holds('standSafe', 'party')).toBe(true);
    expect(j.holds('standCut', 'party')).toBe(false);
  }, 240000);

  it('cuts the visitors if nobody saves the Stand, and Dame Isaut counts them', async () => {
    const j = await start();
    await prepared(j);
    expect(j.holds('standCut', 'party')).toBe(true);
    await j.play('Tell Dame Isaut about the thirty');
    expect(j.page).toContain('Eleven');
  }, 240000);

  it('lets a company that stays below hear the Fall through the roof', async () => {
    const j = await start();
    await j.play(...steps.arrive, 'Into the Fall cellars', '=day 2 00:30');
    expect(j.page).toContain('people talking');
    await j.play('=day 2 08:00');
    expect(reached(j, 'cellar')).toBe(true);
  }, 240000);

  const nimAsked = ['Talk to Nim Sark', 'Suggest she say something rude about the Wardens', 'Take your leave'];

  it('lets Nim run out to the field at midnight, and a company under felt can pull her in', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...nimAsked, ...steps.warden, ...steps.felt, ...steps.hood, '=day 2 00:10');
    expect(j.page).toContain('a child is running');
    await j.play('Pull Nim Sark in under your felt');
    expect(j.holds('nimSafe', 'party')).toBe(true);
    await j.play('=day 2 02:10', 'To the square of Cullet', 'Talk to Nim Sark', 'Ask Nim what she said to the sky');
    expect(j.page).toContain('put in a goat');
    expect(j.holds('nimHurt', 'party')).toBe(false);
  }, 240000);

  it('leaves Nim cut and her grandmother shut away if nobody goes to her', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...nimAsked, ...steps.warden, ...steps.felt, ...steps.hood, '=day 2 02:10');
    expect(j.holds('nimHurt', 'party')).toBe(true);
    expect(j.page).toContain("Tibyl’s door, when you pass it, is shut");
  }, 240000);

  it('shows a company in the cellar the empty place on the bench', async () => {
    const j = await start();
    await j.play(...steps.arrive, ...nimAsked, 'Into the Fall cellars', '=day 2 00:30');
    expect(j.page).toContain('place on the bench is empty');
  }, 240000);

  it('ends Under Felt for a company that watched and gathered nothing', async () => {
    const j = await start();
    await prepared(j);
    await j.play('=day 2 08:00');
    expect(reached(j, 'under_felt')).toBe(true);
  }, 240000);

  it('ends among strangers\' voices for a company that gathered the nets and heard one', async () => {
    const j = await start();
    await prepared(j);
    await j.play('Gather the beads from the nets', 'Put one of the beads from the net between your back teeth', 'To the square of Cullet');
    expect(j.page).toContain('the grey one is lame');
    await j.play('=day 2 08:00');
    expect(reached(j, 'strangers')).toBe(true);
  }, 240000);

  it('ends carrying the voice if the bead of the ninth stone is heard and kept', async () => {
    const j = await start();
    await prepared(j);
    await j.play(...steps.nine, '=day 2 08:00');
    expect(reached(j, 'kept')).toBe(true);
  }, 240000);
});
