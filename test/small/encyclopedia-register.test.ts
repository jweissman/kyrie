import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Folio } from '../../src/handbook/folio';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaManual } from '../../src/handbook/encyclopedia-manual';
import { EncyclopediaReading } from '../../src/handbook/encyclopedia-reading';
import type { Encyclopedia } from '../../src/handbook/encyclopedia';

// The encyclopedia in the game's one register (the owner, 27 November: "a UI that actually harmonizes well with
// itself (the change in tone for the encyclopedia is really galling)"; OR-1830): built beside the game, it is laid
// as the Book's pages are, in the game's own faces and its table's inks, and its words are in the paper's inks alone.
const foundations = readFileSync(join(import.meta.dir, '../../web/reader/foundations.css'), 'utf8');
const token = (name: string): string => new RegExp(`--${name}:\\s*([^;]+);`).exec(foundations)?.[1]?.trim() ?? '';

describe('the encyclopedia in the one register', () => {
  it('speaks in the game\'s two faces', () => {
    expect([Folio.faces.do, Folio.faces.told]).toEqual([token('do'), token('told')]);
    expect(EncyclopediaHtml.css + Folio.book).not.toMatch(/Jost|Futura|Avenir/);
  });
  it('writes on the table in the game\'s table inks', () => {
    const { ivory, dim, accent, edge } = Folio.table;
    expect([ivory, dim, accent, edge]).toEqual([token('ivory'), token('dim'), token('accent'), token('edge')]);
  });
  // Its words in the paper's inks; the rubric's red (OR-8507: the one colour the books ease) only on a page's name, a
  // section's head, its kicker, a rule's label and an initial.
  it('sets its words in the paper\'s inks, the rubric\'s red on its heads and initials alone', () => {
    const rules = [...EncyclopediaHtml.css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1]!.trim(), m[2]!] as const);
    const coloured = rules.flatMap(([sel, body]) => [...body.matchAll(/(?:^|[;\s])color:\s*([^;}]+)/g)]
      .map(m => [sel, m[1]!.trim()] as const));
    const inks = new Set(['var(--ink)', 'var(--dim)', 'var(--faint)', 'inherit']);
    const rubricated = new RegExp(['h1', 'h2', '\\.over, \\.label',
      '\\.entry \\.text:first-of-type::first-letter, \\.chapter-head :is\\(h1, \\.opening\\) \\+ \\.lede::first-letter',
      // A calling's feats under their rubricated head (the owner's OSR manual, 10 December).
      '\\.calling-page \\.feats-head'].map(x => `^${x}$`)
      .join('|'));
    expect(coloured.filter(([sel, c]) => !inks.has(c) && !(c === 'var(--rubric)' && rubricated.test(sel)))).toEqual([]);
    expect(EncyclopediaHtml.css).not.toMatch(/--link|Folio\.ink\.link|#6B2418/i);
  });
  // Set as an early manual (the owner, 21 December: "resurrect the two-column layout"; OR-9620): every listing, the
  // creatures' and the peoples' too, and an entry read alone in two hyphenated columns, ragged right as every page is
  // (OR-7500), one on a phone.
  it('sets its listings and an entry read alone in two hyphenated columns, one on a phone', () => {
    const css = EncyclopediaHtml.css, phone = css.slice(css.lastIndexOf('@media (max-width: 760px)'));
    const listed = '.entries > .spread, main.reading > article.entry';
    expect(css).toContain(`${listed} { columns: 2 19em;`);
    expect(phone).toContain(`${listed} { columns: 1; }`);
    expect(css).toMatch(/\.entries p, main\.reading p[^{]*\{[^}]*text-align: left; hyphens: auto;/);
    expect(EncyclopediaReading.script).toContain('main.className = \'reading\'');
  });
  // Each spread about a screen and a half, so that a long section is never two columns the length of all of it.
  it('sets a long listing in spreads, each balanced on its own, every entry once and in order', () => {
    const long = Array.from({ length: 80 }, (_, i) => ({ id: `species:x${i}`, title: `X${i}`, status: 'kyr' as const,
      text: ['A'.repeat(600)], painting: 'monsters/x' }));
    const spreads = EncyclopediaManual.spreads(long);
    expect(spreads.length).toBeGreaterThan(10);
    expect(spreads.flat().map(e => e.id)).toEqual(long.map(e => e.id));
    expect(EncyclopediaManual.spreads([{ id: 'x', title: 'X', status: 'kyr', text: ['A'.repeat(20000)] }])).toHaveLength(1);
  });
  // A spread holding one too long to balance beside another runs on into the next column; another keeps each whole.
  it('runs a spread holding an entry too long for a column on into the next, and keeps the rest whole', () => {
    const long = { id: 'species:long', title: 'Long', status: 'kyr' as const, text: ['A'.repeat(3000)] };
    const short = (i: number) => ({ id: `species:short${i}`, title: `Short ${i}`, status: 'kyr' as const, text: ['Short.'] });
    const sections = [{ id: 'x', title: 'X', entries: [long] }, { id: 'y', title: 'Y', entries: [short(1), short(2)] },
      { id: 'z', title: 'Z', entries: [short(3)] }];
    const chapter = { id: 'creatures', title: 'Creatures', lede: [], sections };
    const book = { chapters: [chapter], where: () => new Map() };
    const html = new EncyclopediaHtml(book as unknown as Encyclopedia).chapter(chapter as never);
    expect(html).toMatch(/<div class="spread runs"><article class="item entry creature-entry" id="species-long">/);
    expect(html).toMatch(/<div class="spread"><article class="item entry creature-entry" id="species-short1">/);
    expect(html).toMatch(/<div class="spread"><article class="item entry creature-entry" id="species-short3">/);
    expect(EncyclopediaHtml.css).toContain('.entries .spread.runs > .entry { break-inside: auto; }');
  });
  it('lays its head and its pages on the one paper, the plates\' keys before them', () => {
    const book = { chapters: [{ id: 'peoples', title: 'Peoples', lede: [], sections: [] }], where: () => new Map() };
    const page = new EncyclopediaHtml(book as unknown as Encyclopedia).page('A page', '<main></main>', 'peoples');
    expect(page).toMatch(/<body><svg class="keys"[^>]*>.*?<\/svg><header class="head">/s);
    expect(page).toMatch(/<header class="head">.*<nav class="sheets"[^>]*>.*<\/header>/s);
    expect(page).toContain('</header><div class="leaf"><div class="folio">');
    expect(page).toContain('<a class="sheet-key" href="peoples.html" aria-current="page">Peoples</a>');
  });
});
