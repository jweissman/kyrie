import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PartyAside, type Asided } from '../../src/creation/party-aside';
import type { HexDrawn, HexPlace, RegionChart } from '../../src/presentation/screen-types';
import { BoardField } from '../../web/reader/board-field';
import { BoardModel } from '../../web/reader/board/board-model';
import { BoardNearView } from '../../web/reader/board/board-near';
import { HexGrid } from '../../web/reader/board/hex-grid';
import { AsideView } from '../../web/reader/aside-view';
import { HexGlance } from '../../web/reader/hex-glance';
import { HexHeld } from '../../web/reader/hex-held';
import { ZxHex } from '../../web/reader/spectrum/zx-hex';
import type { ReaderApp } from '../../web/reader/reader-app';

// The hex at a glance in the party's aside (OR-11253, OR-9204; DR-313: "the hex view map (one hex zoomed in) should
// 'just' be the zoomed-in view of the current world map"; DR-409): the world map's own land, the one hex of it framed,
// with the places HexView has in it for its marks. Hythe, in the middle of seven hexes by seven, its hex's open country
// about it, a barrow to the east where the aim goes, and a mill the company has not been to.
const W = 7, cell = 24;
const region = { areas: [{ id: 'hythe', name: 'Hythe', kind: 'settlement', x: 3, y: 3, visited: true, known: true }], within: {},
  land: { width: W, height: W, cover: '.'.repeat(W * W), rivers: [[21, 22, 23, 24]], roads: { r: [24, 25, 26] },
    parts: {}, towns: {}, known: [0, 23, cell, 25], here: cell, marks: [] } } as unknown as RegionChart;
const fen = 'the fen about Hythe';
const hex: HexDrawn = { id: 'region:24', name: fen, cell, places: [
  { id: 'hythe', name: 'Hythe', kind: 'town', x: 0.5, y: 0.5, here: true, been: true },
  { id: 'fen', name: fen, kind: 'open', x: 0.3, y: 0.5 },
  { id: 'barrow', name: 'the long mound', kind: 'deep', x: 0.8, y: 0.5, been: true, aim: true, sign: 'barrow' },
  { id: 'mill', name: 'the mill', kind: 'site', x: 0.5, y: 0.8 }],
ways: [{ id: 'out', from: 'hythe', to: 'fen', kind: 'path', minutes: 10 },
  { id: 'on', from: 'fen', to: 'barrow', kind: 'path', minutes: 40 }] };
const near = (h: HexDrawn = hex) => BoardField.near(region, h, 'you.webp');
const screen = { party: [], people: [], purse: { rations: 1, coin: 1 }, expedition: {}, running: true, elapsed: 0,
  surfaces: [], region, hex, deadlines: [], aims: [], notes: [] };
const aside = (more: object = {}) => PartyAside.of({ screen: { ...screen, ...more }, leaf: {} } as unknown as Asided);
const app = { state: { frame: { screen }, options: {} }, menu: { choices: [] },
  props: { query: new URLSearchParams() } } as unknown as ReaderApp;
const drawn = (told: boolean, more?: object) => renderToStaticMarkup(createElement(HexGlance.View,
  { app, hex: aside(more).hex!, region, told, words: s => s }));
describe('the hex at a glance', () => {
  it('is the world map\'s land framed on the one hex, each of its places at its own point of it', () => {
    const land = near(), whole = BoardField.land(region);
    expect([land.cover, land.rivers, land.roads, land.width]).toEqual([whole.cover, whole.rivers, whole.roads, W]);
    expect(land.near).toMatchObject({ cell, here: 'hythe', ways: [[[0, 0], [-0.2, 0]],
      [[-0.2, 0], [expect.closeTo(0.3, 5), 0]]] });
    // Its open country goes by the hex's own name, said under it: a point the ways go to, and no sign.
    expect(land.marks.map(m => [m.name, m.kind, m.state])).toEqual([['Hythe', 'town', 'visited'],
      ['the long mound', 'barrow', 'visited'], ['the mill', 'ruin', 'seen']]);
    // The land about it in sight and no more: itself, six, and twelve past them; what is known far off not among it.
    expect(new HexGrid(W, W, cell).drawn).toHaveLength(19);
    expect(land.known).toEqual([cell, 23, 25]);
  });
  it('is drawn on in place as the company moves about in it and finds more, and made anew for another hex', () => {
    const at = (h: HexDrawn) => BoardModel.of(near(h)), was = at(hex);
    const there: HexDrawn = { ...hex, places: hex.places.map(({ here: _, ...p }) =>
      p.id === 'mill' ? { ...p, here: true, been: true } : p) };
    expect(BoardModel.change(was, at(there))).toMatchObject({ rebuild: false, laid: false, marks: ['hythe', 'mill'] });
    const less = { ...hex, places: hex.places.filter(p => p.id !== 'mill') };
    expect(BoardModel.change(at(less), was)).toMatchObject({ rebuild: false, laid: true });
    expect(BoardModel.change(was, at({ ...hex, cell: 25 }))).toMatchObject({ rebuild: true });
  });
  it('has the whole hex in view in the aside\'s own shape, and is not moved about in', () => {
    const at = new HexGrid(W, W, cell).centres[cell]!;
    for (const [w, h] of [[340, 268], [390, 268], [268, 268]]) {
      const view = new BoardNearView({ clientWidth: w, clientHeight: h } as HTMLElement, at), was = view.distance;
      for (const i of [0, 1, 2, 3, 4, 5]) {
        const [x, z] = HexGrid.corner(i, HexGrid.R);
        const p = view.camera.position.clone().set(at.x + x, 0.1, at.y + z).project(view.camera);
        expect(Math.max(Math.abs(p.x), Math.abs(p.y))).toBeLessThan(1);
      }
      view.zoom(); view.back();
      expect([view.distance, view.step()]).toEqual([was, false]);
    }
  });
  it('opens the map of the land from its name once it is had, and before then and in the dark is only looked at', () => {
    expect(aside().hex!.opens).toBeUndefined();
    expect(aside({ surfaces: ['the_map'] }).hex!.opens).toMatchObject({ label: 'The map of the land', command: 'view:map' });
    expect(aside({ surfaces: ['the_map'], dark: true }).hex).toMatchObject({ name: 'The fen about Hythe' });
    expect(aside({ surfaces: ['the_map'], dark: true }).hex!.opens).toBeUndefined();
  });
  const words = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  it('is told in the engine\'s words where it is not drawn, its name first', () => {
    const line = 'Known hereabouts: Hythe (you are here); the long mound (your aim); the mill';
    expect(aside().hex!.said).toBe(line);
    const at = { app, hex: aside().hex!, told: false, words: (s: string) => s };
    const plain = renderToStaticMarkup(createElement(HexGlance.View, at));
    expect(words(plain)).toBe(`The fen about Hythe ${line}`);
  });
  // The Spectrum had told it in words alone, nineteen lines of them for a morning's country, and the company's own
  // faces went out of the aside's window (blind run v3-13).
  it('is drawn in the Spectrum\'s pixels, a sign for each place and the two that matter named under it', () => {
    const zx = drawn(true), signs = [...zx.matchAll(/<g class="sign (\w+)" data-place="(\w+)"([^>]*)>/g)];
    expect(words(zx)).toBe('The fen about Hythe Here: Hythe Your aim: the long mound');
    expect(signs.map(([, kind, id]) => `${id} ${kind}`).sort()).toEqual(['barrow deep', 'fen open', 'hythe town', 'mill site']);
    expect(zx.match(/data-here="true"/g)).toHaveLength(1);
    expect(zx.match(/class="pennant"/g)).toHaveLength(1);
    expect(zx).toContain(`aria-label="${aside().hex!.said}"`);
    expect(zx).not.toContain('<button');
    expect(drawn(true, { surfaces: ['the_map'] })).toMatch(/<button[^>]*view:map|<button[^>]*aside-map/);
  });
  // At the fallen stones the hall's own sign had stood over the staff of the pennant beyond it, and the aim showed as a
  // blot (the sheets of cold13-1227; OR-12890).
  it('flies the pennant over every sign, on the side of the aim that has room for it', () => {
    const at = (id: string, x: number, y: number, more = {}): HexPlace => ({ id, name: id, kind: 'open', x, y, ...more });
    const aim = at('aim', 0.6, 0.5, { aim: true }), here = at('here', 0.3, 0.5, { here: true });
    const flown = (...more: HexPlace[]) => ZxHex.flown(ZxHex.placed([here, aim, ...more]));
    const [x, y] = ZxHex.placed([here, aim])[1]!.at, right = at('mill', 0.72, 0.4), left = at('hut', 0.5, 0.4);
    expect([flown(), flown(left), flown(right), flown(left, right)]).toEqual([[x + 3, y - 12], [x + 3, y - 12],
      [x - 9, y - 12], [x + 3, y - 12]]);
    expect(ZxHex.flown(ZxHex.placed([{ ...aim, here: true }]))).toBeUndefined();
    expect(drawn(true)).toMatch(/class="pennant"[^>]*><\/path><\/g><\/svg>/);
  });
  it('lays no sign over another, each as near its own point as there is room', () => {
    const at = (id: string, x: number, y: number): HexPlace => ({ id, name: id, kind: 'open', x, y });
    const near = [at('stage', 0.17, 0.49), at('hut', 0.16, 0.49), at('shed', 0.173, 0.5),
      { ...at('town', 0.5, 0.5), here: true as const }];
    const laid = ZxHex.placed(near), { w, h } = ZxHex.size;
    expect(laid[0]).toMatchObject({ place: { id: 'town' }, at: [w / 2, h / 2] });
    const apart = ([a, b]: readonly [number, number], [c, d]: readonly [number, number]) =>
      Math.max(Math.abs(a - c), Math.abs(b - d));
    const far = laid.flatMap((a, i) => laid.slice(i + 1).map(b => apart(a.at, b.at)));
    expect(Math.min(...far)).toBeGreaterThanOrEqual(9);
    expect(laid.every(p => p.at.every((v, k) => v > 4 && v < [w, h][k]! - 4))).toBe(true);
  });
  it('keeps its room in the aside until the engine sends it, and goes with the frame of the place it was laid at', () => {
    const frame = { screen: { ...screen, hex: undefined, place: { id: 'hythe' } }, leaf: {} };
    const page = { ...app, state: { phase: 'play', aside: 'play', frame, options: {}, open: [] },
      opening: { kept: () => undefined, where: () => ({}) } } as unknown as ReaderApp;
    const shown = (sent?: Parameters<typeof HexHeld.take>[0]) => {
      HexHeld.take(sent);
      const html = renderToStaticMarkup(createElement(AsideView.View, { app: page }));
      return /class="(aside-hex[^"]*)"/.exec(html)?.[1];
    };
    expect(shown()).toBe('aside-hex awaited');
    expect(shown({ kind: 'hex', at: 'barrow', hex })).toBe('aside-hex awaited');
    expect(shown({ kind: 'hex', at: 'hythe', hex })).toBe('aside-hex');
    expect(shown({ kind: 'hex', at: 'hythe' })).toBeUndefined();
    // With the map had, a line opens it under the hex's name, and its room is kept from the first (OR-12274).
    page.state.frame = { ...frame, screen: { ...frame.screen, running: true, surfaces: ['the_map'] } } as never;
    expect(shown()).toBe('aside-hex awaited mapped');
    HexHeld.take();
  });
  it('has its plates as wide as its signs are held by', () => {
    const css = readFileSync(join(import.meta.dir, '../../web/reader/aside.css'), 'utf8');
    expect(css).toMatch(/\.aside-hex \.board-labels \.board-sign i \{ width: 20px; height: 20px; margin: 0; \}/);
  });
  // A name is laid by its transform from the frame's corner. The aim's town, given a place in the flow for the mark
  // beside it, stood at the frame's edge, its first letter cut, far from the company (OR-11401).
  it('has every name of the board laid by its place alone, whatever marks it', () => {
    const css = ['book.css', 'aside.css', 'spectrum.css'].map(f =>
      readFileSync(join(import.meta.dir, '../../web/reader', f), 'utf8').replace(/\/\*[^]*?\*\//g, '')).join('\n');
    const own = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, at, rule]) => /position:/.test(rule!)
      && at!.split(',').some(a => /\.board-(town|sign|you)[\w.:()-]*$/.test(a.trim()) && !a.includes('::')));
    expect(own.map(([, at, rule]) => [at!.trim(), /position: (\w+)/.exec(rule!)![1]])
      .filter(([, how]) => how !== 'absolute')).toEqual([]);
  });
});
