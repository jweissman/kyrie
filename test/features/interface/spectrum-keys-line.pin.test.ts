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
  // A screen with all there is to say of its keys: rows to move among, pages, a way back, a diamond.
  static parts(): ZxParts {
    return { kind: 'scene', id: 's', lines: [], back: () => undefined, diamond: { words: [] },
      rows: Array.from({ length: 9 }, (_, i) => ({ id: `r${i}`, label: `Row ${i + 1}`, go: () => undefined })) };
  }
  static chars(cells: number): number { return cells * 2 - 2; }
}

describe('Interface › The Spectrum\'s keys said whole', () => {
  it('says each key and what it does as one, narrower than the fight\'s actions, and wraps between them', () => {
    const items = ZxScreen.foot(Keys.parts(), 3), desk = ZxGrids.of(1280, 800, 1);
    expect(items).toEqual(['Q A move', 'ENTER take', 'O P page', 'ESC back', 'D why', 'M sound']);
    // D asks what the diamond holds: a page without one (the serial's) offers no such key (OR-11199).
    expect(ZxScreen.foot({ ...Keys.parts(), diamond: undefined, rows: [] }, 1)).toEqual(['ESC back', 'M sound']);
    const narrowest = Math.min(Keys.chars(ZxGrids.field(desk).actions.width),
      Keys.chars(ZxGrids.place(desk, true, 10).width));
    expect(Math.max(...items.map(k => k.length))).toBeLessThanOrEqual(narrowest);
    // All of them, two apart, are wider than the scene's box: they need the second line they are given.
    expect(items.join('  ').length).toBeGreaterThan(Keys.chars(ZxGrids.place(desk, true, 10).width));
    expect(Keys.rule('.zx-foot')).toMatch(/display: flex; flex-wrap: wrap;\s*column-gap: 2ch/);
    expect(Keys.rule('.zx-foot')).not.toMatch(/white-space: nowrap|overflow: hidden|(?<!min-)height: 1em/);
    expect(Keys.rule('.zx-foot-item')).toContain('white-space: nowrap');
  });
  it('draws each as its own span on the screen', () => {
    const html = renderToStaticMarkup(createElement(ZxScreen.View, { parts: Keys.parts() }));
    expect(html).toContain('<p class="zx-foot"><span class="zx-foot-item">Q A move</span>'
      + '<span class="zx-foot-item">ENTER take</span>');
    expect(html).toContain('<span class="zx-foot-item">M sound</span></p>');
  });
});
