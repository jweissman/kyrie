import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { CommitHold } from '../../../web/reader/commit-hold';
import { ZxKeys, type ZxNow, type ZxSet } from '../../../web/reader/spectrum/zx-keys';
import type { ZxRow } from '../../../web/reader/spectrum/zx-rows';
import { Presses } from '../../../src/presentation/press';
import { ColourCensus } from '../../support/colour-census';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › A committed row and a held screen in the
// Spectrum (OR-2543, the lookbook's held page: the Spectrum read neither data-committed nor data-held, so a row taken
// by its hold looked as one at rest and the rest of the screen still looked pressable; OR-2225: "shift the row visibly
// into a committed state"). Drawn in the Spectrum's own terms, ink and paper on whole cells with nothing faded: the
// row taken in BRIGHT inverse, its line full at once; every other row in the dim ink, unlit, its bar the normal colour
// where it had the BRIGHT, outweighing the painted page's fade (an opacity a Spectrum cannot draw). The keys take a
// held row by Enter again as a hold takes it (committed first), and take nothing while the screen is held.
class Held {
  static readonly zx = ColourCensus.strip(readFileSync('web/reader/spectrum.css', 'utf8'));
  static readonly rows = ColourCensus.strip(readFileSync('web/reader/row.css', 'utf8'));
  static rule(css: string, selector: string): string {
    return [...ColourCensus.rules(css)].find(r => r.selector === selector)?.body ?? '';
  }
  // A selector's specificity as [ids, classes and attributes and pseudo-classes, types], :is and :not by their
  // weightiest argument.
  static weight(selector: string): [number, number, number] {
    const inner = [...selector.matchAll(/:(?:is|not)\(([^()]*)\)/g)].map(m => m[1]!.split(',').map(s => Held.weight(s.trim()))
      .reduce((a, b) => Held.more(a, b) ? a : b));
    const bare = selector.replace(/:(?:is|not)\([^()]*\)/g, '');
    const own: [number, number, number] = [(bare.match(/#[\w-]+/g) ?? []).length,
      (bare.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) ?? []).length, 0];
    return inner.reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], own);
  }
  static more(a: [number, number, number], b: [number, number, number]): boolean {
    return a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] >= b[2];
  }
  static row(seen: string[]): ZxRow {
    return { id: 'set-out', label: 'Set out', press: Presses.hold('Set out'), go: () => seen.push('go') };
  }
  static set(seen: string[]): ZxSet {
    return { light: () => undefined, arm: id => seen.push(`arm ${id ?? ''}`), say: () => undefined,
      turn: () => undefined, take: id => seen.push(`take ${id}`) };
  }
  static now(row: ZxRow, armed?: string): ZxNow {
    return { parts: { kind: 'page', id: 'p', lines: [], rows: [row] }, rows: [row], lit: 0, pages: 1, page: 0,
      ...armed ? { armed } : {} };
  }
}
const root = { dataset: {} as Record<string, string> };
const was = { document: globalThis.document, window: globalThis.window };

describe('Interface › A committed row and a held screen in the Spectrum', () => {
  beforeEach(() => {
    Object.assign(globalThis, { document: { documentElement: root },
      window: { addEventListener: () => undefined, removeEventListener: () => undefined, setTimeout: () => 0,
        clearTimeout: () => undefined } });
  });
  afterEach(() => {
    CommitHold.free();
    Object.assign(globalThis, { document: was.document, window: was.window });
  });
  it('draws the row taken in BRIGHT inverse, its line full at once', () => {
    expect(Held.rule(Held.zx, '.zx-row[data-committed], .zx-row.lit[data-committed]'))
      .toMatch(/background: var\(--zx-bright\); color: var\(--zx-paper\)/);
    expect(Held.rule(Held.zx, '.zx-row[data-press="hold"][data-committed]::after')).toMatch(/width: 100%; transition: none/);
  });
  it('draws every other row held in the dim ink, its bar the normal colour, outweighing the painted page\'s fade', () => {
    const held = ':root[data-held] #page.zx .zx-row:not([data-committed])';
    expect(Held.rule(Held.zx, held)).toMatch(/background: var\(--zx-paper\); color: var\(--zx-dim\); opacity: 1/);
    expect(Held.rule(Held.zx, `${held} .row-mark.zx-bar.tone-gold`)).toContain('background: #D7D700');
    expect(Held.rule(Held.zx, `${held} .row-mark.zx-bar`)).toContain('background: var(--zx-paper)');
    const fade = ':root[data-held] #page :is(.choice-row, [data-press], .act-glyph):not([data-committed])';
    expect(Held.rule(Held.rows, fade)).toContain('opacity: .42');
    expect(Held.more(Held.weight(held), Held.weight(fade))).toBe(true);
    expect(Held.weight(held)).not.toEqual(Held.weight(fade));
  });
  it('takes a held row by Enter again as a hold takes it, committed first', () => {
    const seen: string[] = [], row = Held.row(seen);
    ZxKeys.key('Enter', Held.now(row), Held.set(seen));
    expect(seen).toEqual(['arm set-out']);
    ZxKeys.key('Enter', Held.now(row, 'set-out'), Held.set(seen));
    expect(seen).toEqual(['arm set-out', 'arm ', 'take set-out']);
  });
  it('takes nothing while the screen is held for the engine\'s answer', () => {
    const seen: string[] = [], tap: ZxRow = { id: 'tap', label: 'Tap', go: () => seen.push('go') };
    CommitHold.hold({}, () => undefined);
    for (const key of ['Enter', '1']) { expect(ZxKeys.key(key, Held.now(tap), Held.set(seen))).toBe(true); }
    expect(seen).toEqual([]);
    CommitHold.free();
    ZxKeys.key('Enter', Held.now(tap), Held.set(seen));
    expect(seen).toEqual(['arm ', 'go']);
  });
});
