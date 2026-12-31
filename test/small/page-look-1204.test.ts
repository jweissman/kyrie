import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// The external critique of 3 December, as the lead triaged it (OR-7500..OR-7507), held where a rule can be read from
// the page's sources: body text set ragged, never justified (rivers), with a reading measure; creation asks with the
// book's own rows, never a browser's dropdown, and its one written field is a ledger line; the leave and the folio's
// rows have a ground and an edge; the rail's glyphs are thick enough to read; the sign's rows stand on the night.
const reader = join(import.meta.dir, '../../web/reader');
const handbook = join(import.meta.dir, '../../src/handbook');
const files = (dir: string, ext: RegExp): string[] => readdirSync(dir, { recursive: true }).map(String)
  .filter(f => ext.test(f)).map(f => join(dir, f));
const read = (f: string) => readFileSync(f, 'utf8');

describe('the page\'s look (OR-7500..7507)', () => {
  it('justifies no text, on the page, in the books or the encyclopedia', () => {
    const justified = [...files(reader, /\.(css|tsx?)$/), ...files(handbook, /\.ts$/)]
      .filter(f => /text-align\s*:\s*justify|textAlign\s*:\s*['"]justify|text-justify/.test(read(f)));
    expect(justified).toEqual([]);
  });
  it('sets what is read on the parchment to a measure of 75 characters at most', () => {
    const folio = read(join(reader, 'folio.css'));
    const measures = [...folio.matchAll(/max-width:\s*(\d+)ch/g)].map(m => Number(m[1]));
    expect(measures.length).toBeGreaterThan(0);
    expect(measures.every(n => n >= 45 && n <= 75)).toBe(true);
  });
  it('asks nothing in creation by a native dropdown, and writes a name on a ledger line', () => {
    const creation = [...files(join(reader, 'creation'), /\.tsx$/)];
    expect(creation.filter(f => /<select\b/.test(read(f)))).toEqual([]);
    const inputs = creation.flatMap(f => [...read(f).matchAll(/<input\b[^>]*>/g)].map(m => `${f}: ${m[0]}`));
    expect(inputs.every(i => /hidden|data-field="name"/.test(i))).toBe(true);
    expect(read(join(reader, 'creation.css'))).toMatch(/\.composed-write > input \{[^}]*border-bottom/);
  });
  it('gives the leave a mark on its edge as every row has, and the folio\'s rows a ground and an edge', () => {
    const row = read(join(reader, 'row.css'));
    // (The leave had an edge of its own while no row of a talk had a mark: OR-13765.)
    expect(row).not.toContain('.talk .leave');
    expect(read(join(reader, 'talk.css'))).not.toMatch(/row-mark[^{]*\{ display: none/);
    // On the glass since OR-8148: the row's own ground and an edge, as on every page.
    const folio = new RegExp('\\[data-theme="folio"\\] \\.choice-row\\.choice-row[^{]*\\{[^}]*'
      + 'background-color: var\\(--choice-ground\\); box-shadow: inset');
    expect(row).toMatch(folio);
  });
  it('draws the rail\'s glyphs at a stroke of 2', () => {
    expect(read(join(reader, 'rest.css'))).toMatch(/\.rail-mark \.rail-glyph \{[^}]*stroke-width: 2;/);
  });
  it('stands the sign\'s rows on the night, opaque, never a glow', () => {
    const rule = read(join(reader, 'creation.css')).match(/--sign-night: (#[0-9A-F]{6})/);
    expect(rule?.[1]).toBeDefined();
    expect(read(join(reader, 'creation.css'))).not.toMatch(/data-page="sign"\][^{]*\{[^}]*(glow|blur\()/);
  });
});
