import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ZxColour, type ZxColourMode } from '../../../web/reader/spectrum/zx-colour';
import { ZxFilter } from '../../../web/reader/spectrum/zx-filter';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { Atmospheres, type Light } from '../../../src/presentation/atmosphere';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's colour (the owner, 29
// November: "I wonder if we could experiment with some color effects"; OR-3051): the experiments are Options' Colour
// (by the light, by the land, the border, plain), the Spectrum's alone, the first of them the default, chosen by
// looking at a sheet of each (doc/design/spectrum-colour-2026-11-29.md); each draws a painting's cells by a table of
// the eight colours read from the engine's moment (Frame.atmosphere and the place's depth) and nothing else, so that
// it changes only when the moment does and never flashes or blinks; the light never makes a colour lighter, nor drops
// a cell's BRIGHT; and no mode gives the words a hue (the colour grammar): the stylesheet reads no mode at all.
class Moment {
  static at(light: Light, more: { sky?: 'open' | 'roofed' | 'under'; terrain?: string } = {}) {
    return { air: { light, sky: more.sky ?? 'open', ...more.terrain ? { terrain: more.terrain } : {} } };
  }
  // A screen of every colour as ink and paper, BRIGHT and not.
  static screen() {
    const width = 64, height = 16, pixels = new Uint8Array(width * height), cells = [];
    for (let k = 0; k < 16; k++) { cells.push({ ink: k % 8, paper: (k + 3) % 8, bright: k >= 8 }); }
    for (let i = 0; i < pixels.length; i++) { pixels[i] = (i >> 3) % 8; }
    return { width, height, pixels, cells };
  }
}
describe('Interface › The Spectrum\'s colour', () => {
  it('is a row of Options in the Spectrum\'s dress alone, its first value the default', () => {
    const spec = OpeningPages.options({ size: 'usual', rolls: 'shown', render: 'spectrum' }, false);
    const mono = OpeningPages.options({ size: 'usual', rolls: 'shown', render: 'painted' }, false);
    expect(spec.rows.some(r => r.id.startsWith('option:colour:'))).toBe(true);
    expect(mono.rows.some(r => r.id.startsWith('option:colour:'))).toBe(false);
    const first = OpeningPages.settings.find(s => s.key === 'colour')!.values[0]!.id;
    expect(ZxColour.mode({})).toBe(first as ZxColourMode);
    expect(ZxColour.mode({ colour: 'plain' })).toBe('plain');
  });
  it('draws a painting by the moment alone: the same moment the same table, every time', () => {
    for (const mode of ZxColour.modes) {
      for (const light of Atmospheres.lights) {
        for (const at of [Moment.at(light), Moment.at(light, { terrain: 'forest' }), { ...Moment.at(light, { sky: 'under' }), depth: 2 }]) {
          expect(ZxColour.table(mode, at)).toEqual(ZxColour.table(mode, at));
        }
      }
    }
    // Plain and the border leave the painting as it was filtered.
    expect(ZxColour.table('plain', Moment.at('night'))).toBeUndefined();
    expect(ZxColour.table('border', Moment.at('dusk'))).toBeUndefined();
  });
  it('never makes a colour lighter by the light, and keeps every cell\'s BRIGHT', () => {
    for (const light of Atmospheres.lights) {
      const table = ZxColour.table('light', Moment.at(light));
      if (!table) { continue; }
      table.forEach((to, from) => expect(to).toBeLessThanOrEqual(from));
      const screen = Moment.screen(), tinted = ZxColour.tint(screen, table);
      expect(tinted.cells.map(c => c.bright)).toEqual(screen.cells.map(c => c.bright));
      // Every pixel still its cell's ink or paper, as the filter draws it: no new colour mixed in.
      expect(ZxFilter.rgba(tinted).length).toBe(screen.width * screen.height * 4);
      expect([...tinted.pixels].every((p, i) => p === table[screen.pixels[i]!])).toBe(true);
    }
  });
  it('gives each land its few colours, fewer the deeper below', () => {
    const below = [1, 2, 3].map(depth => new Set(ZxColour.table('land', { ...Moment.at('day', { sky: 'under' }), depth })));
    expect(below[0]!.size).toBeGreaterThan(below[1]!.size);
    expect(below[1]!.size).toBeGreaterThan(below[2]!.size);
    expect(new Set(ZxColour.table('land', Moment.at('day', { terrain: 'forest' }))).has(4)).toBe(true);
    // The open country and a town keep every colour.
    expect(ZxColour.table('land', Moment.at('day'))).toBeUndefined();
  });
  it('gives the words no hue under any mode: the stylesheet reads none of them', () => {
    const css = readFileSync(join(import.meta.dir, '../../../web/reader/spectrum.css'), 'utf8');
    expect(css).not.toMatch(/data-colour/);
    // Nothing of it animated: no keyframes changes a ground or a border, and any ink it steps is a grey
    // (test/small/no-flash holds every sheet to it).
    for (const m of css.matchAll(/@keyframes[^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)) {
      expect(m[1]!).not.toMatch(/(^|[;{\s])(background|border-color|fill)\s*:/);
      expect([...m[1]!.matchAll(/#([0-9A-F]{6})/gi)].every(c => /^(..)\1\1$/.test(c[1]!))).toBe(true);
    }
  });
});
