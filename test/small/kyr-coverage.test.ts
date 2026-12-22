import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { KyrCommand, KyrCoverage, KyrInterpreter, ModuleParser } from 'kyr-lang';

// Kyr's coverage made explicit (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28), §2.5
// and Phase 0: "valid syntax can be
// silent at runtime"): every field of every declaration form of the silver has an entry saying what executes it
// (packages/kyr-lang/src/kyr-coverage.json), each file it names names the field, and nothing accepted executes nothing
// but the rows filed for it. bin/kyrie lint holds the corpus to the same statement (its coverage check).
// What a world is of (WorldDefinition) and is asked by is in its own file, a Module being one with more said.
const definition = 'packages/kyr-lang/src/world-definition.ts';
const forms: Record<string, string> = { StagingSpec: 'packages/kyr-lang/src/stagings.ts',
  ...Object.fromEntries(['Change', 'Entity', 'ExitDefinition', 'PlaceDefinition', 'Query', 'Signature', 'WorldDefinition']
    .map(form => [form, definition])) };
const source = (file: string) => ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
// The fields a form's declaration writes, its own, those of each object type it is a union or intersection of, and
// those of what it extends.
const fields = (form: string): string[] => {
  const file = source(forms[form] ?? 'packages/kyr-lang/src/module.ts'), out: string[] = [];
  const members = (n: ts.Node): void => {
    if (ts.isPropertySignature(n)) { out.push(n.name.getText(file)); return; }
    if (ts.isTypeLiteralNode(n) || ts.isUnionTypeNode(n) || ts.isIntersectionTypeNode(n)
      || ts.isParenthesizedTypeNode(n) || ts.isInterfaceDeclaration(n)) { ts.forEachChild(n, members); }
  };
  file.forEachChild(n => {
    if (ts.isInterfaceDeclaration(n) && n.name.text === form) {
      ts.forEachChild(n, members);
      out.push(...(n.heritageClauses ?? []).flatMap(h => h.types).flatMap(t => fields(t.expression.getText(file))));
    }
    if (ts.isTypeAliasDeclaration(n) && n.name.text === form) { members(n.type); }
  });
  return [...new Set(out)].sort();
};
// The unimplemented fields and dropped words, each with its row: only shrinks.
const silent: Record<string, string> = {};
const dropped: Record<string, string> = {};
// The ratchet on what the host alone executes: lowered as fields move to the reference or are lowered.
const hostOnly = 72;
const filed = (row: string) => readFileSync('doc/architecture/bugs.md', 'utf8').includes(`| ${row} |`);
describe('what executes each field of Kyr', () => {
  it('has an entry for every field of every declaration form, and none for a field that is not', () => {
    for (const [form, entries] of Object.entries(KyrCoverage.table)) {
      expect([form, Object.keys(entries).sort()]).toEqual([form, fields(form)]);
    }
  });
  it('names, for each, files that exist and name the field, on its side of the boundary', () => {
    const wrong = Object.entries(KyrCoverage.table).flatMap(([form, entries]) => Object.entries(entries)
      .flatMap(([field, c]) => {
        const where = `${form}.${field} (${c.tier})`, language = c.by.filter(f => f.startsWith('packages/kyr-lang/'));
        return [...c.by.filter(f => !existsSync(f) || !new RegExp(`\\b${field}\\b`).test(readFileSync(f, 'utf8')))
          .map(f => `${where}: ${f} does not name it`),
        ...c.tier === 'unimplemented' ? (c.by.length || !c.row ? [`${where}: by nothing, with a row`] : [])
          : c.by.length ? [] : [`${where}: by nothing`],
        ...['reference', 'lowered', 'tooling'].includes(c.tier) && !language.length ? [`${where}: not by the language`] : [],
        ...c.tier === 'host-only' && !c.by.some(f => f.startsWith('src/')) ? [`${where}: not by the host`] : []];
      }));
    expect(wrong).toEqual([]);
  });
  it('excuses nothing executed by nothing but what a filed row owns', () => {
    const none = Object.entries(KyrCoverage.table).flatMap(([form, entries]) => Object.entries(entries)
      .filter(([, c]) => c.tier === 'unimplemented').map(([field, c]) => [`${form}.${field}`, c.row!]));
    expect(Object.fromEntries(none)).toEqual(silent);
    expect(Object.fromEntries(KyrCoverage.dropped().map(d => [d, dropped[d] ?? 'no row'])))
      .toEqual(dropped);
    expect([...Object.values(silent), ...Object.values(dropped)].filter(r => !filed(r))).toEqual([]);
  });
  // The fields the reference does not execute and the host alone does, a ratchet that only falls (the language lane's
  // briefs): 101 on 1 December, before lang5-1201.
  it('leaves no more to the host alone than it did', () => {
    const host = Object.values(KyrCoverage.table).flatMap(entries => Object.values(entries))
      .filter(c => c.tier === 'host-only').length;
    expect(host).toBeLessThanOrEqual(hostOnly);
  });
  // Phase 0's proof: a fragment using time, failure, anchors and observations is told what the reference executes of
  // it and what it does not, by check and run alike.
  it('says what the reference does not execute of a module, by check and by run alike', () => {
    const text = `Module watch "A watch kept" {
  Place yard "the yard" is room. Company party "You" of 1 at yard.
  Relation rested(group). Relation woken(group).
  Action rest(actor: group) "Rest" { Requires at(actor, yard). Time 2. Interrupted when woken(actor).
    On success { Assert rested(actor). } On failure { Assert woken(actor). } }
  Rule dawn heard at yard when rested(party) says "The light comes." { Assert woken(party). }
  Observe gate at yard when true "A gate stands open.".
  Goal rested(party).
}`;
    const checked = KyrInterpreter.check(text);
    if ('error' in checked) { throw new Error(checked.error); }
    const [host] = KyrCoverage.notes(checked.module);
    for (const f of ['WorldRule.anchor', 'WorldRule.place']) {
      expect(host).toContain(f);
    }
    // An act's writes and (lang5-1201) a module's observations are the reference's; its time and (lang6-1201) its watch
    // are its transition's; and (OR-8592) its failure, made where its check does not come off.
    for (const f of ['Operator.success', 'Operator.failure', 'Module.observations', 'Operator.time',
      'Operator.interrupt']) {
      expect(host).not.toContain(f);
    }
    const check = KyrCommand.main(['check', 'w.kyr'], () => text).lines.slice(1).map(l => l.trim());
    const run = KyrCommand.main(['run', 'w.kyr'], () => text).lines.filter(l => l.startsWith('w.kyr: '))
      .map(l => l.slice('w.kyr: '.length));
    expect(run).toEqual(check);
    expect(check).toContain(host!);
  });
  it('names a field no entry covers, so that a new form cannot arrive silent', () => {
    const module = ModuleParser.parse('Module t "t" {\n  Kind thing.\n  Goal true.\n}');
    expect(KyrCoverage.notes({ ...module, actions: [{ ...module.actions[0]!, id: 'a', name: 'A', description: '',
      requires: { kind: 'boolean', value: true }, success: [], failure: [], cost: 0, time: 0,
      ...{ whispered: 'a field nothing reads' } }] })).toContain('not covered: Operator.whispered');
  });
});
