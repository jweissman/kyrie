import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxField } from '../../../web/reader/spectrum/zx-field';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import { ZxSprite } from '../../../web/reader/spectrum/zx-sprite';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's foe card, tall enough
// for its creature (the owner, 29 November: "The monsters in zx spectrum combat need a little work; sometimes they're
// cropped — their card should be maybe 50% taller I think"; OR-3301). The sprite is four character cells by four and a
// half where it was four by three; the canvas it is drawn on keeps the same shape as its box (so the creature's
// plate is cut to it, never stretched), and at a desk's 1280 and 1024, a tablet's 820 and a phone's 390 the foes'
// region holds two whole cards. The font is half a cell (spectrum.css: a painting cell is two characters square).
const css = readFileSync(new URL('../../../web/reader/spectrum.css', import.meta.url), 'utf8');
const rule = (selector: string): string => new RegExp(`\\n${selector.replace(/\./g, '\\.')} \\{([^}]*)\\}`).exec(css)?.[1] ?? '';
const em = (decl: string, prop: string): number => Number(new RegExp(`(?:^|;)\\s*${prop}: ([\\d.]+)em`).exec(decl)?.[1]);
describe('Interface › The Spectrum\'s foe card', () => {
  it('is half again as tall as it was, its sprite\'s canvas the shape of its box', () => {
    const sprite = rule('.zx-foe-sprite'), card = rule('.zx-foe.sprited');
    expect(em(sprite, 'height')).toBe(4.5);
    expect(em(card, 'min-height')).toBe(4.5);
    // Four characters wide (a character is half an em tall's width: the face is square, eight pixels by eight).
    expect(ZxSprite.width / ZxSprite.height).toBeCloseTo(4 / 4.5, 5);
    const html = renderToStaticMarkup(createElement(ZxField.View, { grid: ZxGrids.of(1280, 800, 1), field: {
      foes: [{ id: 'rat', name: 'the rat', value: '2/4', bar: 0.5, marks: [], sprite: 'paintings/animals/rat.webp' }],
      log: [] }, children: null }));
    expect(html).toMatch(/<canvas class="zx-sprite" width="32" height="36"/);
  });
  it.each([[1280, 800, 1], [1024, 768, 1], [820, 1180, 2], [390, 844, 3]] as const)(
    'at %i by %i the foes\' region holds two whole cards', (width, height, dpr) => {
      const grid = ZxGrids.of(width, height, dpr), region = ZxGrids.field(grid).foes;
      const font = grid.cell / 2, card = 4.5 * font, gap = 0.5 * font;
      // The region's height less its padding (half a cell above and below).
      const room = region.height * grid.cell - grid.cell;
      expect([width, room >= 2 * card + gap]).toEqual([width, true]);
    });
  // Three foes and whom each goes for, whole: at their full size where there is the height for it, else drawn small, on
  // three lines each, a name and its numbers on one (OR-12272: at 1024 by 768 the third's name was never seen); and
  // four on a phone, one of them on a line more (OR-12271: the last line had stood three pixels under the foot).
  it('draws them small where the region is narrow and short, and has the room for them so', () => {
    const at = (w: number, h: number, dpr = 1) => ZxGrids.field(ZxGrids.of(w, h, dpr)).foes;
    const sizes = [[1280, 800], [1366, 650], [1024, 768], [820, 1180], [390, 844]] as const;
    expect(sizes.map(([w, h]) => [w, ZxField.many(3, at(w, h))])).toEqual(
      [[1280, false], [1366, false], [1024, true], [820, false], [390, false]]);
    expect(em(rule('.zx-foes.many .zx-foe.sprited'), 'min-height')).toBe(3 * 1.25);
    // In ems of the face, a cell two of them: the region's height less half a cell over and under, or on a phone less
    // a quarter; a name of fourteen characters beside its sprite, its cell for who acts, and numbers of three.
    expect(at(1024, 768).height * 2 - 2).toBeGreaterThanOrEqual(3 * 3.75);
    expect(at(1024, 768).width * 2 - 2 - 4 - 'Grave-robber 3'.length).toBeGreaterThanOrEqual(' 5/5'.length);
    for (const dpr of [1, 3]) { expect(at(390, 844, dpr).height * 2 - 1).toBeGreaterThanOrEqual(4 * 3.75 + 1.25); }
  });
});
