import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { Endings } from 'kyr-lang';
import { KyrLint } from '../src/cli/kyr-lint';
import steps from './fixtures/gaddow/journey.json';

// The Orchard on the Water, played by the labels a player sees. The clock starts at eight on Wassail morning; the
// spark is at one; supper at two; the Orchard is fired from ten, and midnight is the end.
const campaign = 'data/campaigns/gaddow.campaign.json';
const S: typeof steps & Record<string, string[]> = steps;
const title = (j: Journey) => Endings.reached(j.campaign.world)?.title;
const start = async (...parts: string[]) => {
  const j = await Journey.start(campaign, 'gaddow', { pages: 'read' });
  for (const p of ['arrive', ...parts]) { await j.play(...S[p]!); }
  return j;
};

describe('The Orchard on the Water', () => {
  it('lints clean', async () => {
    expect((await KyrLint.campaign(campaign)).filter(f => f.level === 'error')).toEqual([]);
  }, 60000);

  it('the keepers at one table, the pockets worked, the Orchard in bloom (three lamps)', async () => {
    const j = await start('lamp', 'edda', 'supper', 'water', 'fire');
    expect(j.measure('water', 'cut')).toBe(0);
    expect(title(j)).toBe('The Orchard in Bloom');
  }, 120000);

  it('the lamp left lit burns the Orchard by the afternoon', async () => {
    const j = await start();
    await j.play('=until hour(clock) >= 14');
    expect(j.holds('burnt', 'party')).toBe(true);
    expect(title(j)).toBe('The Early Spring');
  }, 60000);

  it('nothing done, midnight passes', async () => {
    const j = await start('lamp');
    await j.play('=until day(clock) >= 2');
    expect(title(j)).toBe('Wassail Without');
  }, 60000);

  it('Edda does not answer a knock, but opens to a face at the window', async () => {
    const j = await start('lamp');
    await j.play('^To Long Meg', '^To Old Nan', 'Knock at Edda');
    expect(j.holds('eddaOpen', 'party')).toBe(false);
    await j.play('Go round to the window');
    expect(j.holds('eddaOpen', 'party')).toBe(true);
  }, 60000);

  it('Edda told behind her back: two lamps, and her door shut', async () => {
    const j = await start('lamp', 'confess', 'betray', 'pockets_soft', 'flight', 'late', 'fire_head');
    expect(j.holds('eddaBetrayed', 'party')).toBe(true);
    expect(j.holds('eddaOpen', 'party')).toBe(false);
    expect(title(j)).toBe('The Orchard, and Two Lamps');
  }, 120000);

  it('Edda kept secret, the key lifted and the ducks coaxed with bread: the Orchard goes up, the doors stay dark', async () => {
    const j = await start('lamp', 'confess', 'secret', 'pockets_hard', 'flight', 'late', 'fire_head');
    expect(j.holds('eddaSecret', 'party')).toBe(true);
    expect(title(j)).toBe('The Orchard, and Three Dark Doors');
  }, 120000);

  it('the parish carries the shells up the hill and the red apples fail', async () => {
    const j = await start('lamp', 'carry', 'late');
    expect(j.at('perdita')).toBe('gaddow__head');
    await j.play(...S.fire_head!);
    expect(title(j)).toBe('The Orchard, Carried');
  }, 120000);

  it('with no water, the Orchard is lit where she lies', async () => {
    const j = await start('lamp', 'late');
    await j.play(...S.fire_low!);
    expect(title(j)).toBe('A Glow Over the Trees');
  }, 120000);
});
