import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ZxColour, type ZxColourAt, type ZxColourMode } from '../../../web/reader/spectrum/zx-colour';
import { ZxFilter } from '../../../web/reader/spectrum/zx-filter';
import { OpeningPages } from '../../../src/creation/opening-pages';
import { Atmospheres, type Light, type Weather } from '../../../src/presentation/atmosphere';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's colour from the moment
// (the owner, 1 December: the paintings "just rendered in black and white, with all coloring coming from environment
// or effects"; OR-3051 had been its colour experiments): a painting is one ink on black paper, and the ink is read from
// the engine's moment alone (Frame.atmosphere: the light, the sky, the weather, the terrain; the place's depth; a fight
// the danger), by Options' Colour (by the world, the default; by the sky; by the land; plain): the same moment the same
// ink every time, so that it changes only when the moment does and never flashes; a lamp's yellow under the ground,
// the rain's cyan in the open, the woods' green; and no mode gives the words a hue (the colour grammar):
// the stylesheet reads no mode at all.
class Moment {
  static at(light: Light, more: { sky?: 'open' | 'roofed' | 'under'; terrain?: string; weather?: Weather;
    depth?: number } = {}): ZxColourAt {
    return { air: { light, sky: more.sky ?? 'open', weather: more.weather ?? 'clear',
      ...more.terrain ? { terrain: more.terrain } : {} }, ...more.depth ? { depth: more.depth } : {} };
  }
  static ink(mode: ZxColourMode, at: ZxColourAt, kind = 'scene') { return ZxColour.ink(mode, at, kind); }
}
describe('Interface › The Spectrum\'s colour from the moment', () => {
  it('is a row of Options in the Spectrum\'s dress alone, its first value the default', () => {
    const spec = OpeningPages.options({ size: 'usual', rolls: 'shown', render: 'spectrum' }, { at: 'page' });
    const mono = OpeningPages.options({ size: 'usual', rolls: 'shown', render: 'painted' }, { at: 'page' });
    expect(spec.rows.some(r => r.id.startsWith('option:colour:'))).toBe(true);
    expect(mono.rows.some(r => r.id.startsWith('option:colour:'))).toBe(false);
    const first = OpeningPages.settings.find(s => s.key === 'colour')!.values[0]!.id;
    expect(first).toBe('world');
    expect(ZxColour.mode({})).toBe(first as ZxColourMode);
    expect(ZxColour.mode({ colour: 'plain' })).toBe('plain');
  });
  it('reads the ink from the moment alone: the same moment the same ink, every time', () => {
    for (const mode of ZxColour.modes) {
      for (const light of Atmospheres.lights) {
        for (const weather of Atmospheres.weathers) {
          for (const at of [Moment.at(light, { weather }), Moment.at(light, { weather, terrain: 'forest' }),
            Moment.at(light, { sky: 'under', depth: 2 })]) {
            for (const kind of ['scene', 'fight', 'talk', 'trade', 'page']) {
              expect(Moment.ink(mode, at, kind)).toEqual(Moment.ink(mode, at, kind));
              // One of the machine's colours, never black (the paper's).
              expect(Moment.ink(mode, at, kind).ink).toBeGreaterThan(0);
            }
          }
        }
      }
    }
    // Plain is white ink on black, whatever the moment; and so is every page outside play's templates.
    expect(Moment.ink('plain', Moment.at('dusk', { weather: 'rain' }), 'fight')).toEqual(ZxColour.white);
    expect(Moment.ink('world', Moment.at('dusk'), 'book')).toEqual(ZxColour.white);
  });
  it('gives the ink of the light, the weather, a lamp, the land and the danger', () => {
    // A town by day: white, at the normal level (no ink is BRIGHT).
    expect(Moment.ink('world', Moment.at('day'))).toEqual({ ink: 7, bright: false });
    // A dungeon by the company's light, and the dusk: a lamp's yellow.
    expect(Moment.ink('world', Moment.at('day', { sky: 'under', depth: 1 }))).toEqual({ ink: 6, bright: false });
    expect(Moment.ink('world', Moment.at('dusk'))).toEqual({ ink: 6, bright: false });
    // The rain and the storm in the open: cyan; under a roof, not seen.
    expect(Moment.ink('world', Moment.at('day', { weather: 'rain' }))).toEqual({ ink: 5, bright: false });
    expect(Moment.ink('world', Moment.at('day', { weather: 'storm' }))).toEqual({ ink: 5, bright: false });
    expect(Moment.ink('world', Moment.at('day', { weather: 'rain', sky: 'roofed' }))).toEqual(ZxColour.white);
    // The land: the woods green; by the sky alone, white.
    expect(Moment.ink('world', Moment.at('day', { terrain: 'forest' })).ink).toBe(4);
    expect(Moment.ink('land', Moment.at('day', { terrain: 'marsh', weather: 'rain' })).ink).toBe(5);
    expect(Moment.ink('light', Moment.at('day', { terrain: 'forest' })).ink).toBe(7);
    // A fight: inked as its place is, never red (OR-7457: red is the Atlas indicators' alone).
    for (const mode of ['world', 'light', 'land'] as const) {
      const at = Moment.at('night', { sky: 'under' });
      expect(Moment.ink(mode, at, 'fight')).toEqual(Moment.ink(mode, at, 'scene'));
      expect(Moment.ink(mode, at, 'fight').ink).not.toBe(2);
    }
    // A likeness by its light alone: a lamp's or the dusk's, never the weather's or the land's.
    expect(Moment.ink('world', Moment.at('dusk'), 'talk').ink).toBe(6);
    expect(Moment.ink('world', Moment.at('day', { weather: 'rain', terrain: 'forest' }), 'talk')).toEqual(ZxColour.white);
  });
  it('dresses a painting\'s screen in its ink, the paper black and nothing else', () => {
    const image = new Uint8ClampedArray(64 * 16 * 4);
    for (let i = 0; i < 64 * 16; i++) { image.set([(i * 7) & 255, (i * 3) & 255, i & 255, 255], i * 4); }
    const screen = ZxFilter.screen(image, { width: 64, height: 16 });
    const dressed = ZxColour.dress(screen, { ink: 4, bright: false });
    expect([...dressed.pixels].every((p, i) => p === (screen.pixels[i] ? 4 : 0))).toBe(true);
    expect(dressed.cells.every(c => c.ink === 4 && c.paper === 0 && !c.bright)).toBe(true);
    const rgba = ZxFilter.rgba(dressed), seen = new Set<string>();
    for (let i = 0; i < rgba.length; i += 4) { seen.add(`${rgba[i]},${rgba[i + 1]},${rgba[i + 2]}`); }
    expect(seen).toEqual(new Set(['0,0,0', `0,${ZxFilter.normal},0`]));
    // The screen it was drawn from is not changed (one kept for each painting, dressed again as the moment changes).
    expect(screen.cells[0]).toEqual({ ink: 7, paper: 0, bright: true });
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
