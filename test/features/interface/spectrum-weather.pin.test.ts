import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { EngineHost } from '../../../web/engine/engine-host';
import { Atmospheres, type AirLevels, type Atmosphere } from '../../../src/presentation/atmosphere';
import { ZxWeather } from '../../../web/reader/spectrum/zx-weather';
import { ZxFilter, type ZxScreen } from '../../../web/reader/spectrum/zx-filter';
import { ZxSky } from '../../../web/reader/spectrum/zx-sky';
import { ZxTone } from '../../../web/reader/spectrum/zx-tone';
import { ZxColour } from '../../../web/reader/spectrum/zx-colour';
import { AyAir } from '../../../web/reader/spectrum/ay-air';
import { AyDesk } from '../../../web/reader/spectrum/ay-desk';
import type { Frame } from '../../../src/creation/protocol';
import type { PlaySession } from '../../../src/session/play-session';
import type { Screen } from '../../../src/presentation/screen-types';
import { Scenery } from '../../../src/ui/scenery';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's weather and night (the
// owner, 29 November, night: "atmospheric effects (pixel value dragging for dripping rain) would be more plausible on
// the spectrum. Especially with audio we could really make a storm come in or night overwhelm you"): the frame's hint
// says the weather and the light from the world's own state (Frame.atmosphere: the sky the world models, the clock,
// the place's roof and ground), and the Spectrum draws it on the filtered painting's own cells, never an overlay:
// rain dragged down within the attribute grid, night by the attributes stepped toward blue and black from the edges
// in, never an alpha; nothing lit that was not (no lightning); still under reduced motion; and the sound the same
// hint's, rain and wind and thunder on the AY, the music thinned by night.
const land = (weather: string) => `
  Place region "the Reedlands" is region.
  Place fen "the fen" is wilderness within region at 0, 0.
  Place green "the green" is room within fen at 0, 0 outdoors.
  Place hall "the hall" is room within fen at 2, 0 indoors.
  Place adit "the old adit" is room within fen at 1, 0 underground.
  Place store "the chandler's store" is room within fen at 3, 0.
  Passage mouth "the adit mouth" is path between green and adit.
  Passage door "the hall door" is door between green and hall.
  Passage shopdoor "the store's door" is door between green and store.
  Thing sky "the sky" at region is scenery { State weather_sunny "sunny". State weather_${weather} "${weather}". }
  Initially Assert state(sky, weather_${weather}).
  Company party "You" of 1 at green.
  Goal false.`;
class Screens {
  // A screen of 4×3 cells, each its own ink on its own paper, the ink a checker of the cell.
  static made(cells = { cols: 4, rows: 3 }): ZxScreen {
    const width = cells.cols * 8, height = cells.rows * 8, pixels = new Uint8Array(width * height);
    const all = Array.from({ length: cells.cols * cells.rows }, (_, k) => ({ ink: 7 - (k % 7),
      paper: k % 7 === 6 ? 1 : 0, bright: k % 2 === 0 }));
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const c = all[(y >> 3) * cells.cols + (x >> 3)]!;
        pixels[y * width + x] = (x + y) % 2 ? c.ink : c.paper;
      }
    }
    return { width, height, pixels, cells: all };
  }
  static air(over: Partial<AirLevels>): AirLevels { return { ...Atmospheres.none, ...over }; }
  // Every pixel its own cell's ink or paper.
  static within(s: ZxScreen): boolean {
    const row = s.width >> 3;
    return [...s.pixels].every((p, i) => {
      const c = s.cells[Math.floor(i / s.width / 8) * row + ((i % s.width) >> 3)]!;
      return p === c.ink || p === c.paper;
    });
  }
  static changed(a: ZxScreen, b: ZxScreen): number {
    return a.pixels.reduce((n, p, i) => n + (p !== b.pixels[i] ? 1 : 0), 0);
  }
  static rgba(s: ZxScreen): Uint8ClampedArray { return ZxFilter.rgba(s); }
}

describe('Interface › The Spectrum\'s weather and night', () => {
  it('takes the weather and the light from the world\'s own state, in the frame\'s hint', async () => {
    const t = await Tiny.start(land('rainy'));
    expect(Atmospheres.of(t.screen)).toMatchObject({ weather: 'rain', wind: false, light: 'day', sky: 'open' });
    t.journey.put('party', 't__hall');
    expect(Atmospheres.of(t.look().screen)).toMatchObject({ weather: 'rain', sky: 'roofed' });
    t.journey.put('party', 't__adit');
    expect(Atmospheres.of(t.look().screen)).toMatchObject({ weather: 'clear', sky: 'under' });
    const storm = await Tiny.start(land('stormy'));
    expect(Atmospheres.of(storm.screen)).toMatchObject({ weather: 'storm', wind: true, words: ['storm'] });
    // The frame the engine sends every client carries it.
    const host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = storm.session;
    const frame = await host.handle({ kind: 'earn' }) as Frame;
    expect(frame.atmosphere).toEqual(Atmospheres.of(frame.screen, Scenery.indoor(frame.screen)));
  });
  // The owner, 1 December ("close to P0 in terms of immersion break"): the rain had fallen in Levan's store and
  // Finnan's house, rooms off the market-place painted as rooms but not said to be indoors. The sky is judged as the
  // painting is (Scenery.indoor), so that a room shown as a room is under its roof: the rain heard, never drawn.
  it('never draws the rain in a room painted as a room, though it is not said to be indoors', async () => {
    const t = await Tiny.start(land('rainy'));
    t.journey.put('party', 't__store');
    const screen = t.look().screen;
    expect(screen.place.indoors).toBeFalsy();
    expect(Scenery.indoor(screen)).toBe(true);
    const air = Atmospheres.of(screen, Scenery.indoor(screen));
    expect(air.sky).toBe('roofed');
    // The frame the engine sends every client says it so.
    const host = new EngineHost(() => undefined);
    (host as unknown as { session: PlaySession }).session = t.session;
    expect((await host.handle({ kind: 'earn' }) as Frame).atmosphere?.sky).toBe('roofed');
    const levels = Atmospheres.levels(air);
    expect(levels.rain).toBeGreaterThan(0);
    expect(ZxSky.drawn(levels, { kind: 'scene', sky: air.sky }).rain).toBe(0);
  });
  it('says the light by the clock and the dark, and what is drawn and heard of it', () => {
    const screen = (over: Partial<Screen>, daylight = 'day') => ({ weather: 'foggy', path: [], expedition: { daylight },
      place: { id: 'p', name: 'p', kind: 'room' }, ...over }) as unknown as Screen;
    expect(Atmospheres.of(screen({}, 'evening'))).toMatchObject({ weather: 'fog', light: 'dusk', words: ['fog', 'dusk'] });
    expect(Atmospheres.of(screen({}, 'night')).light).toBe('night');
    expect(Atmospheres.of(screen({ dark: true }, 'night'))).toMatchObject({ light: 'pitch', words: ['fog', 'dark'] });
    const at = (a: Partial<Atmosphere>): Atmosphere => ({ weather: 'clear', wind: false, light: 'day', sky: 'open',
      words: [], ...a });
    // In the open the rain is seen and heard; under a roof heard alone, the room's painting holding; nothing below.
    const roofed = Atmospheres.levels(at({ weather: 'rain', sky: 'roofed', light: 'night' }));
    expect(roofed.rain).toBeGreaterThan(0);
    expect(Atmospheres.seen(roofed, 'roofed')).toEqual({ ...Atmospheres.none, dark: 1 });
    expect(Atmospheres.levels(at({ weather: 'rain', sky: 'under' })).rain).toBe(0);
    expect(Atmospheres.levels(at({ light: 'night' })).dark).toBe(3);
    expect(Atmospheres.levels(at({ weather: 'storm', light: 'night' })).dark).toBe(4);
  });
  it('lets a storm come in over minutes and night fall over seconds, a new place at once', () => {
    const storm = Atmospheres.levels({ weather: 'storm', wind: true, light: 'day', sky: 'open', words: [] });
    let shown = Atmospheres.none;
    for (let s = 0; s < 60; s++) { shown = Atmospheres.toward(shown, storm, 1); }
    expect(shown.rain).toBeGreaterThan(0.5);
    expect(shown.rain).toBeLessThan(1);
    for (let s = 0; s < 60; s++) { shown = Atmospheres.toward(shown, storm, 1); }
    expect(shown).toEqual(storm);
    const night = Atmospheres.levels({ weather: 'clear', wind: false, light: 'night', sky: 'open', words: [] });
    expect(Atmospheres.toward(Atmospheres.none, night, 6).dark).toBeCloseTo(1, 5);
    expect(Atmospheres.toward(Atmospheres.none, night, 6, true)).toEqual(night);
    // The page's: one air for the visit, a new sky at once.
    ZxSky.reset();
    expect(ZxSky.ease({ levels: storm, sky: 'open' }, 0, false)).toEqual(storm);
    expect(ZxSky.ease({ levels: Atmospheres.none, sky: 'open' }, 1000, false).rain).toBeGreaterThan(0.9);
    expect(ZxSky.ease({ levels: Atmospheres.none, sky: 'roofed' }, 2000, false)).toEqual(Atmospheres.none);
    ZxSky.reset();
  });
  it('drags the rain down within the attribute grid, and holds it still under reduced motion', () => {
    const base = Screens.made({ cols: 8, rows: 6 }), rain = Screens.air({ rain: 1, storm: 1, wind: 1 });
    const a = ZxWeather.draw(base, rain, 10), b = ZxWeather.draw(base, rain, 11);
    expect(Screens.within(a)).toBe(true);
    // A few pixels a cell, never a wash: the attributes as they were, the trails a share of the pixels.
    expect(a.cells).toEqual(base.cells);
    const share = Screens.changed(base, a) / base.pixels.length;
    expect(share).toBeGreaterThan(0.02);
    expect(share).toBeLessThan(0.15);
    // It falls: the next tick is another screen; the same tick the same (still, it is one still texture).
    expect(Screens.changed(a, b)).toBeGreaterThan(0);
    expect(Screens.changed(ZxWeather.draw(base, rain, 0), ZxWeather.draw(base, rain, 0))).toBe(0);
    // The trail drags: below a drop's head is never written, above it the pixel over the trail is carried down.
    const snow = ZxWeather.draw(base, Screens.air({ snow: 1 }), 5);
    const fog = ZxWeather.draw(base, Screens.air({ fog: 1 }), 5);
    expect(Screens.within(snow) && Screens.within(fog)).toBe(true);
    // Fog is a pale paper over the ink in the lower cells, never above the middle: each pixel there as it was or its
    // cell's paler colour now.
    const top = base.width * (base.height / 2);
    const upper = (s: ZxScreen) => ({ ...s, pixels: s.pixels.subarray(0, top) });
    expect(Screens.changed(upper(base), upper(fog)))
      .toBe(0);
    expect(fog.pixels.every((p, i) => {
      const c = fog.cells[Math.floor(i / base.width / 8) * 8 + ((i % base.width) >> 3)]!;
      return p === base.pixels[i] || p === Math.max(c.ink, c.paper);
    })).toBe(true);
  });
  it('makes night by the attributes, from the edges in, never by an alpha', () => {
    const base = Screens.made({ cols: 8, rows: 6 });
    // Dusk takes BRIGHT off; night steps ink and paper toward blue; pitch dark leaves blue ink on black.
    const dusk = ZxWeather.draw(base, Screens.air({ dark: 1 }), 0);
    expect(dusk.cells.every(c => !c.bright)).toBe(true);
    const night = ZxWeather.draw(base, Screens.air({ dark: 3 }), 0);
    expect(night.cells.every((c, k) => c.ink === ZxWeather.down(base.cells[k]!.ink, 1))).toBe(true);
    const pitch = ZxWeather.draw(base, Screens.air({ dark: 5 }), 0);
    expect(new Set(pitch.cells.map(c => c.paper))).toEqual(new Set([0]));
    expect(pitch.cells.every(c => c.ink === 0 || c.ink === 1)).toBe(true);
    // Every pixel still its cell's ink or paper, every channel one of the machine's levels, every pixel opaque.
    for (const s of [dusk, night, pitch]) {
      expect(Screens.within(s)).toBe(true);
      const rgba = Screens.rgba(s);
      const level = (v: number) => v === 0 || v === ZxFilter.normal || v === ZxFilter.bright;
      expect([...rgba].every((v, i) => i % 4 === 3 ? v === 255 : level(v)))
        .toBe(true);
    }
    // Falling, the dark comes cell by cell from the edges: half a step darkens the screen's rim before its middle.
    const half = ZxWeather.draw(base, Screens.air({ dark: 0.5 }), 0), cols = 8;
    const darkened = (cx: number, cy: number) => !half.cells[cy * cols + cx]!.bright
      && base.cells[cy * cols + cx]!.bright;
    const rim = [0, 2, 4, 6].filter(cx => darkened(cx, 0)).length, middle = [2, 4].filter(cx => darkened(cx, 2)).length;
    expect(rim).toBeGreaterThan(middle);
  });
  it('flashes nothing: no pixel or cell lighter for the weather than the painting under it', () => {
    const base = Screens.made({ cols: 8, rows: 6 }), light = (c: number, bright: boolean) => ZxWeather.lightness[c]!
      + (bright ? 0.5 : 0);
    // (Fog is pale by nature, and still: not among them.)
    for (const air of [Screens.air({ rain: 1, storm: 1, wind: 1, dark: 1 }), Screens.air({ dark: 3 }),
      Screens.air({ dark: 5, rain: 1 }), Screens.air({ rain: 0.5, dark: 0.5 })]) {
      for (let t = 0; t < 50; t++) {
        const s = ZxWeather.draw(base, air, t);
        // A cell's colours never lighter than its own (the dark only steps down); no cell brightened.
        expect(s.cells.every((c, k) => light(c.ink, c.bright) <= light(base.cells[k]!.ink, base.cells[k]!.bright)
          && light(c.paper, c.bright) <= light(base.cells[k]!.paper, base.cells[k]!.bright))).toBe(true);
      }
    }
  });
  it('sounds the same hint: rain and wind on the noise, thunder in a storm, the music thinned by night', () => {
    const air = new AyAir(), storm = Atmospheres.levels({ weather: 'storm', wind: true, light: 'night', sky: 'open',
      words: [] });
    air.ask(storm, 'open'); air.soon();
    const seen = { rain: 0, wind: 0, thunder: 0 };
    for (let f = 0; f < 200; f++) {
      air.tick();
      const r = air.chip.regs;
      seen.rain = Math.max(seen.rain, r[8]!); seen.wind = Math.max(seen.wind, r[9]!);
      seen.thunder = Math.max(seen.thunder, r[10]!);
      // Noise only, never a tone.
      expect(r[7]! & 0b111).toBe(0b111);
    }
    expect(seen.rain).toBeGreaterThan(8); expect(seen.wind).toBeGreaterThan(3); expect(seen.thunder).toBeGreaterThan(4);
    const clear = new AyAir();
    clear.ask(Atmospheres.none, 'open');
    for (let f = 0; f < 50; f++) { clear.tick(); }
    expect([clear.chip.regs[8], clear.chip.regs[9], clear.chip.regs[10]]).toEqual([0, 0, 0]);
    // The desk thins its music by the hint's light, and is silent until asked.
    const desk = new AyDesk(48000), out = new Float32Array(4800);
    desk.render(out);
    expect(out.every(v => v === 0)).toBe(true);
    expect(desk.sounding).toBe(false);
    desk.heard({ air: { levels: storm, sky: 'open', light: 'night' } });
    expect(desk.sounding).toBe(true);
  });
});

describe('Interface › The Spectrum\'s weather and night', () => {
  // The owner, 1 December: "slower drops that actually drag the colours; noisy rain doesn't help". On a painting's
  // inked screen (ZxColour.dress) the rain is few heavy drops, each a streak dragging the pixels above it down its
  // length, falling a pixel or two a tick.
  it('rains on a painting\'s ink in few slow drops that drag the pixels above them down', () => {
    const cols = 16, rows = 12, width = cols * 8, height = rows * 8, rgba = new Uint8ClampedArray(width * height * 4);
    // Bands of colour down the screen, so that a colour dragged down shows where it came from.
    for (let i = 0; i < width * height; i++) {
      const band = Math.floor(i / width / 8);
      rgba.set([(band * 40) % 256, (band * 90) % 256, (band * 150) % 256, 255], i * 4);
    }
    const base = ZxColour.dress(ZxFilter.screen(rgba, { width, height, lift: false }), { ink: 5, bright: true });
    const clear = ZxFilter.rgba(base), storm = Screens.air({ rain: 1, storm: 1 });
    const at = (t: number) => {
      const out = new Uint8ClampedArray(clear.length);
      ZxTone.paint(base, { ...storm, dark: 0 }, t, { out });
      return out;
    };
    const a = at(40), b = at(41);
    const changed = (x: Uint8ClampedArray) => Array.from({ length: width * height }, (_, i) => i)
      .filter(i => [0, 1, 2].some(c => x[i * 4 + c] !== clear[i * 4 + c]));
    // Few: a small share of the screen, never a speckle over it.
    const wet = changed(a);
    expect(wet.length).toBeGreaterThan(0);
    expect(wet.length / (width * height)).toBeLessThan(0.08);
    // Dragged: a wet pixel's colour is nearer the colours above it than its own band's.
    const near = wet.filter(i => {
      const y = Math.floor(i / width), x = i % width, above = Math.max(0, y - 6) * width + x;
      const d = (j: number) => [0, 1, 2].reduce((n, c) => n + Math.abs(a[i * 4 + c]! - clear[j * 4 + c]!), 0);
      return d(above) <= d(i);
    });
    expect(near.length / wet.length).toBeGreaterThan(0.5);
    // Slow: from one tick to the next the drops move little (most wet pixels still wet).
    const next = new Set(changed(b));
    expect(wet.filter(i => next.has(i)).length / wet.length).toBeGreaterThan(0.4);
  });
});
