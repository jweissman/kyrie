import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxField } from '../../../web/reader/spectrum/zx-field';
import { ZxFighters } from '../../../web/reader/spectrum/zx-fighter';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import { ZxSprite } from '../../../web/reader/spectrum/zx-sprite';
import { ZxStand } from '../../../web/reader/spectrum/zx-stand';
import { FoeLore } from '../../../src/ui/foe-lore';
import type { Fighter } from '../../../src/model';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's foes are small figures
// (the owner, 30 December: "I think I preferred spectrum combat when the enemies were tiny and mostly just
// silhouettes, not trying to draw the huge painted creatures"; DR-631, OR-13799). From 27 December they had been held
// here at over six times this size (DR-482, OR-12541), from a complaint that was of the painted page: its first point
// is let go in this dress. What was mended meanwhile stays: none is cropped (OR-3301), names are whole and how hurt
// each is under them (OR-12265), six are in view, and a double is told from the one it is of. How a figure is told
// from its parchment and stood whole in its box is test/features/interface/spectrum-juice.pin.
describe('Interface › The Spectrum\'s foes', () => {
  const sizes = [[1280, 800, 1], [1366, 650, 1], [1536, 730, 1], [1024, 768, 1], [1920, 960, 1], [820, 1180, 2],
    [390, 844, 3], [390, 844, 1]] as const;
  // Called by a word, and up to three by a name of two lines, how hurt they are under them all the same.
  const long = ['Gytha\'s double', 'Pernel Pike\'s double', 'the dead cat of the bone-house'];
  const bands = [1, 2, 3, 4, 5, 6].flatMap(n => ['Banshee 1', ...n > 3 ? [] : long].map(name => [n, name] as const));
  it('stand whole in their region at every size, one of them or six', () => {
    const faults: string[] = [];
    for (const [width, height, dpr] of sizes) {
      const region = ZxGrids.field(ZxGrids.of(width, height, dpr)).foes, at = `${width}x${height}@${dpr}`;
      for (const [foes, name] of bands) {
        const s = ZxStand.foes(Array.from({ length: foes }, () => ({ name })), region);
        const chars = ZxStand.chars(region, s.abreast), said = `${at}, ${foes} ${name}`;
        const tall = s.ranks * s.card + (s.ranks - 1) * ZxStand.apart;
        if (tall > region.height - 1 + 1e-9) { faults.push(`${said}: taller than the region`); }
        const words = (ZxStand.lines(name, chars) + ZxStand.words(s.abreast, s.room)) * ZxStand.line;
        if (Math.max(s.height, words) > s.card + 1e-9) { faults.push(`${said}: past its card`); }
        if (chars < ZxStand.name) { faults.push(`${said}: no room for a name`); }
        if (s.width * ZxSprite.fine % 1 || s.height * ZxSprite.fine % 1) { faults.push(`${said}: a part of a pixel`); }
      }
    }
    expect(faults).toEqual([]);
  });
  it('are thirty-two pixels by thirty-six at every size, however few they are, and a great one alone twice that', () => {
    for (const [width, height, dpr] of sizes) {
      const at = ZxGrids.field(ZxGrids.of(width, height, dpr)).foes, name = 'Rat';
      const drawn = (n: number, great?: true) => {
        const s = ZxStand.foes(Array.from({ length: n }, () => ({ name, ...great ? { great } : {} })), at);
        return [s.width * ZxSprite.fine, s.height * ZxSprite.fine, s.abreast];
      };
      expect([1, 2, 3].map(n => drawn(n))).toEqual(Array(3).fill([32, 36, 1]));
      // In a file where the region is narrow (1024 by 768; a tablet upright), of which the lowest are a little smaller.
      const low = width === 1024 ? [24, 24, 1] : [32, 36, 1], file = [[32, 36, 1], low, low];
      expect([4, 5, 6].map(n => drawn(n))).toEqual(at.width < ZxGrids.abreast ? file : Array(3).fill([32, 36, 2]));
      expect([drawn(1, true), drawn(2, true)]).toEqual([[64, 72, 1], [32, 36, 1]]);
    }
  });
  // A person's portrait at this size is nobody: one of a calling is drawn by its small figure.
  it('are of a person their calling\'s figure, before their portrait', () => {
    const thief = FoeLore.figure({ classId: 'thief' } as Fighter).trade!;
    const foe = { value: '', marks: [], sprite: 'paintings/peasant.webp', face: [.5, .3] as [number, number] };
    const foes = [{ ...foe, id: 'a', name: 'Nab', calling: thief }, { ...foe, id: 'b', name: 'Tib' }];
    const html = renderToStaticMarkup(createElement(ZxField.View, { grid: ZxGrids.of(1280, 800, 1), children: null,
      field: { log: [], foes } }));
    expect([...html.matchAll(/data-sprite="([^"]*)"/g)].map(m => m[1]))
      .toEqual(['paintings/figures/callings.png', 'paintings/peasant.webp']);
    expect(FoeLore.figure({ classId: 'nobody' } as Fighter)).toEqual({});
  });
  // A person has no plate to be filled from: their portrait is diffused at the same size. The filter takes whole
  // characters alone, and at four and a half of them high it had refused every one: robbers were a name beside nothing.
  it('are drawn from a person\'s portrait too, at every size a foe has', () => {
    for (const [width, height] of [[32, 36], [24, 24], [64, 72]] as const) {
      const grey = (n: number) => Uint8ClampedArray.from({ length: n * 4 }, (_, i) => i % 4 === 3 ? 255 : i % 251);
      const made = ZxSprite.diffused(at => grey(at.width * at.height), { width, height });
      expect([made.length, new Set(made).size]).toEqual([width * height, 2]);
    }
  });
  // One of a calling with no small figure is drawn from their sitter: filled, each had been the same head and
  // shoulders.
  it('tells a sitter by their own light and dark, whether they are dark or pale', () => {
    const rgba = (tone: number) => tone < 0 ? [0, 0, 0, 0] : [tone, tone, tone, 255];
    const of = (tones: number[]) => ZxSprite.shaded(Uint8Array.from(tones.flatMap(rgba)), tones.length);
    expect([...of([-1, 10, 20, 30, 40, 50])]).toEqual([0, 0, 0, 1, 1, 1]);
    expect([...of([-1, 210, 220, 230, 240, 250])]).toEqual([0, 0, 0, 1, 1, 1]);
  });
  // Six at once had "bleeding 1, armor" cut through its middle by the next foe's name.
  it('says what a foe is under in the lines there are, whole', () => {
    const of = (marks: string[], letters: number, lines: number) => ZxFighters.under(marks, { letters, lines });
    expect(of(['bleeding 1', 'armor shred 1'], 26, 1)).toEqual(['bleeding 1, armor shred 1']);
    expect(of(['stunned 1', 'prone 1'], 11, 2)).toEqual(['stunned 1', 'prone 1']);
    expect(of(['bleeding 1', 'armor shred 1'], 11, 2)).toEqual(['bleeding', 'armor shred']);
    expect(of(['bleeding 1', 'armor shred 1'], 10, 2)).toEqual(['bleeding', 'armor shr…']);
    expect(of(['bleeding 1', 'prone 1', 'stunned 1'], 11, 2)).toEqual(['bleeding', 'and 2 more']);
    expect(of(['bleeding 1', 'armor shred 1'], 11, 1)).toEqual(['bleeding…']);
  });
  // At 1280 by 800 the foes had twelve rows of cells and the telling seven; at 390 by 844 fourteen, and the telling
  // six and the actions nine.
  it('leave the room they had to the telling and the rows', () => {
    const at = (w: number, h: number, dpr: number) => ZxGrids.field(ZxGrids.of(w, h, dpr), 4);
    const [desk, phone] = [at(1280, 800, 1), at(390, 844, 3)];
    expect([desk.foes.height, desk.log.height]).toEqual([9, 10]);
    expect([phone.foes.height, phone.actions.height, phone.log.height]).toEqual([9, 11, 9]);
  });
  it('are each a figure with its name, whom it goes for and how hurt it is, one who is down near no act', () => {
    const foe = { value: '', hurt: 'hurt', bar: 0.5, marks: [] }, grid = ZxGrids.of(1280, 800, 1);
    const html = renderToStaticMarkup(createElement(ZxField.View, { grid, children: null, field: { log: [], foes: [
      { ...foe, id: 'rat', name: 'the rat', sprite: 'paintings/animals/rat.webp', at: 'you' },
      { ...foe, id: 'nab', name: 'Nab', sprite: 'pcs/nab.webp', face: [.5, .3], value: 'down', bar: undefined, down: true }] } }));
    expect(html.match(/<canvas class="zx-sprite" width="32" height="36"/g)).toHaveLength(2);
    expect(html).toMatch(new RegExp('the rat</span><span class="zx-foe-means">.*?you<.*?aria-label="hurt">'
      + '<i class="zx-left" style="width:50%"'));
    // How hurt it is, once to the eye: the bar, its word a reader's; who is down has a word and no bar (DR-631).
    expect(html.match(/class="zx-foe-bar"/g)).toHaveLength(1);
    expect(html.replace(/<[^>]*>/g, ' ')).not.toMatch(/\bhurt\b/);
  });
});
