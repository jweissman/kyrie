import { describe, expect, it } from 'bun:test';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';
import { ChartHeld } from '../../web/reader/chart-held';
import { ReaderApp, type AppState } from '../../web/reader/reader-app';

// A journey set out on from the scene is walked on the map, hex by hex to where it came to, and the scene is back at
// its end with nothing to press; set out on from the map, the map stays (OR-6183, TR-20's page half; the owner, 15 and
// 19 November). A journey over three hexes of a strip, answered by a stand-in for the engine, no page drawn: what the
// app holds at each change is its own.
type Set = Partial<AppState>;
const frame = (id: string, here: number, legs?: { id: string }[]) => ({
  revision: here, leaf: {}, ...legs ? { travel: { legs } } : {},
  screen: { place: { id, name: id }, exits: [], destinations: [{ id: 'town', minutes: 180, legs: [] }],
    region: { areas: [{ id: 'heath', x: 0, y: 0, here: here === 0 }, { id: 'town', x: 3, y: 0, here: here === 3 }],
      within: {}, edges: [],
      land: { width: 8, height: 1, cover: 'gggggggg', here, known: [0, 1, 2, 3], marks: [], roads: [] } } },
}) as unknown as Frame;
const journeyed = async (outdoors: boolean, set: Set[] = []): Promise<Set[]> => {
  const app = Object.create(ReaderApp.prototype) as ReaderApp & { state: AppState };
  app.state = { view: 'here', open: [], outdoors, frame: frame('heath', 0) } as unknown as AppState;
  Object.assign(app, { charts: new ChartHeld(app) });
  Object.assign(app, {
    engine: { request: () => Promise.resolve(frame('town', 3, [{ id: 'town' }])) },
    kept: () => [],
    failed: (error: unknown) => { throw error; },
    setState: (s: Set) => { set.push(s); app.state = { ...app.state, ...s }; s.walking?.done(); },
  });
  const going = { id: 'travel:town', label: 'Go to the town', command: 'travel:town' } as Choice;
  await (app as unknown as { perform: (c: Choice, said: string) => Promise<void> }).perform(going, going.label);
  return set;
};

describe('a journey set out on', () => {
  it('from the scene is walked on the map a hex at a time, and the scene is back at its end', async () => {
    const set = await journeyed(false), walk = set.findIndex(s => s.walking);
    expect([set[walk]?.outdoors, set[walk]?.walking?.way]).toEqual([true, [0, 1, 2, 3]]);
    // What came of it is told only after the walk: the frame come to is not held before it.
    expect(set.slice(0, walk + 1).some(s => s.frame)).toBe(false);
    const end = set.at(-1)!;
    expect([end.frame?.screen.place.id, end.outdoors, end.view, end.walking]).toEqual(['town', false, 'here', undefined]);
  });
  it('from the map is walked the same way, and the map stays up', async () => {
    const set = await journeyed(true);
    expect(set.find(s => s.walking)?.walking?.way).toEqual([0, 1, 2, 3]);
    expect([set.at(-1)?.outdoors, set.at(-1)?.walking]).toEqual([true, undefined]);
  });
  // Still focused as it was taken away, the row had the browser style the half-made page whole (OR-13486).
  it('has the row it was taken by let go of the focus before the page it came to is set', async () => {
    const was = globalThis.document, framed: boolean[] = [], set: Set[] = [];
    const activeElement = { dataset: { act: 'travel:town' }, blur: () => { framed.push(set.some(s => s.frame)); } };
    Object.assign(globalThis, { document: { activeElement } });
    try { await journeyed(true, set); } finally { Object.assign(globalThis, { document: was }); }
    expect(framed).toEqual([false]);
    expect(set.at(-1)?.frame?.screen.place.id).toBe('town');
  });
});
