import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { ArenaLens } from '../../web/arenas/arena-lens';
import type { Frame, Storey } from '../../web/arenas/arena-painter';
import { ArenaPlain } from '../../web/arenas/arena-plain';
import { HallPainter } from '../../web/effects/hall-painter';
import { Both } from '../support/arena-both';

// Every floor of a place built up in storeys is drawn by either painter, the lowest first; and with the effects put off
// nothing there moves by itself, so that no more frames are asked for (OR-14321).
describe('the floors of a place of storeys', () => {
  const was = { document: globalThis.document, css: globalThis.getComputedStyle }, drawn: string[] = [];
  const rings: number[][] = [];
  const gl = { isContextLost: () => false, getProgramParameter: () => true, createProgram: () => ({}),
    createShader: () => ({}), getUniformLocation: () => ({}), getExtension: () => null,
    getParameter: () => [0, 0, 1, 1], createTexture: () => ({}),
    createBuffer: () => ({}), createVertexArray: () => ({}), createFramebuffer: () => ({}) };
  beforeAll(() => {
    const canvas: object = { width: 300, height: 200, isConnected: true, getContext: (kind: string) => kind === 'webgl2'
      ? Both.any({ canvas, ...gl }) : Both.any({ canvas, getImageData: () => ({ data: [255, 255, 255, 255] }),
        createRadialGradient: () => Both.any(), ellipse: (x: number, y: number) => { rings.push([x, y]); },
        drawImage: (p: { of?: string }) => { if (p.of) { drawn.push(p.of); } } }) };
    Object.assign(globalThis, { document: { createElement: () => canvas },
      getComputedStyle: () => ({ getPropertyValue: () => '#ffffff' }) });
  });
  afterAll(() => { Object.assign(globalThis, { document: was.document, getComputedStyle: was.css }); });
  const all = ['deep', 'yard', 'high'].map((arena, floor) => ({ arena, floor, up: (floor - 1) * 4 }));
  const masses = [{ id: 'a', from: 0, to: 4, roof: 'flat', stuff: 'stone',
    outline: [[2, 2], [6, 2], [6, 6], [2, 6]] as Point[] }];
  const fires = [{ name: 'f', kind: 'brazier', at: [5, 5], wide: 0.4, high: 0.5, bright: 1, reach: 6 }];
  const arena = (up: number): unknown => ({ kind: all[up / 4 + 1]!.arena, box: [0, 0, 30, 20], pointed: [], fires,
    storeyed: { up, all, masses } });
  const frame = (more: Partial<Frame> = {}): Frame => {
    const view = new ArenaLens(true);
    view.of([0, 0, 30, 20], [300, 200]);
    const tile = (of: string): Frame['tiles'][number] => ({ key: of, picture: { of } as never, at: [0, 0, 10, 10], part: 1 });
    const seen = { x: 0, y: 0, scale: 10, wide: 300, tall: 200 };
    const storey = (at: number): Storey => ({ arena: arena((at - 1) * 4) as never, at, up: all[at]!.up, view: seen,
      tiles: [tile(all[at]!.arena)], solid: [], stone: [], carried: (at - 1) * 4 + 4 });
    return { view, points: 1, size: [300, 200], canvas: [300, 200], seconds: 0, still: false, arena: arena(0),
      tiles: [], over: [], rings: [], holes: [], things: [], who: [],
      storeys: { under: [storey(0)], own: storey(1), over: [storey(2)], view: seen, up: 0, focal: 660,
        well: { at: [150, 100], wide: 60, open: 0, row: 10, up: 0 } },
      ...more } as unknown as Frame;
  };
  test('are all there on a plain canvas, from the lowest up', () => {
    drawn.length = 0;
    new ArenaPlain().paint(frame());
    expect(drawn).toEqual(['deep', 'yard', 'high']);
  });
  // On a stair the ring is at their feet, and not where their square is on the floor under them.
  test('have the ring of whoever is on a stair at their feet', () => {
    const view = new ArenaLens(true), at = [5, 9] as const, draw = (): void => undefined;
    view.of([0, 0, 30, 20], [300, 200]);
    rings.length = 0;
    const one = { id: 'walker', at, row: 9.6, put: view.view([5, 6]), unit: 10, tall: 1.8, wide: 0.5, draw };
    const ring = { at: [5, 6] as const, row: 9.6, wide: 0.5, through: 0.6 };
    new ArenaPlain().paint(frame({ who: [one], things: [one], rings: [ring] }));
    expect(rings).toContainEqual(view.view([5, 6]));
    expect(rings).not.toContainEqual(view.view([5, 9]));
  });
  test('are all there by the card, and rest where the effects are put off', () => {
    const by = new HallPainter(), sent: string[] = [];
    const { card } = by as unknown as { card: { use(...a: unknown[]): void } };
    const use = card.use.bind(card);
    const key = new Map<unknown, string>();
    by.takes('deep', { of: 'deep' } as never);
    card.use = (source: string, values: unknown, pictures: { shown?: unknown } = {}, ...rest: unknown[]): void => {
      for (const [name, t] of (by as unknown as { pictures: Map<string, unknown> }).pictures) { key.set(t, name); }
      const of = key.get(pictures.shown);
      if (of) { sent.push(of); }
      use(source, values, pictures, ...rest);
    };
    // Its programs are made one in every few frames, however many there are of them.
    for (let i = 0; i < 200 && by.paint(frame({ quiet: true, still: true })); i++) { continue; }
    sent.length = 0;
    expect(by.paint(frame({ quiet: true, still: true }))).toBe(false);
    expect(sent).toEqual(['deep', 'yard', 'high']);
    sent.length = 0;
    expect(by.paint(frame())).toBe(true);
    expect(sent).toEqual(['deep', 'yard', 'high']);
  });
});
