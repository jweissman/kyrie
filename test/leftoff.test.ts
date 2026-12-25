import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { KyrObjectives } from 'kyr-lang';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/leftoff/journey.json';

// A Hill Left Off, played by the labels a player sees. Day one begins at eight; the bell strikes at dusk, and the
// commote beats its bounds on the third dusk (day 3, eight at night). Checks are forced to pass: the branches, not the
// dice.
const campaign = 'data/campaigns/leftoff.campaign.json';
const S: typeof steps & Record<string, string[]> = steps;
describe("A Hill Left Off", () => {
  const start = async (...parts: string[]) => {
    const j = await Journey.start(campaign, "leftoff");
    j.roll('pass');
    await j.play(...S.arrive);
    for (const p of parts) { await j.play(...S[p]!); }
    return j;
  };
  const ended = (j: Journey, id: string) => j.holds('reached', 'leftoff__' + id);
  const bounds = async (j: Journey) => { await j.play('=until boundsOn()'); return j; };

  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error' || f.level === 'warning')).toEqual([]);
  }, 60000);

  it('is played from the road into the square', async () => {
    const j = await start();
    expect(j.at('party')).toBe("leftoff__green");
  }, 60000);

  it('the stile does not open until Teg has told the name', async () => {
    const j = await start();
    await j.play('Into the Two Cups');
    expect(j.holds('knows', 'party', 'bannow_way')).toBe(false);
    await j.play('Ask Teg who she is', 'Ask Teg how it began', 'Ask Teg how to get to the hill');
    expect(j.holds('knows', 'party', 'bannow_way')).toBe(true);
  }, 60000);

  it("Nest remembers her sister only when the cup, the name and Teg are all there", async () => {
    const j = await start();
    await j.play('Into the Two Cups', 'Turn the second cup over');
    expect(j.matches("Put the cup in Nest").length).toBe(0);
    await j.play('Ask Teg who she is');
    expect(j.matches("Put the cup in Nest").length).toBe(1);
    await j.play("Put the cup in Nest");
    expect(j.holds('nestMended', 'party')).toBe(true);
    expect(j.measure('mended', 'party')).toBe(1);
  }, 60000);

  it('the hill is kept: two remember, Eluned reads the name, the valley answers', async () => {
    const j = await start('nest', 'stile', 'eluned');
    expect(j.measure('mended', 'party')).toBe(2);
    expect(j.holds('elunedReads', 'party')).toBe(true);
    await bounds(j);
    expect(ended(j, 'hill_kept')).toBe(true);
  }, 120000);

  it('the answer is thin if only one remembers', async () => {
    const j = await start('nest');
    await j.play('>stile', 'Ask Dunmore what his form asks', '>chart_room', 'Ask Eluned about the Sheet', 'Ask Eluned what became', 'Tell Eluned you know what the clerk wrote', 'Tell Eluned that someone in the valley remembers');
    await bounds(j);
    expect(ended(j, 'by_heart')).toBe(true);
  }, 120000);

  it('the hill is rubbed out if nothing is done', async () => {
    const j = await start();
    await bounds(j);
    expect(ended(j, 'rubbed_out')).toBe(true);
  }, 120000);

  it("Dunmore, told how the stile is passed, goes up with his board: two hundred and twelve", async () => {
    const j = await start('nest', 'stile', 'eluned');
    await j.play('>stile', 'Tell Dunmore how the stile is passed');
    await bounds(j);
    expect(ended(j, 'counted')).toBe(true);
    expect(ended(j, 'hill_kept')).toBe(false);
  }, 120000);

  it("Dunmore is turned by his mother's scarf and asked to write Rushes: the hill is kept", async () => {
    const j = await start('nest', 'stile', 'eluned', 'scarf');
    expect(j.holds('dunmoreSees', 'party')).toBe(true);
    await j.play('Ask Dunmore to write Rushes');
    expect(j.holds('dunmoreLies', 'party')).toBe(true);
    await bounds(j);
    expect(ended(j, 'hill_kept')).toBe(true);
  }, 180000);

  it("Dunmore, turned and not asked, writes down what he sees", async () => {
    const j = await start('nest', 'stile', 'eluned', 'scarf');
    await bounds(j);
    expect(ended(j, 'counted')).toBe(true);
  }, 180000);

  it('the hill is drawn again when Hywel lends the cord, and Eluned inks it', async () => {
    const j = await start('nest', 'stile', 'cord');
    expect(j.holds('inked', 'party')).toBe(true);
    await bounds(j);
    expect(ended(j, 'inked')).toBe(true);
  }, 180000);

  it('Hywel will not lend the cord to someone who does not know why Eluned scraped the hill', async () => {
    const j = await start('nest');
    await j.play('>bell_barn');
    expect(j.matches('Tell Hywel why Eluned scraped').length).toBe(0);
    await j.play('Ask Hywel for the hill');
    expect(j.holds('holding', 'party', 'lo_cord')).toBe(false);
  }, 120000);

  it("the chapel rope is pulled at dusk, once the bell's answer is known", async () => {
    const j = await start('nest');
    await j.play('>bell_barn', ...S.bell);
    expect(j.holds('bellAnswered', 'party')).toBe(true);
    expect(j.measure('mended', 'party')).toBe(2);
  }, 120000);
  it("a mended Nest tells of the rope at the chapel door, and the bell's answer follows", async () => {
    const j = await start('nest');
    expect(j.holds('knows', 'party', 'bell_nine')).toBe(false);
    await j.play('Into the Two Cups', 'Ask Nest about the rope');
    expect(j.holds('knows', 'party', 'bell_nine')).toBe(true);
  }, 60000);
  // Mended at integration: what was done is read by what comes after it.
  it('those given a name back talk as those who have it', async () => {
    const j = await start('nest', 'stile');
    const offered = (...labels: string[]) => labels.map(l => j.matches(l).length);
    expect(offered('Ask Cai what he is making', 'Ask Hettie about the boy')).toEqual([0, 0]);
    expect(offered('Ask Cai whether he will go up the hill', 'Ask Hettie about the spoons')).toEqual([1, 1]);
    await j.play('>taproom');
    expect(offered('Ask Nest who the second cup is for', 'Ask Nest about the woman')).toEqual([0, 0]);
    expect(offered('Ask Nest how long it has been')).toEqual([1]);
  }, 60000);
  it('at the reading only those who remember say aye', async () => {
    const j = await start('nest');
    await j.play('>stile', 'Ask Dunmore what his form asks', '>chart_room', 'Tell Eluned you know what the clerk wrote',
      'Tell Eluned that someone in the valley remembers');
    const told = await j.play('=until boundsOn()');
    expect(told).toContain('Nest Hobday says aye');
    expect(told).not.toContain('Hettie by the hand');
    expect(told).not.toContain('the whole of the green');
  }, 120000);
  it('the clerk led up the hill is met there, counting, and takes back his scarf', async () => {
    const j = await start('nest');
    await j.play('>stile', 'Ask Dunmore about the scarf', 'Tell Dunmore how the stile is passed', '>crugwen');
    expect(j.at('dunmore')).toBe('leftoff__crugwen');
    await j.play('Ask Dunmore how far he has got', '>bell_barn', 'Show Hywel the scarf', '>crugwen', 'Give Dunmore his scarf');
    expect(j.holds('holding', 'party', 'lo_scarf')).toBe(false);
    expect(j.holds('dunmoreSees', 'party')).toBe(false);
  }, 120000);
  it('the hill, the cup and the stone are aims, and no one ending is', async () => {
    const j = await start();
    const aims = () => KyrObjectives.held(j.campaign.world).map(a => a.id.replace('leftoff__', ''));
    expect(aims()).toEqual([]);
    await j.play('Into the Two Cups', 'Ask Teg who she is', 'Ask Teg how it began', 'Ask Teg how to get to the hill');
    expect(aims()).toEqual(['up_the_hill']);
    await j.play('Turn the second cup over', 'Ask Nest about Aberdoon');
    expect(aims()).toEqual(['up_the_hill', 'whose_cup', 'at_the_stone']);
    await j.play('Put the cup in Nest');
    expect(aims()).toEqual(['up_the_hill', 'at_the_stone']);
  }, 60000);
});
