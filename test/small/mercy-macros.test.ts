import { SavedDeclarations } from '../../src/campaign/saved-declarations';
import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MercyMacros, ModuleParser, VocabularyContext, type Module } from 'kyr-lang';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';

// Mercy's macros (OR-2461's second proving case;
// packages/kyr-lang/doc/design/direction-2026-11-29-mercy.md (archived: docs-prune-2026-12-28)): a shape
// of World Kyr written once with typed holes, used by name (`Use … as <id>.`), expanded into World's declarations as
// the module is made, each traced to its use. Proved on a fragment and the kernel's empty vocabulary: a use makes
// exactly the module its rule written out makes (its names and spans the use's, a record of the expansion beside it),
// each argument is checked against its hole at the use's line, and a macro's body is checked where it is defined. The
// fantasy rules' calling voices (data/rules/voices.mercy) are its case in the corpus: 134 of the 155 voices the
// adventures wrote out, each read the same module as before (the commit's proof), and no voice of their shape is
// written out again.
const library = MercyMacros.library(`
// A test's macros.
Macro voice(place: place, calling: callingkind, words: string, also: Predicate?, lesson: fact?) {
  Rule $ at place when memberOf(?m, party) and hasCalling(?m, calling) and awake(?m) and at(party, place)[ and also]
    once says words[ teaches lesson] { }
}
Macro pair(place: place, words: string) {
  Rule $ at place when at(party, place) { Assert $seen(party). }
  Relation $seen(group). Observe $look at place when $seen(party) words.
}`, 'test.mercy');
const context = () => VocabularyContext.none.withMacros(library);
const read = (body: string): Module => ModuleParser.parseWithin(context(), `Module m "m" {\n${body}\n}`);
const refused = (body: string) => { try { read(body); return ''; } catch (e) { return (e as Error).message; } };
class Modules {
  // A module as play reads it: without where its names were written, or the records of its expansions.
  static played(m: Module): Module {
    const kept = structuredClone(m);
    delete kept.sites;
    kept.semantic = (kept.semantic ?? []).filter(r => r.kind !== 'expansion');
    if (!kept.semantic.length) { delete kept.semantic; }
    return kept;
  }
}
const written = `  Rule ward at cinder_ward when memberOf(?m, party) and hasCalling(?m, calling_ranger) and awake(?m)
    and at(party, cinder_ward) and day(clock) >= 7 once says "{?m} licks a finger." teaches drawing { }`;
const used = `  Use voice(cinder_ward, calling_ranger, also: day(clock) >= 7, lesson: drawing,
    "{?m} licks a finger.") as ward.`;
describe('a macro of Mercy, used in World', () => {
  it('can trace a saved expansion without the original library', () => {
    const m = read(used);
    const saved = JSON.parse(JSON.stringify(new SavedDeclarations().of(m)));
    expect(saved.semantic).toBeUndefined();
    expect(new SavedDeclarations().read(saved).semantic).toEqual(m.semantic);
  });
  it('makes the module its shape written out makes', () => {
    expect(Modules.played(read(used))).toEqual(Modules.played(read(written)));
    const plain = read('  Use voice(yard, calling_cleric, "{?m} kneels.") as kneel.').rules![0]!;
    expect([plain.id, plain.say]).toEqual(['kneel', '{?m} kneels.']);
    expect(JSON.stringify(plain.when)).not.toContain('"day"');
  });
  it('is traced to its use: its names declared at the use, a record of what filled it', () => {
    const m = read(`  Relation drawing_known(group).\n${used}`);
    const span = m.sites!.spans[m.sites!.declared.find(d => d.name === 'ward')!.span]!;
    expect([span.field, span.line, span.column]).toEqual(['use', 3, 3]);
    expect(m.sites!.declared.filter(d => d.span === m.sites!.spans.indexOf(span)).map(d => [d.name, d.lowered]))
      .toEqual([['ward_once', true], ['ward', true]]);
    const record = m.semantic!.find(r => r.kind === 'expansion')!;
    expect([record.id, record.words, record.span, record.provenance, record.lowered.rules, record.participants])
      .toEqual(['expansion:ward', 'voice', { line: 3, column: 3 },
        { generator: 'Macro voice', construct: 'test.mercy:3' }, ['ward'],
        [{ role: 'place', id: 'cinder_ward' }, { role: 'calling', id: 'calling_ranger' },
          { role: 'lesson', id: 'drawing' }]]);
  });
  it('names what it declares from the use, so two uses never share a name', () => {
    const m = read('  Use pair(gate, "Someone was here.") as a.\n  Use pair(yard, "The yard.") as b.');
    expect(m.relations.map(r => r.name)).toEqual(['a_seen', 'b_seen']);
    expect(m.observations!.map(o => [o.id, o.text])).toEqual([['a_look', 'Someone was here.'], ['b_look', 'The yard.']]);
  });
  it('checks each argument against its hole, at the use\'s line', () => {
    expect([
      refused('  Use voices(yard, calling_cleric, "x") as a.'),
      refused('  Use voice(yard, calling_cleric, day(clock) >= 7) as a.'),
      refused('  Use voice(yard, "x", calling_cleric) as a.'),
      refused('  Use voice(yard, calling_cleric) as a.'),
      refused('  Use voice(yard, calling_cleric, "x", why: true) as a.'),
      refused('  Use voice(calling_cleric, "x", place: gate, place: yard) as a.'),
      refused('  Use pair(gate, "x", "y") as a.'),
      refused('  Use pair(gate, "x") as a.\n  Use pair(yard, "y") as a.'),
    ]).toEqual([
      'Line 2, col 3: Use of voices: no macro voices (test.mercy defines voice, pair)',
      'Line 2, col 3: Use of voice: words wants words, not day(clock) >= 7',
      'Line 2, col 3: Use of voice: calling wants a name (callingkind), not "x"',
      'Line 2, col 3: Use of voice: words not given',
      'Line 2, col 3: Use of voice: no hole why',
      'Line 2, col 3: Use of voice: place is given twice',
      'Line 2, col 3: Use of pair: more than its 2 holes',
      'Line 3, col 3: Duplicate use a',
    ]);
    const none = () => ModuleParser.parseWithin(VocabularyContext.none, 'Module m "m" {\n  Use pair(gate, "x") as a.\n}');
    expect(none).toThrow('Line 2, col 3: Use of pair: no macro is known to this reading (the setting gives them)');
  });
  it('checks a macro where it is defined', () => {
    const defined = (text: string) => { try { MercyMacros.library(text, 'bad.mercy').names(); return ''; } catch (e) {
      return (e as Error).message.split('\n')[0]!; } };
    expect([
      defined('Macro a(p: place) { Rule $ at p when { } }'),
      defined('Macro a(p: place) { Rule $ at p when true[ and p] { } }'),
      defined('Macro a(p: place, p: place) { Rule $ at p when true { } }'),
      defined('Macro a(p: place) { Rule $ at p when true { } }\nMacro a(p: place) { Rule $ at p when true { } }'),
    ]).toEqual([
      expect.stringContaining('bad.mercy:1: macro a: its expansion is not World Kyr (macro a, bad.mercy:1): Line 2'),
      'bad.mercy:1: macro a: [ and p] names no optional hole',
      'bad.mercy:1: macro a names a hole twice',
      'bad.mercy:2: macro a is defined twice',
    ]);
  });
});
describe('the calling voices, written once', () => {
  const files: string[] = [];
  const walk = (dir: string) => { for (const e of readdirSync(dir)) {
    const p = join(dir, e); if (statSync(p).isDirectory()) { walk(p); } else if (p.endsWith('.kyr')) { files.push(p); } } };
  walk(join(import.meta.dir, '../../data'));
  const texts = files.map(f => readFileSync(f, 'utf8'));
  it('are the fantasy rules\' macros, each checked', () => {
    expect(CanonVocabulary.macros.names()).toEqual(['voice', 'voice_kept']);
  });
  it('are used where the adventures wrote them, and none of their shape is written out again', () => {
    const uses = texts.join('\n').match(/^\s*Use voice(_kept)?\(/gm) ?? [];
    // The shape either macro writes: a voice at a place, said once or latched by what it asserts (the codemod's).
    const shape = new RegExp(String.raw`Rule [\w-]+ at ([\w-]+) when memberOf\(\?m, party\) and hasCalling\(\?m, [\w-]+\)`
      + String.raw` and awake\(\?m\) and at\(party, \1\) once\s`, 'g');
    expect(uses.length).toBe(134);
    expect(texts.flatMap(t => t.match(shape) ?? [])).toEqual([]);
  });
});
