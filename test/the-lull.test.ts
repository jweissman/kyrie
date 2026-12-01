import { describe, expect, it } from 'bun:test';
import { Lull, k } from './support/lull';

// The rest of these tests moved into the adventure's own specs (data/adventures/<id>/specs). Those left here are what
// the spec dialect cannot yet say: a fixture campaign with a module of its own (OR-5870: 2 tests).

// Different hands: a priest, a thief, a bard, a climber; a company of three that fights; and the graver branches.
describe('The Lull, by other hands', () => {

  it('a company of three lays the Old Brock for Hobday\'s bounty, and at sunset he gets up, and the bounty goes home', async () => {
    const g = await Lull.start('test/fixtures/the-lull/party.campaign.json');
    await g.play('Sixways street$', 'To the Fold-stone$', 'Sit down by the Fold-stone', "To the Tump's shoulder", 'To Linger green',
      'Talk to Hobday', 'Ask Hobday Pryce about the Old Brock', "Take Hobday Pryce's bounty", 'Take your leave',
      'To the path through the Hangers', "To the Old Brock's sett", 'Attack');
    expect(g.j.campaign.world.test({ kind: 'call', name: 'dead', args: [k('brock')] })).toBe(true);
    await g.play('To the path through the Hangers', 'To Linger green', 'Talk to Hobday', 'Tell Hobday Pryce that the Old Brock', 'Take your leave');
    const paid = g.gold;
    await g.play('=20:30');
    expect(g.knows('hired_harm')).toBe(true);
    expect(g.at('brock_risen')).toBe(k('brock_sett'));
    expect(g.gold).toBe(paid - 10);
  }, 300000);

  // A company of the sixth level: three of the fourth beat the three wardens (warriors of the second) about three
  // fights in ten, before the tactics of 7 November and after them, and this spec's seed had been one of the three
  // until those tactics changed its dice; three of the sixth about seven in ten, the spec's seed among them. Since a
  // spell is cast where it fells surer than a blow (OR-208: the company's caster finishes a warden with Heat Drain),
  // they win 30 fights of 36 seeds (32 before), and the seed 'lull' is among the six lost: the spec plays s1, won both
  // before and after.
  it('What Was Meant: a company that stands against the wardens on the bridge, and kills, and it holds', async () => {
    const g = await Lull.start('test/fixtures/the-lull/strong.campaign.json', 's1');
    await g.fixture('meant');
    expect(g.holds('killedMeant', 'party')).toBe(true);
    expect(g.ending()).toEqual([k('what_was_meant')]);
    expect(g.page).toMatch(/In the Lull you can only be killed by somebody who means it/);
  }, 600000);

});
