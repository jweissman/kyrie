import { describe, expect, it } from 'bun:test';
import { SheetContrast, type ContrastLine } from '../../scripts/contact-sheet-contrast';
import { SheetRatchet } from '../../scripts/contact-sheet-ratchet';
import type { SheetShot } from '../../scripts/contact-sheet-camera';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Ratchets } from '../../scripts/ratchet-ledger';

// The rule for what is seen of the things a lens's acts are done to (web/reader/menu.css).
const lensSeen = '.glance .lens > .lens-seen';

// The contact sheets' contrast of a line of text against what is behind it (UI-19): WCAG 2's ratio, a line read by the
// worst tenth of the pixels behind it (not their median), and the text's own alpha laid over each.
describe('a line\'s contrast', () => {
  it('is WCAG\'s ratio: white on black 21, grey on grey 1', () => {
    expect(SheetContrast.ratio([255, 255, 255, 1], [[0, 0, 0]])).toBeCloseTo(21, 1);
    expect(SheetContrast.ratio([128, 128, 128, 1], [[128, 128, 128]])).toBeCloseTo(1, 5);
    expect(SheetContrast.ratio([118, 118, 118, 1], [[255, 255, 255]])).toBeGreaterThan(4.5);
  });
  it('is read by the worst tenth behind it, so a bright patch under light text counts', () => {
    const dark = Array.from({ length: 80 }, () => [10, 10, 10]);
    const bright = Array.from({ length: 20 }, () => [230, 230, 230]);
    const ratio = SheetContrast.ratio([240, 236, 224, 1], [...dark, ...bright]);
    expect(ratio).toBeLessThan(1.5);
    expect(SheetContrast.ratio([240, 236, 224, 1], dark)).toBeGreaterThan(15);
  });
  // The strike through a fallen fighter's name had been read as what the name stands on, and measured 1 to 1 (OR-12672).
  it('reads what is behind a word with the line through it gone too', () => {
    expect(SheetContrast.hide).toContain('text-decoration-color: transparent !important');
  });
  it('lays a translucent text over each pixel', () => {
    expect(SheetContrast.ratio([255, 255, 255, 0.5], [[0, 0, 0]]))
      .toBeLessThan(SheetContrast.ratio([255, 255, 255, 1], [[0, 0, 0]]));
  });
});
// The headings of a place's later pages had been dim words on the painting itself, unseen against a sky, and passed
// over here as hidden, which they are from a screen reader alone (OR-10665).
describe('a page\'s heading', () => {
  it('is a line the contrast reads, and holds AA on its own ground over the brightest painting', () => {
    expect(SheetContrast.unseen).toContain(':not(.asked-heading)');
    const at = (file: string) => readFileSync(join(import.meta.dir, '../../web/reader', file), 'utf8');
    expect(/li\.asked-heading \{([^}]*)\}/.exec(at('menu.css'))![1]).toContain('color: var(--dim)');
    const dim = /--dim: #(\w\w)(\w\w)(\w\w)/.exec(at('foundations.css'))!.slice(1).map(x => parseInt(x, 16));
    // And what is seen of a lens's things, in brighter words (OR-10666).
    for (const said of ['li.asked-heading', lensSeen]) {
      const rule = at('menu.css').split(`${said} {`)[1]!.split('}')[0]!;
      const [r, g, b, a] = /background: rgba\(([^)]*)\)/.exec(rule)![1]!.split(',').map(Number) as
        [number, number, number, number];
      const over = [r, g, b].map(x => x * a + 255 * (1 - a));
      expect(SheetContrast.ratio([...dim, 1], [over])).toBeGreaterThan(4.5);
    }
  });
});
// A place's head held at AA on every page pictured (OR-2485: SheetRatchet.heads), whatever the run's count.
describe('a place\'s head', () => {
  const shot = (heads?: ContrastLine[]): SheetShot => ({ size: '820x1180', n: 1, name: 'opening', file: 'opening.png',
    caption: '', walk: 'make', contrast: { lines: 3, failing: heads?.length ?? 0, worst: [], ...heads ? { heads } : {} } });
  it('holds when none of its lines is below AA, and fails a run where one is', () => {
    expect(SheetRatchet.heads([shot(), shot()])).toBe(true);
    const purse: ContrastLine = { text: '8 coin', where: 'p.stage-purse', ratio: 1.51, large: false, pass: false, head: true };
    expect(SheetRatchet.heads([shot(), shot([purse])])).toBe(false);
  });
});
describe('the contrast ratchet', () => {
  it('only updates a whole run when it improves, and refuses a regression', () => {
    const directory = mkdtempSync(join(tmpdir(), 'kyrie-contrast-')), file = join(directory, 'ratchets.json');
    try {
      Ratchets.write(file, { 'contrast.390': { direction: 'min', value: 4 } });
      expect(SheetRatchet.hold('390', 8, { whole: false, update: true, ledger: file })).toBe(true);
      expect(SheetRatchet.hold('390', 5, { whole: true, update: true, ledger: file })).toBe(false);
      expect(SheetRatchet.hold('390', 3, { whole: true, update: false, ledger: file })).toBe(true);
      expect(SheetRatchet.kept(file)['390']).toBe(4);
      expect(SheetRatchet.hold('390', 3, { whole: true, update: true, ledger: file })).toBe(true);
      expect(SheetRatchet.kept(file)['390']).toBe(3);
    } finally { rmSync(directory, { recursive: true }); }
  });
});
