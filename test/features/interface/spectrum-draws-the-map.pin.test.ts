import { describe, expect, it } from 'bun:test';
import type { ReaderApp } from '../../../web/reader/reader-app';
import { Spectrum } from '../../../web/reader/spectrum/spectrum';
import { ZxMap } from '../../../web/reader/spectrum/zx-map';
import { MapMenu } from '../../../web/reader/map-menu';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum draws its own map (the
// owner, 5 December: "Spectrum doesn't seem to have a map, since it bounced us out to mono's map view"; OR-7813). One
// projection: no client falls back into another's page. Where the painted page raises the map (opened from the book,
// or the company out in the wild country with the map earned), the Spectrum still draws the page, as a page of its
// own: the engine's journeys as rows and the map put away.
const far = (id: string, name: string, minutes: number) => ({ id, name, minutes, crosses: true as const,
  legs: [{ way: 'the road', to: name, minutes }] });
const screen = { place: { id: 'wood', name: 'the old woods' }, elapsed: 600, running: true,
  path: [{ id: 'wood', kind: 'wilderness' }], chart: { places: [] }, exits: [], items: [], unplaced: [], features: [],
  map: [], camp: [], encounters: [], people: [], things: [], creatures: [], aims: [], quests: [], objectives: [],
  knowledge: [], expedition: { mealAt: 606, rations: 1, weary: true },
  region: { land: { tracts: [], marks: [], known: [] }, areas: [], within: {}, edges: [] }, surfaces: ['the_map'],
  party: [], purse: { coin: 0, rations: 0, other: [] },
  destinations: [far('mill', 'the mill', 90), far('ford', 'the ford', 120), far('fair', 'the fair', 200),
    far('tower', 'the lone tower', 300), far('coast', 'the coast', 1600)] };
const app = (state: Record<string, unknown>) => ({ state: { phase: 'play', view: 'here', options: {}, frame: { screen,
  leaf: { glance: { acts: [], likenesses: [] } } }, ...state }, menu: { choices: [] }, attention: { kind: 'place' }, props: { query: new URLSearchParams() },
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
  // The scene's three nearest had stood here, and under them "Other places you know, on the map", which opened the
  // map it stood on: a place past the three was on no row of this dress (OR-11912).
  it('reaches every place the painted map sets out for, four rows at most a page', () => {
    const a = app({ view: 'map' }), pages = [0, 1, 2].map(mapPage => ZxMap.parts(app({ view: 'map', mapPage })));
    for (const p of pages) { expect(p.rows.length).toBeLessThanOrEqual(4); }
    const seen = pages.flatMap(p => p.rows.map(r => r.id)).filter(id => id.startsWith('travel:'));
    expect(seen).toEqual(MapMenu.all(a, a.state.frame!.screen, { taken: [] }).map(r => r.c.id));
    expect(seen).toHaveLength(5);
    expect(pages.flatMap(p => p.rows.map(r => r.id))).not.toContain('view:map');
  });
  it('says of each way what the painted card says: when it comes there, what it eats, and what would go wrong', () => {
    const say = (id: string, mapPage: number) => ZxMap.parts(app({ view: 'map', mapPage })).rows
      .find(r => r.id === id)!.say;
    expect(say('travel:mill', 0)).toBe('About 1½ hours. You would come there about 1:30 p.m. You would eat a ration '
      + 'on the way, of the 1 you carry. You are weary, and would go on without sleep.');
    expect(say('travel:coast', 2)).toContain('and carry 1: you would go hungry.');
  });
  it('leads with the place the map was opened at, though it is no journey of the list\'s', () => {
    const p = ZxMap.parts(app({ outdoors: true, charted: { at: 'wood', id: 'coast' } }));
    expect(p.rows[0]!.id).toBe('travel:coast');
    expect(p.rows.filter(r => r.id === 'travel:coast')).toHaveLength(1);
  });
  // Opened under ground it had been the character's page with nothing on it.
  it('tells the plan of a level under ground, where the painted page draws it', () => {
    const at = (id: string, name: string, here = false) => ({ id, name, here, visited: here, x: 0, y: 0, area: '' });
    const chart = { level: 'the adit', places: [at('hall', 'the hall', true), at('cell', 'the cell')], edges: [
      { id: 'd', name: 'a door', from: 'hall', to: 'cell', status: '', oneWay: false, explored: false }] };
    const a = app({ view: 'map' }), frame = a.state.frame!, below = { ...a, state: { ...a.state, frame: { ...frame,
      screen: { ...frame.screen, place: { id: 'hall', name: 'the hall', underground: true }, chart, destinations: [],
        region: undefined } } } } as unknown as ReaderApp;
    expect(Spectrum.template(below)).toBe('map');
    expect(ZxMap.parts(below).lines.map(l => l.text)).toEqual(['The adit. You are at the hall.', 'You know the cell.',
      'Not yet gone: the hall to the cell.']);
  });
  it('says where a journey was stopped, and leaves only the map to be put away where something holds them', () => {
    const travel = { to: 'the mill', arrived: false, stopped: 'a band bars the road', legs: [] };
    const at = (danger: boolean) => { const a = app({ view: 'map' });
      return ZxMap.parts({ ...a, state: { ...a.state, frame: { ...a.state.frame!, travel } },
        menu: { choices: [], scene: { subjects: [{ danger }] } } } as unknown as ReaderApp); };
    expect(at(false).lines.map(l => l.text)).toContain('On the way to the mill: a band bars the road.');
    expect(at(true).rows.map(r => r.label)).toEqual(['Something is here: put away the map']);
  });
});
