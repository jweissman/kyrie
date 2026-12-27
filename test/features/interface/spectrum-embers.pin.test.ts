import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { ZxScreen, type ZxParts } from '../../../web/reader/spectrum/zx-screen';
import { ZxEmbers } from '../../../web/reader/spectrum/zx-embers';
import { ZxPages } from '../../../web/reader/spectrum/zx-pages';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The embers in the Spectrum (the owner, 29 November,
// night: "Can we see the embers in zx somehow? … Ideally it's already expressed as an engine hint ('render this page
// with these options, plus embers if you have them')"; OR-4490): the engine's backdrop hint (PageHints.backdrop) is
// drawn by the Spectrum as it is given, the embers where it is 'embers' (the title, New Game) and none elsewhere
// (Options, the game put away, the crystal ball), on a canvas of the machine's pixels under the words; and the sparks
// keep its rules: whole cells, between the status line and the console line, risen a cell a tick, slowly, a spark's
// BRIGHT its own for its life and its ink cooling once, yellow to red, never back (test/small/no-flash holds the
// flashing).
const app = (phase: string) => ({ state: { phase, options: { size: 'usual', rolls: 'shown', render: 'spectrum' } },
  props: { query: new URLSearchParams() },
  opening: { kept: () => undefined, where: () => ({}), title: () => undefined } }) as unknown as ReaderApp;
const drawn = (parts: ZxParts) => renderToStaticMarkup(createElement(ZxScreen.View, { parts }));
describe('Interface › The Spectrum\'s embers', () => {
  it('draws the backdrop it is hinted: the embers where the engine says embers, none elsewhere', () => {
    const title = ZxPages.title(app('title')), begin = ZxPages.begin(app('begin'));
    expect([title.backdrop, begin.backdrop])
      .toEqual([OpeningPages.title().hints.backdrop, OpeningPages.begin().hints.backdrop]);
    expect([title.backdrop, begin.backdrop]).toEqual(['embers', 'embers']);
    for (const parts of [title, begin]) {
      expect(drawn(parts))
        .toMatch(/<canvas class="zx-embers" data-region="embers" data-sparks="\d+" aria-hidden="true"/);
    }
    for (const phase of ['closed', 'ball']) {
      const parts = ZxPages.begin(app(phase));
      expect(parts.backdrop).toBe('dark');
      expect(drawn(parts)).not.toContain('zx-embers');
    }
    expect(drawn(ZxPages.options(app('options')))).not.toContain('zx-embers');
    // Under the box of words and the console line: drawn before them.
    const html = drawn(title);
    for (const over of ['zx-box', 'zx-console']) { expect(html.indexOf('zx-embers')).toBeLessThan(html.indexOf(over)); }
  });
  it('keeps low on the title, under its name and its ways in, and goes the whole way up elsewhere (OR-12571)', () => {
    for (const grid of [ZxGrids.of(1280, 800, 1), ZxGrids.of(390, 844, 3)]) {
      const highest = (low: boolean) => Math.min(...Array.from({ length: 200 }, (_, t) =>
        ZxEmbers.at(grid, t, low).map(s => s.row)).flat());
      const rows = 9, box = ZxGrids.middle(grid, 'Westernesse', rows);
      expect(highest(true)).toBeGreaterThanOrEqual(box.top + rows);
      expect(highest(false)).toBe(1);
    }
  });
  it('rises a whole cell a tick, slowly, between the status line and the console line, never on the words\' lines', () => {
    for (const grid of [ZxGrids.of(1366, 650, 1), ZxGrids.of(390, 844, 3)]) {
      let last = new Map<number, { row: number; col: number }>();
      let seen = 0;
      for (let t = 0; t < 300; t++) {
        const now = new Map(ZxEmbers.at(grid, t).map(s => [s.id, s]));
        for (const s of now.values()) {
          seen++;
          expect(Number.isInteger(s.col) && Number.isInteger(s.row)).toBe(true);
          expect(s.row).toBeGreaterThanOrEqual(1);
          expect(s.row).toBeLessThanOrEqual(grid.rows - 2);
          expect(s.col).toBeGreaterThanOrEqual(0);
          expect(s.col).toBeLessThan(grid.cols);
          const was = last.get(s.id);
          // A spark goes up one row a tick, or is new at the foot.
          if (was) { expect([was.row - 1, grid.rows - 2]).toContain(s.row); }
        }
        last = new Map([...now].map(([id, s]) => [id, { row: s.row, col: s.col }]));
      }
      expect(seen).toBeGreaterThan(300);
    }
    // Slow: a cell no faster than every three tenths of a second.
    expect(ZxEmbers.ms).toBeGreaterThanOrEqual(300);
  });
});
