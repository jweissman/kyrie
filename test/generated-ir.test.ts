import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleCompiler, ModuleWriter, type Module } from 'kyr-lang';
import { RuntimeCapabilities } from '../src/campaign/runtime-capabilities';
import { DeclaredAsValues } from './support/declared-as-values';

// The settlement writer's Observe, the Topic each town's keeper is asked of a land beyond by (by bytes the largest
// of a drawn country's constructs) and the stretches' ways and sights (RegionTracts' Passage and Observe, the next),
// declared as values, each where its line was and nothing of it in the text (ModuleSource; AX-04,
// doc/architecture/mission-22/generated-ir.md (archived: docs-prune-2026-12-28)), held to the text they stand for by a
// differential harness (DeclaredAsValues): over kite and a1 each night, and six countries more each week
// (test/more-countries), each world begun twice in one process, once with the values written as their Kyr and parsed
// as before, once lowered into their files' modules, and the two the same module and the same game. A malformed value
// is refused by the validator that refuses the text. And every template family's sections, filled as values from the
// template's Kyr read once with its placeholders as holes (TemplateShapes; OR-1900), held so to the text they stand
// for.
describe('a drawn country\'s declarations made as values', () => {
  it('makes the module and the game the text makes, in two countries', async () => {
    await DeclaredAsValues.held(['kite', 'a1']);
  }, 900000);
  it('refuses a malformed value as the text is refused, naming what it is', () => {
    const kyr = (when: string) => `Module t "t" { Place yard "the yard" is room outdoors.
  Observe o at yard when ${when} "".
  Goal false. }`;
    const check = (m: Module) => new ModuleCompiler(RuntimeCapabilities.signatures, false).validate(m);
    const said = (f: () => void) => { try { f(); return 'accepted'; } catch (e) { return (e as Error).message; } };
    const fromText = said(() => check(ModuleParser.parse(kyr('nosuch(yard)'))));
    // The value declared where its line was, in a text that holds nothing for it.
    const declared = { id: 'o', place: 'yard', when: ModuleWriter.call('nosuch', 'yard'), text: 'It is here.' };
    const text = kyr('true').replace(/ {2}Observe[^\n]*\n/, ''), at = text.indexOf('  Goal');
    const fromValue = said(() => check(ModuleParser.parse(text, [{ observation: declared, kyr: '', at,
      provenance: { generator: 'test', construct: 'Observe' } }])));
    expect(fromValue).not.toBe('accepted');
    expect(fromValue).toBe(fromText);
  });
});
