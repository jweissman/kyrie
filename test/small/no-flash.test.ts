import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Atmospheres } from '../../src/presentation/atmosphere';
import { ZxFilter, type ZxScreen } from '../../web/reader/spectrum/zx-filter';
import { ZxWeather } from '../../web/reader/spectrum/zx-weather';
import { ZxEmbers } from '../../web/reader/spectrum/zx-embers';
import { ZxGrids } from '../../web/reader/spectrum/zx-grid';

// Nothing on the page flashes or blinks a colour, the Atlas's least of all (the owner, 23 November: "the only place we
// should see that color is in explicit atlas indicators … and we should never use flashing colors in general"; and
// 24 November: "make sure there's nothing flashing/blinking atlas colors, especially in the world map"). Read from the
// page's own stylesheets: every @keyframes and every animation that uses one. The world map's moving parts are its
// sky's drift (board-look's shaders: haze and cloud, never a mark) and the camera, which are not CSS.
class Sheets {
  // The colours an indicator is drawn in: never animated.
  static readonly atlas = ['gold', 'gold-glow', 'gold-line', 'gold-bright', 'gold-deep', 'ember', 'ember-glow',
    'verdigris', 'azure', 'violet', 'life', 'hour', 'blue', 'red', 'yellow', 'touch-glow'];
  static readonly colour = ['color', 'background', 'background-color', 'background-image', 'fill', 'stroke',
    'border-color', 'box-shadow', 'outline-color', 'text-shadow', 'filter'];
  // What is drawn as an opportunity's mark, on a row, a person or the map.
  static readonly marks = /prism|row-mark|\bpip\b|\.mark\b|indicator|board-sign|board-town|aim|::before/;
  static all(): { file: string; text: string }[] {
    return [...new Glob('web/reader/**/*.css').scanSync('.')].sort().map(file => ({ file, text: readFileSync(file, 'utf8') }));
  }
  static keyframes(): { name: string; body: string; file: string }[] {
    const out: { name: string; body: string; file: string }[] = [];
    for (const { file, text } of this.all()) {
      for (const m of text.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
        let i = m.index + m[0].length, depth = 1;
        for (; depth && i < text.length; i++) { depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0; }
        out.push({ name: m[1]!, body: text.slice(m.index + m[0].length, i - 1), file });
      }
    }
    return out;
  }
  // Each rule that runs an animation: its selector, the keyframes it names, and how many times.
  static runs(): { selector: string; name: string; times: string; file: string }[] {
    const out: { selector: string; name: string; times: string; file: string }[] = [];
    for (const { file, text } of this.all()) {
      const flat = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
      for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const a = /animation\s*:\s*([^;]+)/.exec(m[2]!)?.[1];
        if (!a || /^\s*none/.test(a)) { continue; }
        const name = a.split(/\s+/).find(w => /^[a-z][\w-]*$/i.test(w) && !Sheets.timing.test(w));
        const times = /\binfinite\b/.test(a) ? 'infinite' : /\s(\d+)(\s|;|$)/.exec(` ${a} `)?.[1] ?? '1';
        if (name) { out.push({ selector: m[1]!.trim(), name, times, file }); }
      }
    }
    return out;
  }
  // The words of an animation that are not its name.
  static readonly timing =
    /^(ease|linear|both|forwards|backwards|infinite|alternate|var|normal|reverse|running|paused)/;
  static hex(h: string): number[] {
    return h.length === 3 ? [...h].map(c => parseInt(c + c, 16)) : [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  }
  static changesColour(body: string): boolean {
    return this.colour.some(p => new RegExp(`(^|[;{\\s])${p}\\s*:`).test(body));
  }
  // An atlas token, or a literal colour that is not near grey (white, ivory and black are neutral).
  static atlasIn(body: string): string[] {
    const tokens = [...body.matchAll(/var\(--([\w-]+)/g)].map(m => m[1]!).filter(t => this.atlas.includes(t));
    const literals = [...body.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b|rgba?\(([^)]+)\)/gi)].filter(m => {
      const rgb = m[1] ? this.hex(m[1]) : m[2]!.split(',').slice(0, 3).map(Number);
      return Math.max(...rgb) - Math.min(...rgb) > 40;
    }).map(m => m[0]);
    return [...tokens, ...literals];
  }
  // No light moves (the owner, 29 November: "I'm still seeing weird wavey lights on creation. Just the embers …
  // No wavey lights/spotlights/etc"; OR-2510): no keyframes animates what draws light (a gradient, a glow, a shadow, a
  // filter, a stroke or a fill), and no rule that runs an animation paints a light of its own: a radial or conic
  // gradient, a gradient with a pale stop or a token's, a pale glow about it, or a filter that blurs or brightens (one
  // that dims a painting is no light). The embers are exempt: they are particles, carried by the page's one field
  // (.motes; a canvas once OR-2224 lands), steady and quiet.
  static readonly drawn = ['background', 'background-color', 'background-image', 'background-position',
    'background-size', 'box-shadow', 'text-shadow', 'filter', 'backdrop-filter', 'stroke', 'stroke-width', 'fill', 'mask', 'mask-image'];
  static readonly embers = /\.motes\b/;
  // Every rule of the sheets, comments and keyframes taken out: its selector and its declarations.
  static rules(): { selector: string; body: string; file: string }[] {
    return Sheets.all().flatMap(({ file, text }) => {
      const flat = text.replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
      return [...flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ selector: m[1]!.trim(), body: m[2]!, file }));
    });
  }
  // The pages before play and the stabs (the owner's play, 29 November: "Still seeing weird highlighting/backlights on
  // title and creation pages -- just the embers on darkness I think is fine"; OR-2516): by their rules' selectors.
  static readonly dark =
    /title|creation|composed|curtain|\.ident|observatory|obs-|sky-|stages-rail|figure-card|begin-|set-out/;
  // What is let be: the Atlas's own marks, whose tones are the mark and no light (GRAMMAR.md); and the book's paper, a
  // surface with its own grain and shading (folio.css), held to the page and lying behind nothing.
  static readonly kept = /indicator|prism|row-mark|folio-sheet/;
  // A light behind them: a gradient with a stop brighter than the near-black (a mean above 16 of 255) or a token's,
  // or a glow (an outer shadow with a blur, in such a colour). A dark scrim, a hairline ring or a shadow below is none.
  static backlit(body: string): string[] {
    const bright = (c: string) => {
      const m = /rgba?\(([^)]+)\)/.exec(c), h = /#([0-9a-f]{3,6})\b/i.exec(c);
      const parts = m ? m[1]!.split(',').map(Number) : h ? Sheets.hex(h[1]!) : undefined;
      if (!parts) { return /var\(--|white/.test(c); }
      return parts.slice(0, 3).reduce((x, y) => x + y, 0) / 3 > 16 && (parts[3] ?? 1) > 0;
    };
    const colour = /(rgba?\([^)]+\)|#[0-9a-f]{3,6}\b|var\(--[\w-]+\))/gi;
    const colours = (v: string) => [...v.matchAll(colour)].map(c => c[0]);
    const out: string[] = [];
    for (const m of body.matchAll(/(?:^|;)\s*(background(?:-image)?|box-shadow|text-shadow)\s*:([^;]+)/g)) {
      const [, prop, value] = m as unknown as [string, string, string];
      if (/^background/.test(prop) && /gradient\(/.test(value) && colours(value).some(bright)) { out.push(`${prop}: gradient`); }
      if (/shadow/.test(prop) && value.split(/,(?![^(]*\))/).some(x => !/\binset\b/.test(x)
        && /^\s*-?[\d.]+(px)?\s+-?[\d.]+(px)?\s+[1-9]/.test(x) && colours(x).some(bright))) { out.push(`${prop}: glow`); }
    }
    return out;
  }
  static pale(colour: string): boolean {
    const m = /rgba?\(([^)]+)\)/.exec(colour), h = /#([0-9a-f]{3,6})\b/i.exec(colour);
    const rgb = m ? m[1]!.split(',').slice(0, 3).map(Number) : h ? Sheets.hex(h[1]!) : undefined;
    return rgb ? rgb.reduce((a, b) => a + b, 0) / 3 > 128 : /var\(--|\bwhite\b/.test(colour);
  }
  // What of a rule's declarations is a light: its gradients, its glows and its filters.
  static lit(body: string): string[] {
    const out: string[] = [];
    for (const m of body.matchAll(/(?:^|;)\s*(background(?:-image)?|box-shadow|text-shadow|filter)\s*:([^;]+)/g)) {
      const [, prop, value] = m as unknown as [string, string, string];
      if (/^background/.test(prop) && /(radial|conic)-gradient/.test(value)) { out.push(`${prop}: radial`); }
      else if (/^background/.test(prop) && /gradient\(/.test(value)
        && [...value.matchAll(/(rgba?\([^)]+\)|#[0-9a-f]{3,6}\b|var\(--[\w-]+\))/gi)].some(c => Sheets.pale(c[0]))) {
        out.push(`${prop}: pale gradient`);
      } else if (/shadow/.test(prop) && value.split(/,(?![^(]*\))/).some(s => !/\binset\b/.test(s)
        && /\S+\s+\S+\s+[1-9]/.test(s.trim()) && Sheets.pale(s))) { out.push(`${prop}: glow`); }
      else if (prop === 'filter' && (/blur|drop-shadow/.test(value)
        || [...value.matchAll(/brightness\(([\d.]+)\)/g)].some(x => Number(x[1]) > 1))) { out.push(`${prop}: ${value.trim()}`); }
    }
    return out;
  }

  // The Spectrum's weather drawn on a screen of its own (below): a screen of many colours, and its mean lightness.
  static screen(): ZxScreen {
    const cols = 16, rows = 12, width = cols * 8, height = rows * 8, pixels = new Uint8Array(width * height);
    const cells = Array.from({ length: cols * rows }, (_, k) => ({ ink: (k * 5) % 8, paper: (k * 3) % 8,
      bright: k % 3 === 0 }));
    for (let i = 0; i < pixels.length; i++) {
      const x = i % width, y = Math.floor(i / width), c = cells[(y >> 3) * cols + (x >> 3)]!;
      pixels[i] = (x ^ y) & 1 ? c.ink : c.paper;
    }
    return { width, height, pixels, cells };
  }
  static mean(rgba: Uint8ClampedArray): number {
    let sum = 0;
    for (let i = 0; i < rgba.length; i += 4) { sum += 0.3 * rgba[i]! + 0.59 * rgba[i + 1]! + 0.11 * rgba[i + 2]!; }
    return sum / (rgba.length / 4) / 255;
  }
}

describe('no light moves', () => {
  it('animates nothing that draws light in any keyframes', () => {
    expect(Sheets.keyframes().flatMap(k => Sheets.drawn.filter(p => new RegExp(`(^|[;{\\s])${p}\\s*:`).test(k.body))
      .map(p => `${k.file} @keyframes ${k.name}: ${p}`))).toEqual([]);
  });
  it('runs no animation on a rule that paints a light, but the embers', () => {
    const lit = Sheets.rules().filter(r => /animation\s*:\s*(?!none)/.test(r.body) && !Sheets.embers.test(r.selector))
      .flatMap(r => Sheets.lit(r.body).map(l => `${r.file} ${r.selector}: ${l}`));
    expect(lit).toEqual([]);
  });
  it('reads a light where one is painted (the census is not blind)', () => {
    expect(Sheets.lit('background: radial-gradient(closest-side, rgba(236, 234, 230, .34), transparent)')).toHaveLength(1);
    expect(Sheets.lit('box-shadow: 0 0 8px 1px rgba(236, 234, 230, .6)')).toHaveLength(1);
    expect(Sheets.lit('box-shadow: 0 12px 32px rgba(0, 0, 0, .5), inset 0 0 0 5px rgba(236, 230, 217, .2)')).toEqual([]);
    expect(Sheets.lit('background: linear-gradient(180deg, rgba(24, 25, 30, .96), rgba(13, 14, 18, .97))')).toEqual([]);
  });
});

describe('no light behind the title, the stabs and creation', () => {
  it('lights nothing behind them: only the embers on darkness', () => {
    const lit = Sheets.rules().filter(r => Sheets.dark.test(r.selector) && !Sheets.embers.test(r.selector)
      && !Sheets.kept.test(r.selector)).flatMap(r => Sheets.backlit(r.body).map(l => `${r.file} ${r.selector}: ${l}`));
    expect(lit).toEqual([]);
  });
  it('reads a backlight where one is painted, and lets a dark scrim be', () => {
    expect(Sheets.backlit('background: radial-gradient(ellipse at 50% 115%, rgba(236, 230, 217, .05), transparent 70%)'))
      .toHaveLength(1);
    expect(Sheets.backlit('background: radial-gradient(ellipse, #1b2134 0, #07080c 100%)')).toHaveLength(1);
    expect(Sheets.backlit('background: radial-gradient(closest-side, rgba(7, 8, 12, .55), transparent)')).toEqual([]);
    expect(Sheets.backlit('box-shadow: 0 0 26px -6px rgba(236, 234, 230, .42)')).toHaveLength(1);
    expect(Sheets.backlit('box-shadow: inset 0 0 0 1px rgba(236, 230, 217, .14), 0 12px 32px rgba(0, 0, 0, .5)'))
      .toEqual([]);
  });
});

describe('nothing flashes or blinks a colour', () => {
  const frames = Sheets.keyframes(), runs = Sheets.runs();
  it('animates no atlas colour, nor any colour that is not neutral', () => {
    expect(frames.flatMap(k => Sheets.atlasIn(k.body).map(c => `${k.file} @keyframes ${k.name}: ${c}`))).toEqual([]);
  });
  it('repeats no animation that changes a colour', () => {
    const coloured = new Set(frames.filter(k => Sheets.changesColour(k.body)).map(k => k.name));
    expect(runs.filter(r => coloured.has(r.name) && r.times !== '1').map(r => `${r.file} ${r.selector}: ${r.name} ×${r.times}`))
      .toEqual([]);
  });
  it('repeats no animation on what draws an opportunity\'s mark', () => {
    expect(runs.filter(r => Sheets.marks.test(r.selector) && r.times !== '1'
      && !/flame|obs-/.test(r.selector)).map(r => `${r.file} ${r.selector}: ${r.name} ×${r.times}`)).toEqual([]);
  });
  it('reads the page\'s animations (the census is not empty)', () => {
    expect(frames.length).toBeGreaterThan(20);
    expect(runs.length).toBeGreaterThan(20);
  });
});

// The Spectrum's weather (the owner, 29 November, night: a storm come in, night overwhelming you) flashes nothing: no
// lightning, ever; a storm's force is in the dark, the rain and the sound. Drawn on the painting's own cells
// (ZxWeather), the storm and the night only step a cell's attributes down, and the screen as a whole is never lit
// from one tick to the next: its mean lightness moves by less than a hundredth a tick, and never rises above the
// painting's own by more than the rain's flecks.
describe('the Spectrum\'s weather flashes nothing', () => {
  it('never lights the screen from one tick to the next, in a storm by day or by night, or as night falls', () => {
    const base = Sheets.screen(), painted = Sheets.mean(ZxFilter.rgba(base)), jumps: string[] = [];
    const storm = { ...Atmospheres.none, rain: 1, storm: 1, wind: 1 };
    for (const [id, air] of [['day', { ...storm, dark: 1 }], ['night', { ...storm, dark: 4 }]] as const) {
      let last = Sheets.mean(ZxFilter.rgba(ZxWeather.draw(base, air, 0)));
      for (let t = 1; t < 250; t++) {
        const now = Sheets.mean(ZxFilter.rgba(ZxWeather.draw(base, air, t)));
        if (Math.abs(now - last) > 0.01 || now > painted + 0.03) { jumps.push(`${id} at ${t}: ${last.toFixed(3)} to ${now.toFixed(3)}`); }
        last = now;
      }
    }
    // Night falling, a tick of the engine's easing at a time: only ever darker.
    let shown = Atmospheres.none, last = painted;
    const night = { ...Atmospheres.none, dark: 3 };
    for (let t = 1; t < 25 * 20; t++) {
      shown = Atmospheres.toward(shown, night, 1 / 25);
      const now = Sheets.mean(ZxFilter.rgba(ZxWeather.draw(base, shown, 0)));
      if (now > last + 1e-9) { jumps.push(`night falling at ${t}: ${last.toFixed(3)} to ${now.toFixed(3)}`); }
      last = now;
    }
    expect(jumps).toEqual([]);
  });
  it('draws the Spectrum with no animation of its sheets: the weather is the canvas\'s, a tick at a time', () => {
    const zx = Sheets.all().filter(s => /spectrum\.css$/.test(s.file));
    expect(zx.length).toBe(1);
    expect(zx.flatMap(s => [...s.text.matchAll(/@keyframes|animation\s*:\s*(?!none)/g)].map(m => m[0]))).toEqual([]);
  });
});

// The Spectrum's embers (OR-4490) flash nothing: a spark keeps its BRIGHT for its whole life and its ink cools once,
// yellow to red, never back; it is drawn on its canvas a tick at a time, the sheet animating nothing (above).
describe('the Spectrum\'s embers flash nothing', () => {
  it('keeps each spark\'s BRIGHT for its life, its ink only cooling', () => {
    const grid = ZxGrids.of(1280, 800, 1), flips: string[] = [];
    let last = new Map<number, ReturnType<typeof ZxEmbers.at>[number]>();
    for (let t = 0; t < 400; t++) {
      const now = new Map(ZxEmbers.at(grid, t).map(s => [s.id, s]));
      for (const s of now.values()) {
        const was = last.get(s.id);
        if (!was || s.row !== was.row - 1) { continue; }
        if (was.bright !== s.bright || (was.ink === 'red' && s.ink === 'yellow')) { flips.push(`${s.id} at ${t}`); }
      }
      last = now;
    }
    expect(flips).toEqual([]);
  });
});
