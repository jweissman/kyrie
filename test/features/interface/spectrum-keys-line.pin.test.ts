import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxScreen, type ZxParts } from '../../../web/reader/spectrum/zx-screen';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's keys said whole
// (zxfight-1129's finding: the keys' line was cut at the right, "… D why M s", in the scene's box and the fight's
// actions). The line under the rows is each key and what it does, never parted, on as many lines as the box's width
// needs: each one narrower than the narrowest place it is drawn (the fight's actions at a desk), the line wrapping
// between them, none cut. A phone draws no keys' line (it is played by touch).
class Keys {
  static readonly css = ColourCensus.strip(readFileSync('web/reader/spectrum.css', 'utf8'));
  static rule(selector: string): string {
    return [...ColourCensus.rules(Keys.css)].find(r => r.selector === selector)?.body ?? '';
  }
  // A screen with all there is to say of its keys: rows to move among, pages, a way back, a row marked.
  static parts(): ZxParts {
    return { kind: 'scene', id: 's', lines: [], back: () => undefined, lit: 0,
      rows: Array.from({ length: 9 }, (_, i) => ({ id: `r${i}`, label: `Row ${i + 1}`, go: () => undefined,
        ...i ? {} : { tone: 'gold', why: 'This is the next step of the aim you follow.' } })) };
  }
  static chars(cells: number): number { return cells * 2 - 2; }
}

describe('Interface › The Spectrum\'s keys said whole', () => {
  it('says each key and what it does as one, narrower than the fight\'s actions, and wraps between them', () => {
    const { rows } = Keys.parts(), items = ZxScreen.foot(Keys.parts(), { rows, pages: 3 });
    const desk = ZxGrids.of(1280, 800, 1);
    expect(items).toEqual(['Q A move', 'ENTER take', 'O P page', 'ESC back', 'M sound', 'D why']);
    // D asks why the lit row is marked: a page with no row to ask of (the serial's) offers no such key (OR-11199), nor
    // one whose rows have nothing to answer (OR-12950).
    expect(ZxScreen.foot({ ...Keys.parts(), rows: [] }, { rows: [], pages: 1 })).toEqual(['ESC back', 'M sound']);
    expect(ZxScreen.foot(Keys.parts(), { rows: rows.slice(1), pages: 1 })).not.toContain('D why');
    const narrowest = Math.min(Keys.chars(ZxGrids.field(desk).actions.width),
      Keys.chars(ZxGrids.place(desk, true, 10).width));
    expect(Math.max(...items.map(k => k.length))).toBeLessThanOrEqual(narrowest);
    // All of them, two apart, are wider than the scene's box: they need the second line they are given.
    expect(items.join('  ').length).toBeGreaterThan(Keys.chars(ZxGrids.place(desk, true, 10).width));
    expect(Keys.rule('.zx-foot')).toMatch(/display: flex; flex-wrap: wrap;\s*column-gap: 2ch/);
    expect(Keys.rule('.zx-foot')).not.toMatch(/white-space: nowrap|overflow: hidden|(?<!min-)height: 1em/);
    expect(Keys.rule('.zx-foot-item')).toContain('white-space: nowrap');
  });
  // "Current order - each strikes as they judge best, until i…" had stood over a hand's breadth of nothing on a phone:
  // the regions of a fight are fixed by the grid, so that all that is left of one under the rows is the line's.
  it('leaves the line over them, in a fight, all the room there is under the rows', () => {
    expect(Keys.rule('.zx-fight .zx-said')).toContain('flex: 1 1 2.5em');
    expect(Keys.rule('.zx-said')).toContain('min-height: 2.5em');
  });
  // Over a cross, or a row that goes back, it had said the way out a second time (DR-631).
  it('says Escape only where nothing on the page is pressed to go back', () => {
    const go = () => undefined, page = { rows: [], pages: 1 };
    const foot = (over: Partial<ZxParts>) => ZxScreen.foot({ ...Keys.parts(), ...over }, page);
    expect(foot({})).toContain('ESC back');
    expect(foot({ rail: [{ id: 'talk:leave', label: 'Leave it there', glyph: 'away', go }] })).not.toContain('ESC back');
    expect(foot({ rows: [{ id: 'sheet:back', label: 'Back to the scene', go }] })).not.toContain('ESC back');
  });
  // Kept as tall as the page's longest wants, a short line over the keys had left them alone, a place to look (DR-631).
  it('stands right under the rows, what the lit row is under it', () => {
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts: Keys.parts() }));
    const at = ['class="zx-rows"', 'class="zx-foot"', 'class="zx-said"'].map(c => html.indexOf(c));
    expect([Math.min(...at) >= 0, at.toSorted((a, b) => a - b)]).toEqual([true, at]);
  });
  it('draws each as its own span on the screen', () => {
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts: Keys.parts() }));
    expect(html).toContain('<p class="zx-foot"><span class="zx-foot-item">Q A move</span>'
      + '<span class="zx-foot-item">ENTER take</span>');
    expect(html).toContain('<span class="zx-foot-item">M sound</span><span class="zx-foot-item">D why</span></p>');
  });
});
