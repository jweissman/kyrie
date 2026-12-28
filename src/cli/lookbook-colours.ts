import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SiteBuild } from './site-build';
import { Colour } from '../../web/lookbook/colour';
import type { ColourFacts, Shown, Token, TokenGroup, Use } from '../../web/lookbook/colours-page';

// The page's colours as its sheets have them (OR-11375): every token of foundations.css that is a colour, under the
// words the sheet says it by; those another sheet keeps for itself; and the colours written out by hand, each with
// where it is used. Read from the sheets each time the lookbook is made, so that the sheet of colours cannot fall
// behind them.
interface Rule { sheet: string; selector: string; own: [property: string, value: string][] }
export class LookbookColours {
  static readonly foundations = 'foundations.css';
  private static readonly literal = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([\d][^)]*\)/gi;
  static facts(): ColourFacts {
    const sheets = ['reader', 'compositions'].flatMap(of => readdirSync(join(SiteBuild.root, 'web', of))
      .filter(f => f.endsWith('.css')).toSorted()
      .map(f => [f, readFileSync(join(SiteBuild.root, 'web', of, f), 'utf8')] as const));
    const rules = sheets.flatMap(([sheet, css]) => LookbookColours.rules(sheet, css));
    const uses = LookbookColours.uses(rules), css = new Map(sheets).get(LookbookColours.foundations)!;
    const groups = LookbookColours.groups(css, uses), known = new Set(groups.flatMap(g => g.tokens.map(t => t.name)));
    return { commit: SiteBuild.commit(), light: LookbookColours.light(rules), groups,
      others: LookbookColours.others(rules, known, uses),
      written: sheets.map(([sheet, text]) => ({ sheet, colours: LookbookColours.written(text) }))
        .filter(s => s.colours.length) };
  }
  // How much of its colour's strength a row's mark is drawn at: the row's own rule for it, whatever its state.
  private static light(rules: readonly Rule[]): number {
    const own = rules.find(r => r.sheet === 'row.css' && /\.choice-row\.choice-row > \.row-mark$/.test(r.selector)
      && r.own.some(([name]) => name === 'opacity'));
    const said = Number(own?.own.find(([name]) => name === 'opacity')?.[1]);
    if (!(said > 0)) { throw new Error('row.css no longer says how strongly a row draws its mark'); }
    return said;
  }
  static rules(sheet: string, css: string): Rule[] {
    return [...css.replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ sheet,
      selector: selector!.replace(/\s+/g, ' ').trim(), own: body!.split(/;(?![^(]*\))/).flatMap(d => {
        const i = d.indexOf(':');
        return i < 0 ? [] : [[d.slice(0, i).trim(), d.slice(i + 1).replace(/\s+/g, ' ').trim()] as [string, string]];
      }) }));
  }
  // Where each token is used, and by what: a rule's property, or another token.
  private static uses(rules: readonly Rule[]): Map<string, Use[]> {
    const out = new Map<string, Use[]>();
    for (const { sheet, selector, own } of rules) {
      for (const [property, value] of own) {
        for (const name of new Set([...value.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]!))) {
          out.set(name, [...out.get(name) ?? [], { sheet, selector, property }]);
        }
      }
    }
    return out;
  }
  // What a token is drawn as, by most of its uses: a word's ink, what stands behind, an edge, a glow, or a mark.
  static shown(uses: readonly Use[], value: string): Shown {
    const by = LookbookColours.drawnBy.map(([shown, of]) => ({ shown,
      n: uses.filter(u => of.test(u.property)).length }));
    const most = by.reduce((m, b) => b.n > m.n ? b : m);
    if (most.n) { return most.shown; }
    return /gradient/.test(value) ? 'ground' : /solid/.test(value) ? 'line' : /px/.test(value) ? 'glow' : 'mark';
  }
  private static readonly drawnBy: [Shown, RegExp][] = [['ink', /^color$/], ['ground', /^(background|fill$)/],
    ['line', /^(border|outline|stroke)/], ['glow', /shadow|filter/], ['mark', /^accent-color$|^--(tone|prism|row)/]];
  private static token(name: string, value: string, uses: Map<string, Use[]>): Token {
    const of = uses.get(name) ?? [], alias = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
    return { name, value, shown: LookbookColours.shown(of, value), uses: of, ...alias ? { alias } : {} };
  }
  // The tokens of the foundations in the sheet's order, those under one comment together, said by its words.
  static groups(css: string, uses: Map<string, Use[]>): TokenGroup[] {
    // Each of its blocks of tokens (the first, and those brought home to it: OR-13288), one after another.
    const root = [...css.matchAll(/\n:root \{\n([^]*?)\n\}/g)].map(m => m[1]!).join('\n'), out: TokenGroup[] = [];
    const known = new Set<string>();
    for (const [, said, name, value] of root.matchAll(/\/\*([^]*?)\*\/|(--[\w-]+):\s*([^;]+);/g)) {
      if (said) { out.push({ says: said.replace(/\s+/g, ' ').trim(), tokens: [] }); continue; }
      const of = value!.replace(/\s+/g, ' ').trim();
      const coloured = !!of.match(LookbookColours.literal)
        || [...of.matchAll(/var\((--[\w-]+)/g)].some(m => known.has(m[1]!));
      if (coloured) { known.add(name!); out.at(-1)?.tokens.push(LookbookColours.token(name!, of, uses)); }
    }
    return out.filter(g => g.tokens.length);
  }
  private static others(rules: readonly Rule[], known: ReadonlySet<string>, uses: Map<string, Use[]>):
    ColourFacts['others'] {
    const sheets = Map.groupBy(rules.filter(r => r.sheet !== LookbookColours.foundations), r => r.sheet);
    return [...sheets].map(([sheet, of]) => ({ sheet, tokens: [...new Map(of.flatMap(r => r.own)
      .filter(([name, value]) => name.startsWith('--') && !known.has(name) && Colour.read(value)).map(d => [d.join(), d]))
      .values()].map(([name, value]) => LookbookColours.token(name, value, uses)) })).filter(s => s.tokens.length);
  }
  // The colours a sheet writes out by hand, outside any token, the commonest first.
  private static written(css: string): { text: string; uses: number }[] {
    const all = LookbookColours.rules('', css).flatMap(r => r.own).filter(([name]) => !name.startsWith('--'))
      .flatMap(([, value]) => value.match(LookbookColours.literal) ?? []).map(c => c.toLowerCase().replace(/\s+/g, ' '));
    return [...Map.groupBy(all, c => c)].map(([text, of]) => ({ text, uses: of.length }))
      .toSorted((a, b) => b.uses - a.uses);
  }
}
