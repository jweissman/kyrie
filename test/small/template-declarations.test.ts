import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { ModuleParser, ModuleSource, ParseCache } from 'kyr-lang';
import { KyrTemplates } from '../../src/world/kyr-template';

// A template's section is read by its declarations, each kept by its own holed text with its holes numbered from the
// first (TemplateShapes; 3 December): a section whose values are alike in one place and not in another, or that a
// piece put in as it is varies, reads only the declarations no section had, and each field is the one its filled text
// parses to. And a section whose only declarations not filled are read with the module's fields (a Relation) is not
// read again plain for them (a fresh s0 had read some 350 of its 420 sections twice).
const filled = (lines: string[], values: Record<string, string>) => ModuleSource.written(() =>
  ModuleSource.filled(lines, values, KyrTemplates.fill(lines, values), { generator: 'test', construct: 'template' }));
const fields = (lines: string[], values: Record<string, string>) => filled(lines, values)
  .map(l => { const d = ModuleSource.is(l) ? ModuleSource.read(l) : undefined; return d && 'field' in d ? d.field : l; });
const parsed = (lines: string[], values: Record<string, string>) => {
  const match = ModuleParser.grammar.match(`Module t "t" {\n${KyrTemplates.fill(lines, values).join('\n')}\n}`);
  return (ModuleParser.semantics(match) as unknown as { parts(): { fields: { field: string; value: unknown }[] } })
    .parts().fields.map(f => ({ field: f.field, value: f.value }));
};
const reads = (run: () => void): number => {
  const match = spyOn(ModuleParser.grammar, 'match');
  try { run(); return match.mock.calls.length; } finally { match.mockRestore(); }
};
describe('a template section read by its declarations', () => {
  // Read in the process alone: a store kept from an earlier run would know these declarations already.
  const store = ParseCache.store;
  beforeAll(() => { ParseCache.store = undefined; });
  afterAll(() => { ParseCache.store = store; });
  // A section of its own for each spec (x, y), so that neither reads what the other kept.
  const of = (x: string) => [`  Relation {id}_held${x}(group).`, `  Entity {id}_seen${x}: fact {!fact}.`,
    `  Observe {id}_sign${x} at {town}_green as sign when {!also}not {id}_held${x}(party) {!fact} teaches {id}_seen${x}.`,
    `  Objective {id}_aim${x} when {id}_held${x}(party) and not been(party, {to}) toward {to} {!aim}.`];
  const q = JSON.stringify;
  const a = { id: 'tx1', town: 's1', fact: q('A cart.'), also: '', to: 'w1', aim: q('Go to the hill.') };
  // The town is the destination (holes alike), and a piece puts in a condition: a section unlike the first whole.
  const b = { id: 'tx2', town: 'w2', fact: q('A barrow.'), also: 'been(party, gate_x) and ', to: 'w2',
    aim: q('Go to the barrow.') };
  it('fills each declaration as its filled text parses', () => {
    const section = of('x');
    for (const v of [a, b]) {
      const made = fields(section, v).filter(f => typeof f !== 'string');
      expect(made).toEqual(parsed(section, v).filter(f => f.field !== 'relation'));
    }
  });
  it('reads again only the declaration no section had', () => {
    const section = of('y');
    fields(section, a);
    // The second section's Entity and Objective are the first's in canon; its Observe is new; its Relation is read with
    // the module's fields, and read again for nothing.
    expect(reads(() => fields(section, b))).toBe(1);
    expect(reads(() => fields(section, { ...b, id: 'tx3', fact: q('A pedlar.') }))).toBe(0);
  });
});
