import { describe, expect, it } from 'bun:test';
import { OpeningBeats } from '../../../scripts/opening-beats';
import { StockOpenings } from '../../../src/world/stock-openings';

// The ravine begun where the arcology stands (OR-2310): `--opening ravine` on Iscoed, whose standing Numbered House
// (data/situations/arcology) the ravine is cut into; s0, the reference game's country, places no arcology, and its
// one hex takes no more world (the owner, 26 November). The drove's errand, played by the page's gold as a cold player
// follows it on the runner's own offer (scripts/opening-beats.ts), every glance in the strict Atlas grounds. Its beats
// by act: the dark's first frame three acts by the senses (two lights and the scree felt through) and nothing else;
// at the light, the four colours of the cut drawn, its own aim offered before the life's errand (the foot of the cut
// has no way out to be seen) and gold on taking it up; the salvager beside you; the House's engine gallery climbed
// into by the service ladder; the chain closed by the wheel's mathematics. Iscoed keeps its own start, the adit
// (OR-2311 chooses). A whole drawn life, about ten seconds: CI's suite and the night's (test/lanes.json).
describe('the ravine, opened where the arcology stands', () => {
  it('holds its beats, by act, in the strict grounds', async () => {
    const b = await OpeningBeats.walk({ world: 'iscoed', origin: 'drove', opening: 'ravine', strict: true });
    console.log(OpeningBeats.table(b));
    expect(b.dark.acts).toBeLessThanOrEqual(3);
    expect(b.dark.labels.every(l => /light|scree for the lantern/.test(l))).toBe(true);
    expect(b.dark.lines).toEqual([expect.stringMatching(/^Somewhere below .* drips/)]);
    expect(b.beats.light?.acts).toBe(1);
    for (const a of ['danger', 'payoff', 'knowledge', 'wonder'] as const) { expect(b.beats[a]?.acts).toBe(1); }
    expect(b.beats.undertaking?.acts).toBe(2);
    expect(b.beats.companion?.acts).toBeLessThanOrEqual(3);
    // Six since the knot (OR-8801): Teague at the lip, or the spider on the ladder's foot, stands before the gallery,
    // as the hole's Hob and dog do.
    expect(b.beats.release?.acts).toBeLessThanOrEqual(6);
    expect(b.beats.release?.said).toBe('region__s1_ravine_gallery');
    expect(b.beats.chain?.said).toBe('mathematics');
    expect(b.beats.chain!.acts).toBeLessThanOrEqual(12);
  }, 120000);
  it('is begun only when asked: the country keeps its own start', () => {
    expect(StockOpenings.chosen('iscoed')).toBe('adit');
    expect(StockOpenings.chosen('iscoed', 'ravine')).toBe('ravine');
  });
});
