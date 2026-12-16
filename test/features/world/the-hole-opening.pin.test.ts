import { describe, expect, it } from 'bun:test';
import { OpeningBeats } from '../../../scripts/opening-beats';
import { StockOpenings } from '../../../src/world/stock-openings';
import { PlayTool } from '../../../src/cli/play-tool';
import { Glanced } from '../../support/glanced';
import { GoldRounds } from '../../support/gold-rounds';

// The hole begun in the reference country (OR-2310): `--opening hole` on s0, the brothers' errand, played by the
// page's gold as a cold player follows it on the runner's own offer (scripts/opening-beats.ts), every glance in the
// strict Atlas grounds. Its beats by act: the dark's first frame three acts by the senses (two lights and the gap in
// the hurdle) and nothing else; at the light, the four colours of the hole drawn, its own aim offered before the
// life's errand and gold on taking it up; the drummer beside you; the burned farm come up into by the creep, never the
// town first; the chain closed by the old standard's wayfinding. The current start stays the default (OR-2311
// chooses). Whole drawn lives, about ten seconds each: CI's suite and the night's (test/lanes.json).
describe('the hole, opened in the reference country', () => {
  it('holds its beats, by act, in the strict grounds', async () => {
    const b = await OpeningBeats.walk({ world: 's0', origin: 'order', opening: 'hole', strict: true });
    console.log(OpeningBeats.table(b));
    expect(b.dark.acts).toBeLessThanOrEqual(3);
    expect(b.dark.labels.every(l => /light|gap in the hurdle/.test(l))).toBe(true);
    expect(b.dark.lines).toEqual([expect.stringMatching(/^Overhead the army goes over the hurdle/)]);
    expect(b.beats.light?.acts).toBe(1);
    for (const a of ['danger', 'payoff', 'knowledge', 'wonder'] as const) { expect(b.beats[a]?.acts).toBe(1); }
    expect(b.beats.undertaking?.acts).toBe(2);
    expect(b.beats.companion?.acts).toBeLessThanOrEqual(3);
    // Six since the knot (OR-7913): Hob on the horse, or the dog in the creep's mouth, stands before the farm.
    expect(b.beats.release?.acts).toBeLessThanOrEqual(6);
    expect(b.beats.release?.said).toBe('region__s1_hole_farm');
    expect(b.beats.chain?.said).toBe('wayfinding');
    expect(b.beats.chain!.acts).toBeLessThanOrEqual(12);
  }, 120000);
  it('is drawn beside the oubliette for a new life, s0 keeping the oubliette', () => {
    // Its knot brought to the oubliette's standard (OR-7913), it is drawn among the openings a new life in the
    // reference game begins in, every one of the library's since OR-8801; s0's own draw stays the oubliette, and
    // asked by name, it is begun anywhere.
    expect([...StockOpenings.drawable].sort()).toEqual(['adit', 'hole', 'oubliette', 'oubliette', 'ravine',
      'undercroft']);
    expect(StockOpenings.chosen('s0')).toBe('oubliette');
    expect(StockOpenings.chosen('subotegi')).toBe('hole');
    expect(StockOpenings.chosen('s0', 'hole')).toBe('hole');
    expect(PlayTool.parse(['--world', 's0', '--opening', 'hole']).opening).toBe('hole');
  });
  // A life on the census's first seed (subotegi), begun in what is drawn there for a new life: why the company is
  // held said at the hurdle, Hob talked off the horse, and up into the burned farm; the gold's contract read at every
  // move.
  it('begins a life in it where it is drawn, and is talked out of by its own words', async () => {
    const drawn = StockOpenings.chosen('subotegi')!;
    const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 'subotegi', '--as', 'human/warrior/Aud',
      '--opening', drawn]));
    const broken: string[] = [];
    const played = async (words: string, roll?: 'pass' | 'fail') => {
      j.roll(roll);
      try { await j.play(words); } finally { j.roll(); }
      const g = Glanced.of(j.session), b = GoldRounds.breach(j.campaign, g.glance, g.screen);
      if (b) { broken.push(`${words}: ${b}`); }
    };
    expect(j.campaign.installations.some(i => i.id === 'hole')).toBe(true);
    await played('Put your eye to the gap in the hurdle');
    await played('Put your shoulder to the hurdle');
    expect(j.campaign.world.related('knows').some(r => r.args[0] === 'party' && /__held$/.test(r.args[1]!))).toBe(true);
    await played('Tell Hob no provost comes back', 'pass');
    await played('Up to the');
    expect(j.campaign.world.one('at', 'party')).toMatch(/_hole_farm$/);
    expect(broken).toEqual([]);
  }, 60000);
  // Drawn beside it since OR-8801, the ravine, on a census seed that draws it (sutukeba), where no arcology stands
  // (its drawn life kept here among the reference game's, its own pin's file starting no whole world): its rooms the
  // town's, why the company is held said as the cut is tried, Teague talked down from the rope, and up to the lip;
  // the gold's contract read at every move.
  it('begins a life in the ravine where it is drawn, and is talked out of it by its own words', async () => {
    expect(StockOpenings.chosen('sutukeba')).toBe('ravine');
    const { journey: j } = await PlayTool.start(PlayTool.parse(['--world', 'sutukeba', '--as', 'human/warrior/Aud',
      '--opening', StockOpenings.chosen('sutukeba')!]));
    const broken: string[] = [];
    const played = async (words: string, roll?: 'pass' | 'fail') => {
      j.roll(roll);
      try { await j.play(words); } finally { j.roll(); }
      const g = Glanced.of(j.session), b = GoldRounds.breach(j.campaign, g.glance, g.screen);
      if (b) { broken.push(`${words}: ${b}`); }
    };
    expect(j.campaign.installations.some(i => i.id === 'ravine')).toBe(true);
    for (const step of ['Feel through the scree for the lantern', 'Try the climb up the cut wall']) { await played(step); }
    expect(j.campaign.world.related('knows').some(r => r.args[0] === 'party' && /__held$/.test(r.args[1]!))).toBe(true);
    await played('Tell Teague the copper', 'pass');
    await played('Up to the');
    expect(j.campaign.world.one('at', 'party')).toMatch(/_ravine_top$/);
    expect(broken).toEqual([]);
  }, 60000);
});
