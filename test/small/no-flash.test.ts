import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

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
