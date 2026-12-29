import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxField } from '../../../web/reader/spectrum/zx-field';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import { ZxSprite } from '../../../web/reader/spectrum/zx-sprite';
import { ZxStand } from '../../../web/reader/spectrum/zx-stand';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's foes are the picture of
// its fight (the owner, 27 December: combat "lost a lot of what made it interesting as a screen"; DR-482, OR-12541;
// and 29 November: "The monsters in zx spectrum combat need a little work; sometimes they're cropped"; OR-3301).
// However many they are and whatever the window, every card is whole in the region the grid gives it, a name's width
// beside or under its figure, and the figures as large as that leaves them. How a figure is told from its parchment
// and stood whole in its box is test/features/interface/spectrum-juice.pin.
describe('Interface › The Spectrum\'s foes', () => {
  it.each([[1280, 800, 1], [1366, 650, 1], [1536, 730, 1], [1024, 768, 1], [1920, 960, 1], [820, 1180, 2],
    [390, 844, 3]] as const)('at %i by %i stand whole in their region, one of them or six', (width, height, dpr) => {
    const grid = ZxGrids.of(width, height, dpr), region = ZxGrids.field(grid).foes, faults: string[] = [];
    // Called by a word, and up to four by names that take two lines of a card and three, and leave how hurt they are
    // under them all the same (the company's doubles: returner-v3-3, P167; OR-12265).
    const long = ['Gytha\'s double', 'Pernel Pike\'s double', 'the dead cat of the bone-house'];
    const bands = [1, 2, 3, 4, 5, 6].flatMap(n => ['Rat', ...n > 4 ? [] : long].map(name => [n, name] as const));
    for (const [foes, name] of bands) {
      const s = ZxStand.of(foes, region, [{ name }]), ranks = Math.ceil(foes / s.abreast), char = ZxStand.char;
      const each = (region.width - 2 * char - (s.abreast - 1) * ZxStand.apart) / s.abreast;
      if (ranks * s.card + (ranks - 1) * ZxStand.apart > region.height - 1 + 1e-9) { faults.push(`${foes}: taller than the region`); }
      // Its words under its figure or beside it: at 1366 by 650 six had run each foe's last line into the next.
      const wide = Math.floor((s.under ? each : each - s.width - char) / char);
      const words = ZxStand.words(s.brief, ZxStand.lines(name, wide)) * ZxStand.line;
      if (s.under ? s.height + words > s.card + 1e-9 : Math.max(s.height, words) > s.card + 1e-9) { faults.push(`${foes}: past its card`); }
      if ((s.under ? each : each - s.width - char) < ZxStand.name * char - 1e-9) { faults.push(`${foes}: no room for a name`); }
      // Whole pixels, and cells the filter can draw.
      if (s.width * ZxSprite.fine % 8 || s.height * ZxSprite.fine % 8) { faults.push(`${foes}: a part of a cell`); }
    }
    expect(faults).toEqual([]);
  });
  it('stand abreast to three on a desk, each over six times the size of the blot it was', () => {
    const at = ZxGrids.field(ZxGrids.of(1280, 800, 1)).foes, three = ZxStand.of(3, at);
    expect([three.abreast, three.under]).toEqual([3, true]);
    expect(three.width * three.height * ZxSprite.fine ** 2).toBeGreaterThanOrEqual(6 * 32 * 36);
    // Six in two ranks, no list of names; one alone the largest of all.
    expect([4, 5, 6].map(n => ZxStand.of(n, at).ranks)).toEqual([2, 2, 2]);
    const area = (n: number) => { const s = ZxStand.of(n, at); return s.width * s.height; };
    expect(area(1)).toBeGreaterThan(area(2));
    expect(area(2)).toBeGreaterThan(area(6));
  });
  it('are drawn at that size, a person\'s portrait as well, with how near each is to acting along its foot', () => {
    const foe = { value: '2/4', bar: 0.5, marks: [] }, grid = ZxGrids.of(1280, 800, 1);
    const html = renderToStaticMarkup(createElement(ZxField.View, { grid, children: null, field: { log: [], foes: [
      { ...foe, id: 'rat', name: 'the rat', sprite: 'paintings/animals/rat.webp', ready: 6 },
      { ...foe, id: 'nab', name: 'Nab', sprite: 'pcs/nab.webp', face: [.5, .3], down: true, ready: 8 }] } }));
    const s = ZxStand.of(2, ZxGrids.field(grid).foes), [w, h] = [s.width * ZxSprite.fine, s.height * ZxSprite.fine];
    expect(html.match(new RegExp(`<canvas class="zx-sprite" width="${w}" height="${h}"`, 'g'))).toHaveLength(2);
    // One who is down is near nothing.
    expect(html.match(/<i class="zx-ready" style="width:75%"/g)).toHaveLength(1);
    expect(html).not.toContain('class="zx-ready" style="width:100%"');
  });
});
