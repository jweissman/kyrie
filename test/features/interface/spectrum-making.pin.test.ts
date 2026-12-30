import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReaderApp } from '../../../web/reader/reader-app';
import type { CreationStep } from '../../../src/creation/creation-flow';
import { ZxCreation } from '../../../web/reader/spectrum/zx-creation';
import { ZxScreen } from '../../../web/reader/spectrum/zx-screen';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import { CreationPages } from '../../../src/creation/creation-pages';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › One More… on a step of the Spectrum's
// making (OR-2542, the lookbook's making frame: the sign's step had read "The Waking Bear, The Sower, The Hart, More…
// (1 of 4), More… (1 of 2)"; OR-2844: the frame paged rows the engine had paged). A step is the engine's page of it
// (CreationPages, OR-2411: three cards and More… where there are more), its ways out (Other names… where it deals
// again, Set out now, Back) the console line's marks since 28 December (OR-8548: no page over four rows), and the
// frame draws it as it is, at a desk and on a phone, never paging it again. A step of four
// cards or fewer has no More… at all. So for every page an engine question has paged (the place's, a talk's, a
// trade's): the frame pages only what no question has.
class Making {
  static readonly desk = ZxGrids.of(1280, 800, 1);
  static readonly phone = ZxGrids.of(390, 844, 3);
  static app(): ReaderApp {
    const none = () => undefined;
    const opening = { roll: none, begin: none, choose: none, drawn: none, move: none, title: none, edit: none };
    return { state: { waiting: false, creation: { back: true, portrait: {} } }, opening } as unknown as ReaderApp;
  }
  static step(n: number, extra: Partial<CreationStep> = {}, turned = 0): CreationStep {
    const cards = Array.from({ length: n }, (_, i) => ({ id: `sign-${i}`, name: `Sign ${i + 1}`,
      line: `The ${i + 1}th sign.` }));
    return { id: 'sign', ask: 'Under which stars were you born?', present: 'sky', place: { at: 2, of: 6 }, cards,
      page: CreationPages.of({ cards }, turned), edges: CreationPages.edges(true, true), ...extra } as CreationStep;
  }
  // The rows a screen shows of the step's parts, paged as the frame pages them at the size.
  static shown(step: CreationStep, grid = Making.desk): string[] {
    const parts = ZxCreation.step(Making.app(), step);
    return ZxScreen.paged(parts.rows, { per: ZxScreen.per(parts, grid), page: 0 }).rows.map(r => r.label);
  }
  static marks(step: CreationStep): string[] { return ZxCreation.step(Making.app(), step).rail!.map(m => m.label); }
  static mores(labels: string[]): number { return labels.filter(l => l.startsWith('More…')).length; }
}

describe('Interface › One More… on a step of the Spectrum\'s making', () => {
  it('draws the sign\'s twelve three at a time, one More…, and no row past the four, at a desk and on a phone', () => {
    for (const grid of [Making.desk, Making.phone]) {
      const rows = Making.shown(Making.step(12), grid);
      expect(rows).toEqual(['Sign 1', 'Sign 2', 'Sign 3', 'More… (1 of 4)']);
      expect(Making.mores(rows)).toBe(1);
    }
    expect(Making.shown(Making.step(12, {}, 3), Making.desk)).toEqual(['Sign 10', 'Sign 11', 'Sign 12', 'Back to the first (4 of 4)']);
    expect(Making.marks(Making.step(12))).toEqual(['Set out now', 'Back']);
  });
  it('keeps one More… where the step deals again too, and none where its cards are four or fewer', () => {
    const again = Making.step(6, { roll: 'another hand', again: 'Other names…' }), names = Making.shown(again);
    expect(names).toEqual(['Sign 1', 'Sign 2', 'Sign 3', 'More… (1 of 2)']);
    expect(Making.marks(again)).toEqual(['Other names…', 'Set out now', 'Back']);
    expect(Making.mores(names)).toBe(1);
    expect(Making.shown(Making.step(4))).toEqual(['Sign 1', 'Sign 2', 'Sign 3', 'Sign 4']);
  });
  it('pages no row an engine question has paged, and four at a time what none has', () => {
    const rows = Array.from({ length: 6 }, (_, i) => ({ id: `r${i}`, label: `Row ${i + 1}`, go: () => undefined }));
    for (const kind of ['scene', 'talk', 'trade', 'page'] as const) {
      expect(ZxScreen.per({ kind, id: kind, lines: [], rows, paged: true }, Making.phone)).toBe(6);
    }
    expect(ZxScreen.per({ kind: 'book', id: 'book', lines: [], rows }, Making.desk)).toBe(4);
  });
  // Back, the engine's way out past the first step (the owner, 30 November: "Creation has no Back button"), a mark of
  // its own, last, as the engine gives it; the first step has none, and setting out's page has its own.
  it('draws Back past the first step, from the engine\'s ways out, and none on the first', () => {
    expect(Making.marks(Making.step(4, { edges: CreationPages.edges(false, true) }))).toEqual(['Set out now']);
    const app = Making.app(), creation = { ...app.state.creation, review: [], edges: CreationPages.edges(true, false) };
    const go = ZxCreation.go({ ...app, state: { ...app.state, party: [{ name: 'Aud' }], creation } } as unknown as ReaderApp);
    expect([go.rows.map(r => r.label), go.rail!.map(m => m.label)]).toEqual([['Set out into the country'], ['Back']]);
  });
  it('draws one More… on the screen itself', () => {
    const parts = ZxCreation.step(Making.app(), Making.step(12));
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts }));
    expect([...html.matchAll(/class="zx-words">More…/g)]).toHaveLength(1);
    expect(html).toMatch(/class="zx-mark words"[^>]*data-action="set-out-now"/);
  });
});
