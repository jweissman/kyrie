import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, VocabularyContext, type Module } from 'kyr-lang';

// An act's place (OR-2601;
// packages/kyr-lang/doc/design/direction-2026-11-29-mercy.md (archived: docs-prune-2026-12-28), "The act's place"):
// `Action lift
// "Lift" at weir` is the Action form's commonest guard said once. The parser lowers it to the four conditions an author
// had written out (able(actor), company(actor), at(actor, site), at(actor, weir)) before the act's own Requires, nested
// as a written conjunction is, so that the act is the act it was; with no parameters written, the act's are (actor:
// group, site: place). The corpus wrote the four out 1,333 times; each now says its place (every module the same as it
// was, apart from where its names were written: the commit's proof), and none is written out again.
const read = (body: string): Module => ModuleParser.parseWithin(VocabularyContext.none,
  `Module m "m" {\n  Place weir "the weir" is room.\n  Relation lifted(group).\n${body}\n}`);
const refused = (body: string) => { try { read(body); return ''; } catch (e) { return (e as Error).message; } };
// A module as play reads it: without where its names were written.
const played = (m: Module): Module => { const kept = structuredClone(m); delete kept.sites; return kept; };
const four = 'able(actor) and company(actor) and at(actor, site) and at(actor, weir)';
class Corpus {
  static files(dir: string): string[] {
    return readdirSync(dir).flatMap(f => statSync(join(dir, f)).isDirectory() ? this.files(join(dir, f))
      : /\.kyrt?$/.test(f) ? [join(dir, f)] : []);
  }
}
describe('an act at a place', () => {
  it('is the act its guard written out makes', () => {
    expect(played(read(`  Action lift "Lift" at weir {\n    Requires not lifted(actor).\n    Time 1 hours.\n  }`)))
      .toEqual(played(read(`  Action lift(actor: group, site: place) "Lift" {\n    Requires ${four} and not `
        + 'lifted(actor).\n    Time 1 hours.\n  }')));
    // With no Requires of its own, it requires the four.
    expect(played(read('  Action rest "Rest" at weir { Time 1 hours. }')))
      .toEqual(played(read(`  Action rest(actor: group, site: place) "Rest" { Time 1 hours. Requires ${four}. }`)));
  });
  it('keeps its parameters where they are written, in their order', () => {
    const head = '  Action show(actor: group, m: member, site: place) "Show"';
    const act = read(`${head} at weir { }`).actions[0]!, written = read(`${head} { Requires ${four}. }`).actions[0]!;
    expect([act.parameters!.map(p => p.name), act.requires]).toEqual([['actor', 'm', 'site'], written.requires]);
  });
  it('is refused, at its line, where it is not the company\'s where it stands', () => {
    expect([refused('  Action x(actor: group) "X" at weir { }'),
      refused('  Action x(actor: member, site: place) "X" at weir { }')]).toEqual([
      'Line 4, col 3: Action x at weir: an act at a place is the company\'s where it stands, and wants the parameters '
        + 'site: place',
      'Line 4, col 3: Action x at weir: an act at a place is the company\'s where it stands, and wants the parameters '
        + 'actor: group']);
  });
  it('is how the corpus says it: no act writes the four out', () => {
    const long = new RegExp(['Requires', 'able\\(actor\\)', 'and', 'company\\(actor\\)', 'and',
      'at\\(actor,\\s*site\\)', 'and', 'at\\(actor,\\s*[\\w{}]+\\)'].join('\\s+'));
    const root = join(import.meta.dir, '../../data');
    const files = Corpus.files(root), texts = files.map(f => readFileSync(f, 'utf8'));
    expect(files.filter((_, i) => long.test(texts[i]!)).map(f => f.slice(root.length + 1))).toEqual([]);
    // The templates' acts too (data/generation, data/origins: *.kyrt), their names and places filled where written;
    // with someone or before them there too (OR-6503, OR-8662).
    const placed = /^\s*Action [\w{}]+(\([^)]*\))? "(?:[^"\\]|\\.)*" at [\w{}]+(?: (?:with|before) [\w{}]+)? \{/gm;
    expect(texts.reduce((n, t) => n + [...t.matchAll(placed)].length, 0))
      .toBeGreaterThanOrEqual(1333 + 58);
  });
});
