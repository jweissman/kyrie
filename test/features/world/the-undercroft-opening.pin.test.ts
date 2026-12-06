import { describe, expect, it } from 'bun:test';
import { OpeningBeats } from '../../../scripts/opening-beats';
import { StockOpenings } from '../../../src/world/stock-openings';
import { PlayTool } from '../../../src/cli/play-tool';

// The undercroft begun in the reference country (OR-2320): `--opening undercroft` on s0, the brothers' errand, played
// by the page's gold as a cold player follows it on the runner's own offer (scripts/opening-beats.ts), every glance in
// the strict Atlas grounds. Its beats by act: the dark's first frame three acts by the senses (two lights and the wall
// felt) and nothing else; at the light, the four colours of the place drawn, its own aim offered before the life's
// errand and gold on taking it up; the novice beside you; the barrow entered by the old way; the chain closed by the
// orrery's astronomy. The current start stays the default (OR-2311 chooses). A whole drawn life, about fifteen
// seconds: CI's suite and the night's (test/lanes.json).
describe('the undercroft, opened in the reference country', () => {
  it('holds its beats, by act, in the strict grounds', async () => {
    const b = await OpeningBeats.walk({ world: 's0', origin: 'order', strict: true });
    console.log(OpeningBeats.table(b));
    expect(b.dark.acts).toBeLessThanOrEqual(3);
    expect(b.dark.labels.every(l => /light|Feel along the wall/.test(l))).toBe(true);
    expect(b.beats.light?.acts).toBe(1);
    for (const a of ['danger', 'payoff', 'knowledge', 'wonder'] as const) { expect(b.beats[a]?.acts).toBe(1); }
    expect(b.beats.undertaking?.acts).toBe(2);
    expect(b.beats.companion?.acts).toBeLessThanOrEqual(3);
    expect(b.beats.release?.acts).toBeLessThanOrEqual(5);
    expect(b.beats.release?.said).toMatch(/^region__s1_ud_/);
    expect(b.beats.chain?.said).toBe('astronomy');
    expect(b.beats.chain!.acts).toBeLessThanOrEqual(12);
  }, 120000);
  it('is begun only when asked: the country keeps its own start', () => {
    // s0's own draw is the reference game's constrained opening (OR-7910), never this one unasked.
    expect(StockOpenings.chosen('s0')).toBe('oubliette');
    expect(StockOpenings.chosen('s0', 'undercroft')).toBe('undercroft');
    expect(PlayTool.parse(['--world', 's0', '--opening', 'undercroft']).opening).toBe('undercroft');
  });
});
