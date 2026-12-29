import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// The design system's mechanically enforceable rules, read from the reader's stylesheets alone (Mission 21's aesthetic
// investigation, design-system.md §Constraints): no browser, no world, a few milliseconds. Each rule names the
// exceptions the tree holds today; the list may shrink and never grow, so a new page cannot add to the debt.
interface Rule { file: string; selector: string; body: string }
interface Declared { file: string; name: string; value: string }
class Sheets {
  static readonly dir = join(import.meta.dir, '../web/reader');
  static rules(): Rule[] {
    return readdirSync(Sheets.dir).filter(f => f.endsWith('.css')).flatMap(file => {
      const text = readFileSync(join(Sheets.dir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      // Innermost rules only (a media block's rules are innermost too): selector { declarations }.
      return [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ file, selector: m[1]!.trim().replace(/\s+/g, ' '),
        body: m[2]! }));
    });
  }
  // The custom properties that are gold, by name or by being defined as one (--blue: var(--gold) is gold); one bound to
  // gold only on the aim's own tone (a row whose mark is the followed step's: IG-15) is the aim's.
  static golds(rules: Rule[]): Set<string> {
    const gold = new Set(['--gold', '--gold-glow', '--gold-line']);
    for (let grew = true; grew;) {
      grew = false;
      for (const r of rules) {
        for (const m of r.body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) {
          if (!gold.has(m[1]!) && [...gold].some(g => m[2]!.includes(`var(${g})`)) && !/tone-gold/.test(r.selector)) {
            gold.add(m[1]!); grew = true;
          }
        }
      }
    }
    return gold;
  }
  // Every declaration of the sheets, a rule's own: its sheet, its property and its value on one line.
  static declared(rules: Rule[]): Declared[] {
    return rules.flatMap(r => r.body.split(/;(?![^(]*\))/).flatMap(d => {
      const at = d.indexOf(':');
      return at < 0 ? [] : [{ file: r.file, name: d.slice(0, at).trim(), value: d.slice(at + 1).replace(/\s+/g, ' ').trim() }];
    }));
  }
  // The widths and heights the sheets' media queries turn at, each once.
  static turns(): Set<string> {
    return new Set(readdirSync(Sheets.dir).filter(f => f.endsWith('.css')).flatMap(f =>
      [...readFileSync(join(Sheets.dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@media[^{]*\{/g)]
        .flatMap(m => [...m[0].matchAll(/(?:min|max)-(?:width|height):\s*(\d+)px/g)].map(x => x[1]!))));
  }
  // Every custom property a script of the page or the engine names: one set as the page runs (a card's lean, a
  // column's cut line) is defined by no sheet, and a token read through the page's own style is read by no sheet.
  static scripted(): Set<string> {
    const root = join(import.meta.dir, '..');
    return new Set([...new Glob('{web,src}/**/*.{ts,tsx}').scanSync(root)]
      .flatMap(f => readFileSync(join(root, f), 'utf8').match(/--[a-z][\w-]*/g) ?? []));
  }
  // The tokens the tool pages' sheets read (the lookbook's, the compositions'): a role only they set words in is read.
  static elsewhere(): Set<string> {
    return new Set(['lookbook/lookbook.css', 'compositions/compositions.css'].flatMap(f =>
      [...readFileSync(join(Sheets.dir, '..', f), 'utf8').matchAll(/var\((--[\w-]+)/g)].map(m => m[1]!)));
  }
}

describe('the design system, held by the stylesheets', () => {
  const rules = Sheets.rules();
  // Gold is the followed undertaking's and nothing else's (the owner, amendment 6 C and 11 November's atlas): a rule
  // may paint with gold only where its selector says it is the aim's (aimed, followed, led for the aim, the step it
  // continues by, the gold tone). The rest are listed, each a debt to retire: ten on 12 November, five on 28 December.
  const aims = /\.aim\b|aimed|-aim\b|\.aims\b|follow|\.led\b|continues|tone-gold|gild|\.bound\b/;
  // And the entry's ceremonial gold, there alone (the owner, 14 November, TO-01: "ceremonial gold as an entry-point
  // emphasis, while preserving the stricter semantic meaning of gold for followed undertakings once we're inside"): the
  // title's ways in, its sky and its embers (IG-14), and creation's focus mark and its Continue.
  const entry = /\.way-in|\.title-sky|\.motes|\.creation \.card|\.creation-go/;
  const known = new Set([
    'foundations.css .cornered::after', 'frame.css .frame::after',
    'reader.css .fields input:focus, .fields select:focus', 'reader.css .campaign-sheet .card.recommended',
    'reader.css .character .gauge .bar i.mana',
  ]);
  it('paints gold only where the aim is', () => {
    const gold = Sheets.golds(rules), uses = (body: string) => body.split(';').some(d => !/^\s*--/.test(d)
      && [...gold].some(g => d.includes(`var(${g})`)));
    const found = rules.filter(r => uses(r.body) && !aims.test(r.selector) && !entry.test(r.selector))
      .map(r => `${r.file} ${r.selector}`);
    const fresh = found.filter(f => !known.has(f));
    expect(fresh).toEqual([]);
    // A debt paid leaves the list: one kept past its rule would let the same rule paint gold again unseen.
    expect([...known].filter(k => !found.includes(k))).toEqual([]);
  });
  // The type scale (foundations.css, design-system.md): sizes come from roles. 38 literal sizes stood in the sheets on
  // 12 November beside ten tokens; the number may only fall. The design system's own sheet is held apart, and tighter.
  it('keeps the literal type sizes from growing, and none in the design system’s own sheet', () => {
    const sizes = new Set(rules.filter(r => r.file !== 'look.css')
      .flatMap(r => [...r.body.matchAll(/font(?:-size)?\s*:[^;]*?(\d+(?:\.\d+)?)px/g)].map(m => m[1])));
    expect(sizes.size).toBeLessThanOrEqual(38);
    const own = rules.filter(r => r.file === 'look.css' && !r.selector.startsWith(':root {') && r.selector !== ':root')
      .filter(r => /font(?:-size)?\s*:[^;]*\d+(\.\d+)?px/.test(r.body)).map(r => r.selector);
    expect(own.length).toBeLessThanOrEqual(LOOK_FONT_LITERALS);
  });
  // Capitals are spaced by one tracking each; the sheets used twenty values on 12 November. The number may only fall.
  it('keeps the letter-spacing values from growing', () => {
    const tracks = new Set(rules.flatMap(r => [...r.body.matchAll(/letter-spacing\s*:\s*([.\d]+em)/g)].map(m => m[1])));
    expect(tracks.size).toBeLessThanOrEqual(20);
  });
  // The census of 28 December (doc/reviews/2026-12-28-ui-foundations.md): the three ratchets above count the values
  // in use, and a page could still set every word by hand so long as it chose a size already written somewhere. These
  // count the declarations. Each number is the tree's on that day; each may only fall, and is lowered in the commit
  // that moves a sheet onto the tokens.
  const declared = Sheets.declared(rules), token = /^(var\(--[\w-]+\)|inherit)$/;
  it('keeps the words set by hand from growing: a font or a size that names no role', () => {
    const byHand = declared.filter(d => (d.name === 'font' || d.name === 'font-size') && !token.test(d.value));
    expect(byHand.length).toBeLessThanOrEqual(FONTS_BY_HAND);
  });
  it('keeps the colours written out from growing: a literal outside a token’s own definition', () => {
    const written = declared.filter(d => !d.name.startsWith('--'))
      .flatMap(d => d.value.replace(/url\([^)]*\)/g, '').match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/gi) ?? []);
    expect(written.length).toBeLessThanOrEqual(COLOURS_WRITTEN);
  });
  // Shape, the dark about a word, and the keys' ring, each a short scale of the foundations' (DR-535; the census had
  // found twenty corners, twenty text shadows and eight rings). A corner is square, round, inherited or a step of the
  // scale; a shadow under a word is none, a halo, or one of the few kept by name below; a ring is the one ring.
  it('writes no corner of its own: every radius is square, round or a step of the scale', () => {
    // (Or a step less a hairline: a leaf set inside a face, its corner the face's within its edge.)
    const step = /^(0|50%|inherit|var\(--radius(-\w+)?\)( (0|var\(--radius\)))*|calc\(var\(--radius-row\) - 1px\))$/;
    const own = declared.filter(d => d.name === 'border-radius' && !step.test(d.value.trim()));
    expect(own.map(d => d.value)).toEqual([]);
  });
  it('sets the dark about a word by a halo, and writes out no more than the shadows kept', () => {
    const halo = /^(none|var\(--halo(-wide|-soft)?\))$/;
    const own = declared.filter(d => d.name === 'text-shadow' && !halo.test(d.value.trim()));
    expect(own.length).toBeLessThanOrEqual(SHADOWS_WRITTEN);
  });
  it('rings where the keys stand with the one ring', () => {
    const rings = rules.filter(r => /:focus-visible/.test(r.selector) && !/:hover/.test(r.selector))
      .flatMap(r => [...r.body.matchAll(/(?:^|[;\s])outline\s*:\s*([^;]+)/g)].map(m => m[1]!.trim()))
      .filter(v => v !== 'none' && v !== '0');
    expect([...new Set(rings)]).toEqual(['var(--focus)']);
  });
  it('keeps the widths a page turns at from growing', () => {
    expect(Sheets.turns().size).toBeLessThanOrEqual(TURNS);
  });
  // A token read with nothing to fall back on is defined by a sheet or set by a script: read and never set, its
  // whole declaration is dropped as the page is drawn, and nothing says so. One stands today (the encyclopedia's
  // overlay names a table the folio no longer has, and the folio's own rule covers it wherever the theme is set).
  it('reads no token that nothing defines', () => {
    const defined = new Set([...declared.filter(d => d.name.startsWith('--')).map(d => d.name),
      ...readdirSync(Sheets.dir).filter(f => f.endsWith('.css')).flatMap(f =>
        [...readFileSync(join(Sheets.dir, f), 'utf8').matchAll(/@property\s+(--[\w-]+)/g)].map(m => m[1]!))]);
    const scripted = Sheets.scripted();
    const bare = new Set(declared.flatMap(d => [...d.value.matchAll(/var\((--[\w-]+)\s*\)/g)].map(m => m[1]!)));
    expect([...bare].filter(n => !defined.has(n) && !scripted.has(n))).toEqual(['--folio-table']);
  });
  // The foundations name nothing that is used nowhere (OR-13350): a token no sheet reads and no script names is a
  // promise the page does not keep, and the next page to need its role writes the value out again. Twenty were idle
  // on 28 December and were taken out; none is added.
  it('names no token in the foundations that nothing reads', () => {
    const read = new Set([...declared.flatMap(d => [...d.value.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]!)),
      ...Sheets.elsewhere(), ...Sheets.scripted()]);
    const idle = [...new Set(declared.filter(d => d.file === 'foundations.css' && d.name.startsWith('--'))
      .map(d => d.name))].filter(n => !read.has(n));
    expect(idle).toEqual([]);
  });
  // One home (OR-13350): a token of the whole page is set in the foundations, and what a size asks of it in the scale;
  // no other sheet sets one on the root, and the type's roles are one list under one prefix (--type-*).
  it('sets the page’s tokens in the foundations alone, the type’s roles under one prefix', () => {
    const rooted = rules.filter(r => /^(:root|html)$/.test(r.selector) && /(^|;)\s*--[\w-]+\s*:/.test(r.body));
    expect([...new Set(rooted.map(r => r.file))].sort()).toEqual(['foundations.css', 'scale.css']);
    const older = declared.filter(d => /^--t-[a-z]/.test(d.name) || /var\(--t-[a-z]/.test(d.value));
    expect(older.map(d => `${d.file} ${d.name}`)).toEqual([]);
    const roles = new Set(declared.filter(d => d.file === 'foundations.css' && d.name.startsWith('--type-'))
      .map(d => d.name));
    expect(roles.size).toBe(15);
  });
});
// The design system's prototype sheet still sets a few sizes by hand (a lens tab's glyph, an unfolded act, a phone's
// foe name); each is a role the token list has yet to name. May only fall.
const LOOK_FONT_LITERALS = 5;
// The declarations that set a word's face or size by hand, the colours written out and the widths the media queries
// turn at, as the census of 28 December counted them.
const FONTS_BY_HAND = 607, COLOURS_WRITTEN = 341, TURNS = 26;
// The shadows under a word still written out: the place's name ringed in the ground, and a title's pale light.
const SHADOWS_WRITTEN = 2;
