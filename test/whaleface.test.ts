import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { Endings } from 'kyr-lang';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/whaleface/journey.json';

// A Face for the Whale, played by the labels a player sees. The clock starts at eight on the first morning (watch 0);
// the mere holds a face only from six in the evening; the sea sands only from four to ten at the ebb.
const campaign = 'data/campaigns/whaleface.campaign.json';
const S: Record<string, string[]> = steps;
const title = (j: Journey) => Endings.reached(j.campaign.world)?.title;
const start = async (...parts: string[]) => {
  const j = await Journey.start(campaign, 'whaleface');
  for (const p of parts) { await j.play(...S[p]!); }
  return j;
};

describe('A Face for the Whale', () => {
  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);

  it('Mererid names the walk, and the jar that a walked whale leaves', async () => {
    const j = await start('arrive', 'mererid');
    expect(j.holds('knows', 'party', 'walk_known')).toBe(true);
    expect(j.holds('knows', 'party', 'jar_known')).toBe(true);
  }, 60000);

  it('the whole walk, with the north told: the whale is answered (A Face for the Whale)', async () => {
    const j = await start('arrive', 'mererid', 'pellick', 'rhodri', 'tippet', 'carys', 'walk', 'weir', 'landing', 'sands');
    expect(title(j)).toBe('A Face for the Whale');
    expect(j.holds('olwenSaw', 'party')).toBe(true);
    expect(j.holds('mererSpoke', 'party')).toBe(true);
  }, 120000);

  it('the walk without the north told, and the squall met with oil: the whale goes alone (Eleven Breaths)', async () => {
    const j = await start('arrive', 'mererid', 'pellick', 'rhodri', 'carys', 'walkSquall');
    expect(j.holds('squallHit', 'party')).toBe(false);
    await j.play(...S.weir!, ...S.landing!, ...S.sands!);
    expect(title(j)).toBe('Eleven Breaths');
  }, 120000);

  it('a squall on the open mere with nothing done about it costs the whale height', async () => {
    const j = await start('arrive', 'mererid', 'pellick', 'rhodri', 'carys', 'walkLate');
    expect(j.holds('squallHit', 'party')).toBe(true);
  }, 120000);

  it('a ring of boats and Pellick\'s lanterns carry the whale through a squall', async () => {
    const j = await start('arrive', 'mererid', 'pellick', 'rhodri', 'carys');
    j.roll('pass');
    await j.play(...S.walkRing!);
    expect(j.holds('stilled', 'party')).toBe(true);
    expect(j.holds('squallHit', 'party')).toBe(false);
    expect(j.holds('lamplit', 'party')).toBe(true);
  }, 120000);

  it('the hauling goes on if nobody stops Rhodri (The Lamp of Sennet)', async () => {
    const j = await start('arrive');
    await j.play('=until hauls() >= 3');
    expect(title(j)).toBe('The Lamp of Sennet');
  }, 120000);

  it('cutting the net lets the mere keep the whale (The Mere Keeps It)', async () => {
    const j = await start('arrive', 'toWater');
    await j.play('Cut the net-line');
    expect(title(j)).toBe('The Mere Keeps It');
  }, 60000);

  it('a whale left hanging comes down in the water-meadows (Down on the Water-Meadows)', async () => {
    const j = await start('arrive', 'toQuay');
    j.roll('pass');
    await j.play("Wedge the capstan's pawl");
    expect(j.holds('rhodriCrossed', 'party')).toBe(true);
    await j.play('=until sag() >= 6');
    expect(title(j)).toBe('Down on the Water-Meadows');
  }, 120000);

  it('Olwen opens the sluice only for the sight of the whale; a crowbar is the other way, and she remembers it', async () => {
    const j = await start('arrive', 'mererid', 'pellick', 'rhodri', 'tippet', 'carys', 'walk');
    await j.play('To Tarbolt');
    expect(j.matches('Bring the whale over the mill yard').length).toBe(0);
    await j.play('Ask Olwen to open the sluice');
    expect(j.matches('Bring the whale over the mill yard').length).toBe(1);
  }, 120000);
});
