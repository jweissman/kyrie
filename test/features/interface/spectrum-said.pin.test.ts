import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ZxScreen, type ZxParts } from '../../../web/reader/spectrum/zx-screen';
import { ZxConsole } from '../../../web/reader/spectrum/zx-console';
import { Presses } from '../../../src/presentation/press';
import { Identity } from '../../../src/presentation/identity';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › What the Spectrum says before it is
// pressed (the owner's play of the Spectrum, 29 November): "There's no indication when you need to long press on zx,
// or progress while you're doing it" (OR-3054): a row the engine holds says HOLD at its right before it is pressed,
// and its fill crosses it a cell at a time while held; "Our icons don't show on the pick class page" (OR-3055): a
// calling's figure stands beside its row, in two colours; "We should recreate the studio stabs" (OR-3056): the boot is
// the studio's stab in the machine's own, the indicator risen a band at a time, the diamond's facets lit, the name
// typed, then the game's figure and name, each a whole step held.
class Said {
  static readonly css = readFileSync(join(import.meta.dir, '../../../web/reader/spectrum.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  static html(parts: Partial<ZxParts>): string {
    return renderToStaticMarkup(createElement(ZxScreen.View, { parts: { kind: 'page', id: 'p', lines: [], rows: [],
      lit: 0, ...parts } }));
  }
}
describe('Interface › What the Spectrum says before it is pressed', () => {
  it('says HOLD at the right of a row the engine holds, and fills it a cell at a time while held', () => {
    const html = Said.html({ rows: [{ id: 'held', label: 'Set out', press: Presses.hold('Set out now'), go: () => undefined },
      { id: 'plain', label: 'Back', go: () => undefined }] });
    const held = /<button[^>]*data-row="held"[^>]*>[\s\S]*?<\/button>/.exec(html)![0];
    const plain = /<button[^>]*data-row="plain"[^>]*>[\s\S]*?<\/button>/.exec(html)![0];
    expect(held).toContain('data-press="hold"');
    expect(held).toMatch(/class="zx-hold"[^>]*>HOLD</);
    expect(plain).not.toContain('zx-hold');
    // Its fill the row's own words in inverse, opened from the left in whole steps, never a slide.
    expect(held).toMatch(/<span class="zx-fill" aria-hidden="true">/);
    expect(Said.css).toMatch(/\.zx-row\[data-holding\] \.zx-fill \{[^}]*clip-path: inset\(0 0 0 0\)[^}]*steps\(/);
  });
  it('draws a calling\'s figure beside its row, two cells square', () => {
    const html = Said.html({ rows: [{ id: 'warrior', label: 'Warrior', figure: { sheet: 'callings', at: 1, of: 6 },
      go: () => undefined }] });
    expect(html).toMatch(/class="zx-row[^"]*figured/);
    expect(html).toMatch(/<canvas class="zx-figure" width="16" height="16"/);
    expect(html).toContain('data-sprite="paintings/figures/callings.png"');
  });
  it('plays the studio\'s stab a whole step at a time: the indicator, the diamond, the name, then the game\'s', () => {
    const steps = Array.from({ length: 80 }, (_, i) => ZxConsole.step(i * 50));
    expect(steps[0]).toEqual({ bands: 0, facets: 0, letters: 0, game: false, done: false });
    // Each count only rises, and each begins when the one before it is whole.
    for (let i = 1; i < steps.length; i++) {
      const a = steps[i - 1]!, b = steps[i]!;
      expect(b.bands >= a.bands && b.facets >= a.facets && b.letters >= a.letters).toBe(true);
      if (b.facets) { expect(b.bands).toBe(ZxConsole.bands.length); }
      if (b.letters) { expect(b.facets).toBe(4); }
      if (b.game) { expect(b.letters).toBe(ZxConsole.maker.length); }
    }
    const done = steps.findIndex(s => s.done);
    expect(done * 50).toBeGreaterThan(2000);
    expect(done * 50).toBeLessThan(4500);
    expect(Identity.figure.sheet).toBe('callings');
  });
});
