import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { GoldPath } from '../support/gold-path';
import { TalkWay } from '../support/talk-way';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner, type Said } from '../../src/cli/runner';

// A place that opens only at its hour is waited for (OR-10561). Following the gold at Sixways while the Lull was shut,
// a life had gone from the inn to the stone and back to the inn a third time, and never sat down by the stone: an act
// that lasts until an opening was read as bringing nothing about. Read of what the act requires (it is done only while
// the place is shut) against what the aim waits on, or against what the way to its place opens by; never of its words.
const shore = `
  Place shore "Ness" is settlement at 0, 0.
  Place quay "the quay" is room within shore at 0, 0 outdoors.
  Place inn "the inn" is room within shore at 0, 1 indoors.
  Place sands "the sands' edge" is room within shore at 1, 0 outdoors.
  Place isle "the isle" is room at 2, 0 outdoors.
  Passage door "the inn's door" is door between quay and inn.
  Passage slip "the slip" is path between quay and sands.
  Passage causeway "the causeway" is path between sands and isle taking 10 minutes
    opening when hour(clock) >= 4 and hour(clock) < 10 "The sea is over the causeway.".
  Company party "You" of 1 at quay.
  Relation landed(group).
  Rule lands when at(party, isle) and not landed(party) { Assert landed(party). }
  Action ebb(actor: group) "Sit on the wall until the ebb" {
    Requires able(actor) and at(actor, sands) and not (hour(clock) >= 4 and hour(clock) < 10).
    Time until hour 4.
    Result "The sea draws off the stones.".
  }
  Objective cross when not landed(party) toward TOWARD "Cross to the isle.".
  Goal false.`;
const noon = async (toward: string, kyr = shore) => {
  const t = await Tiny.start(kyr.replace('TOWARD', toward));
  return (await t.play('=12:00')).follow('cross');
};
// The one row led in gold taken, turn by turn, until the aim is met or nothing is gold.
const followed = async (t: Tiny, most = 10) => {
  const acts: string[] = [];
  for (let i = 0; i < most && t.gold.length; i++) {
    const [act] = t.gold;
    acts.push(act!.label);
    await t.perform(act!.command ?? act!.choice);
  }
  return acts;
};
describe('an aim whose place opens only at its hour', () => {
  it('leads to where the opening is waited for, sits it out, and goes on in by the way it opens', async () => {
    const t = await noon('isle');
    expect(await followed(t)).toEqual(['To the sands\' edge', 'Sit on the wall until the ebb', 'To the isle']);
    expect(t.where()).toBe('t__isle');
  }, 30000);
  it('says what keeps its way shut, in the way\'s own words, where nothing there waits it out', async () => {
    const t = await noon('isle', shore.replace(/ {2}Action ebb[^}]*}\n/, ''));
    expect(await followed(t)).toEqual(['To the sands\' edge']);
    expect(t.glance.continuance).toEqual({ kind: 'frontier',
      said: 'The way toward the isle is shut now. The sea is over the causeway.' });
  }, 30000);
  it('goes straight over while it is open', async () => {
    const t = (await (await Tiny.start(shore.replace('TOWARD', 'isle'))).play('=5:00')).follow('cross');
    expect(await followed(t)).toEqual(['To the sands\' edge', 'To the isle']);
  }, 30000);
});
// From the way in, the gold alone (Runner, as every client offers it), read by GoldPath: no loop and no dead end.
describe('Sixways while the Lull is shut', () => {
  it('is led by the inn to the Fold-stone, sits down there, and is there as the valley opens', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['data/campaigns/the-lull.campaign.json']));
    const c = journey.session.campaign, r = new Runner(journey.session), path = new GoldPath(c);
    const at = () => c.world.one('at', 'party'), acts: string[] = [];
    let s = await r.ask(JSON.stringify({ follow: 'lull__obj_wait_for_lull' })) as Said;
    for (let i = 0; i < 12; i++) {
      const rows = TalkWay.rows(s), gold = rows.find(x => x.aspects.includes('undertaking'));
      if (!gold) { break; }
      path.offered(rows, gold.id, at());
      s = await r.ask(JSON.stringify({ act: gold.id })) as Said;
      path.after(s, TalkWay.rows(s), false);
      acts.push(gold.label);
    }
    expect(acts).toEqual(['To Sixways street', 'Into the Waiting Woman', 'Out to Sixways street', 'To the Fold-stone',
      'Sit down by the Fold-stone and wait for the Lull']);
    expect(path.breaches).toEqual([]);
    expect(TalkWay.rows(s).map(x => x.id)).toContain('exit:lull__tump_shoulder');
  }, 60000);
});
