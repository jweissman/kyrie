import { describe, expect, it } from 'bun:test';
import { OpeningBeats } from '../../../scripts/opening-beats';
import { StockOpenings } from '../../../src/world/stock-openings';

// The ravine begun in the reference country (OR-2310; its knot since OR-8801, begun by name): `--opening ravine` on
// sutukeba, a census seed, its rooms the town's (it stood once only where the arcology stands, Iscoed's Numbered
// House). The brothers' errand, played by the page's gold as a cold player follows it on the runner's own offer
// (scripts/opening-beats.ts), every glance in the strict Atlas grounds. Its beats by act: the dark's first frame three
// acts by the senses (two lights and the scree felt through) and nothing else; at the light, the four colours of the
// cut drawn, its own aim offered before the life's errand and gold on taking it up; the salvager beside you; the
// House's engine gallery climbed into by the service ladder; the chain closed by the wheel's mathematics. Iscoed keeps
// its own start, the adit. A whole drawn life, about ten seconds: CI's suite and the night's (test/lanes.json).
describe('the ravine, opened in the reference country', () => {
  it('holds its beats, by act, in the strict grounds', async () => {
    const b = await OpeningBeats.walk({ world: 'sutukeba', origin: 'order', opening: 'ravine', strict: true });
    console.log(OpeningBeats.table(b));
    expect(b.dark.acts).toBeLessThanOrEqual(3);
    expect(b.dark.labels.every(l => /light|scree for the lantern/i.test(l))).toBe(true);
    expect(b.dark.lines).toEqual([expect.stringMatching(/^Somewhere below .* drips/)]);
    expect(b.beats.light?.acts).toBe(1);
    for (const a of ['danger', 'payoff', 'knowledge', 'wonder'] as const) { expect(b.beats[a]?.acts).toBe(1); }
    expect(b.beats.undertaking?.acts).toBe(2);
    expect(b.beats.companion?.acts).toBeLessThanOrEqual(3);
    // Six since the knot (OR-8801): Teague at the lip, or the spider on the ladder's foot, stands before the gallery,
    // as the hole's Hob and dog do. Eight since the gold leads to what an aim asks done (OR-11106): the climb tried and
    // Teague talked to, before the search.
    expect(b.beats.release?.acts).toBeLessThanOrEqual(8);
    expect(b.beats.release?.said).toBe('region__s1_ravine_gallery');
    expect(b.beats.chain?.said).toBe('mathematics');
    expect(b.beats.chain!.acts).toBeLessThanOrEqual(14);
  }, 120000);
  it('is begun only when asked: the country keeps its own start', () => {
    expect(StockOpenings.chosen('iscoed')).toBe('adit');
    expect(StockOpenings.chosen('iscoed', 'ravine')).toBe('ravine');
  });
});
