import { describe, expect, it } from 'bun:test';
import type { ReaderApp } from '../../../web/reader/reader-app';
import { Spectrum } from '../../../web/reader/spectrum/spectrum';
import { ZxMap } from '../../../web/reader/spectrum/zx-map';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum draws its own map (the
// owner, 5 December: "Spectrum doesn't seem to have a map, since it bounced us out to mono's map view"; OR-7813). One
// projection: no client falls back into another's page. Where the painted page raises the map (opened from the book,
// or the company out in the wild country with the map earned), the Spectrum still draws the page, as a page of its
// own: the engine's journeys as rows and the map put away.
const screen = { place: { id: 'wood', name: 'the old woods' }, elapsed: 600, running: true,
  path: [{ id: 'wood', kind: 'wilderness' }],
  region: { land: { tracts: [] } }, surfaces: ['the_map'], party: [], purse: { coin: 0, rations: 0, other: [] },
  destinations: [{ id: 'mill', name: 'the mill', minutes: 90, legs: [{ id: 'mill', name: 'the mill' }] }] };
const app = (state: Record<string, unknown>) => ({ state: { phase: 'play', view: 'here', options: {}, frame: { screen,
  leaf: {} }, ...state }, menu: { choices: [] }, attention: { kind: 'place' }, props: { query: new URLSearchParams() },
back: () => undefined, outdoor: () => undefined } as unknown as ReaderApp);
describe('Interface › The Spectrum draws its own map', () => {
  it('draws the map opened from the book, never the painted page', () => {
    const a = app({ view: 'map' });
    expect(Spectrum.draws(a)).toBe(true);
    expect(Spectrum.template(a)).toBe('map');
  });
  it('draws the wild country raised as the map, its journeys rows and the map put away', () => {
    const a = app({ outdoors: true });
    expect(Spectrum.draws(a)).toBe(true);
    expect(Spectrum.template(a)).toBe('map');
    const rows = ZxMap.parts(a).rows.map(r => r.label);
    expect(rows.some(r => /mill/i.test(r))).toBe(true);
    expect(rows.at(-1)).toBe('Put away the map');
  });
});
