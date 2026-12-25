import { describe, expect, it } from 'bun:test';
import { Glanced } from '../../support/glanced';
import { GoldRounds } from '../../support/gold-rounds';
import { OpeningBeats } from '../../../scripts/opening-beats';
import { StockOpenings } from '../../../src/world/stock-openings';
import { PlayTool } from '../../../src/cli/play-tool';

// The undercroft begun in the reference country (OR-2320): `--opening undercroft` on s0, the brothers' errand, played
// by the page's gold as a cold player follows it on the runner's own offer (scripts/opening-beats.ts), every glance in
// the strict Atlas grounds. Its beats by act: the dark's first frame three acts by the senses (two lights and the wall
// felt) and nothing else; at the light, the four colours of the place drawn, its own aim offered before the life's
// errand and gold on taking it up; the novice beside you; the keeper talked round and the shrine come up into, then the
// barrow entered by the old way; the chain closed by the orrery's astronomy. The current start stays the default
// (OR-2311 chooses). A whole drawn life, about fifteen seconds: CI's suite and the night's (test/lanes.json).
describe('the undercroft, opened in the reference country', () => {
  it('holds its beats, by act, in the strict grounds', async () => {
    const b = await OpeningBeats.walk({ world: 's0', origin: 'order', strict: true });
    console.log(OpeningBeats.table(b));
    expect(b.dark.acts).toBeLessThanOrEqual(3);
    expect(b.dark.labels.every(l => /light|Feel along the wall/i.test(l))).toBe(true);
    expect(b.beats.light?.acts).toBe(1);
    for (const a of ['danger', 'payoff', 'knowledge', 'wonder'] as const) { expect(b.beats[a]?.acts).toBe(1); }
    expect(b.beats.undertaking?.acts).toBe(2);
    expect(b.beats.companion?.acts).toBeLessThanOrEqual(3);
    // Six since the knot (OR-8801): the keeper over the trapdoor, or the rat in the old way's arch, stands before the
    // barrow, as the hole's Hob and dog do. Seven since the gold leads to what an aim asks done (OR-11106): the
    // trapdoor tried, and its keeper told through the boards that they live, so that they come up into the shrine.
    expect(b.beats.release?.acts).toBeLessThanOrEqual(7);
    expect(b.beats.release?.said).toBe('region__s1_shrine');
    // Then down again for the rats' way (shut_in_back), the rat in the arch and the buck rat over the gear: until that
    // aim was written, none of the opening's led on from the shrine, and the orrery was come back to at act forty.
    expect(b.beats.fight?.acts).toBeLessThanOrEqual(10);
    expect(b.beats.chain?.said).toBe('astronomy');
    expect(b.beats.chain!.acts).toBeLessThanOrEqual(17);
  }, 120000);
  it('is begun only when asked: the country keeps its own start', () => {
    expect(StockOpenings.chosen('s0')).toBeUndefined();
    expect(StockOpenings.chosen('s0', 'undercroft')).toBe('undercroft');
    expect(PlayTool.parse(['--world', 's0', '--opening', 'undercroft']).opening).toBe('undercroft');
  });
  // A life on a census seed (tapagado), begun in the undercroft by name (OR-8801): why the company is
  // held said at the trapdoor, the keeper talked round through the boards, and up into the shrine; the gold's contract
  // read at every move.
  it('begins a life in it, asked by name, and is talked out of it by its own words', async () => {
    const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 'tapagado', '--as', 'human/warrior/Aud',
      '--opening', 'undercroft']));
    const broken: string[] = [];
    const played = async (words: string, roll?: 'pass' | 'fail') => {
      j.roll(roll);
      try { await j.play(words); } finally { j.roll(); }
      const g = Glanced.of(j.session), b = GoldRounds.breach(j.campaign, g.glance, g.screen);
      if (b) { broken.push(`${words}: ${b}`); }
    };
    expect(j.campaign.installations.some(i => i.id === 'undercroft')).toBe(true);
    for (const step of ['Feel along the wall for the lamp', 'Put your shoulder to the trapdoor']) { await played(step); }
    expect(j.campaign.world.related('knows').some(r => r.args[0] === 'party' && /__held$/.test(r.args[1]!))).toBe(true);
    await played('Tell .* through the boards', 'pass');
    await played('Up to the');
    expect(j.campaign.world.one('at', 'party')).toMatch(/_shrine$/);
    expect(broken).toEqual([]);
  }, 60000);
});
