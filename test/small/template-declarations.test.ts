import { WrittenKyr } from '../../src/world/written-kyr';
import { afterAll, beforeAll, describe, expect, it, spyOn } from 'bun:test';
import { DeclaredLines, ModuleParser, ModuleSource, ParseCache, VocabularyContext } from 'kyr-lang';
import { KyrTemplates } from '../../src/world/kyr-template';

// A template's section is read by its declarations, each kept by its own holed text with its holes numbered from the
// first (TemplateShapes; 3 December): a section whose values are alike in one place and not in another, or that a
// piece put in as it is varies, reads only the declarations no section had, and each field is the one its filled text
// parses to. And a section whose only declarations not filled are read with the module's fields (a local Kind) is not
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
      expect(made).toEqual(parsed(section, v));
    }
  });
  it('reads again only the declaration no section had', () => {
    const section = of('y');
    fields(section, a);
    // The second section's Relation, Entity and Objective are the first's in canon; its Observe is new.
    expect(reads(() => fields(section, b))).toBe(1);
    expect(reads(() => fields(section, { ...b, id: 'tx3', fact: q('A pedlar.') }))).toBe(0);
  });
});
// The ids a generator writes into a piece of Kyr put in as it is are a world's, and holes with the rest (OR-1138): a
// declaration read for one world's is known in the next, whichever gate, town or person its condition names, and is
// the field its filled text parses to. What the piece says otherwise (its numbers, its relations) is read as it is.
describe('a piece put in as it is, with a world\'s ids in it', () => {
  const store = ParseCache.store;
  beforeAll(() => { ParseCache.store = undefined; });
  afterAll(() => { ParseCache.store = store; });
  const lines = ['  Observe {id}_said at {town}_green as sign when {!hail} and not {id}_led(party) "A sign.".',
    '  Objective {id}_led when {hail} toward {to} {!aim}.', '  Passage {id}_way "a way" is path between {to} and {town}_green {!long}.'];
  const of = (n: number) => ({ id: `pc${n}`, town: `s${n}`, to: `w${n}`, aim: '"Go to {w1_hall}."', long: 'taking 2 hours',
    hail: `s${n}_hail(party) and (been(party, gate_a${n}) or been(party, way_a${n}))` });
  it('fills as its filled text parses, the grammar asked nothing for the next world\'s', () => {
    expect(fields(lines, of(1))).toEqual(parsed(lines, of(1)));
    expect(reads(() => fields(lines, of(2)))).toBe(0);
    expect(fields(lines, of(2))).toEqual(parsed(lines, of(2)));
  });
  it('says what each piece says, and reads again for one that says something else', () => {
    const v = of(3);
    for (const piece of [`knows(party, w3_named) and ${v.hail}`, 'not together(s3_merchant, party)',
      'hour(clock) >= 12 and at(party, s3_green)']) {
      const said = { ...v, hail: piece };
      expect(fields([lines[0]!], said)).toEqual(parsed([lines[0]!], said));
    }
    expect(reads(() => fields(lines, { ...of(4), long: 'taking 40 minutes' }))).toBe(1);
  });
});
// Several declarations on one line (`Initially Assert a(x). Initially Assert b(x).`) are that line's values together,
// each the field its text parses to, and the line kept as one: what follows keeps its line, and the file put back
// whole is the filled text (ModuleSource.parted, .whole).
describe('declarations that share a line', () => {
  const lines = ['  Entity {id}_seen: fact "Seen.".', '  Initially Assert knows({who}, {id}_seen). Initially Assert at({id}_x,',
    '    {town}_green). Initially Set worth({id}_x) to {n}.', '  Observe {id}_sign at {town}_green as sign when true "A sign.".'];
  const v = { id: 'sh1', who: 's1_innkeeper', town: 's1', n: '4' };
  it('makes each its field, on the one line they share', () => {
    const made = filled(lines, v);
    expect(made.length).toBe(3);
    const all = made.flatMap(l => ModuleSource.is(l) ? DeclaredLines.all(l) : []);
    const parsedFields = parsed(lines, v);
    expect(all.map(d => 'field' in d ? d.field : undefined)).toEqual(parsedFields);
    const { text, source } = ModuleSource.parted('f', [...made, '}']);
    expect(text.length).toBe(lines.length + 1);
    expect(ModuleSource.whole(text.join('\n'), source)).toBe([...KyrTemplates.fill(lines, v), '}'].join('\n'));
  });
});

describe('a work already written as declarations', () => {
  it('reads rooms and passages without parsing a fresh script and still parses any loose Kyr', () => {
    const lines = ['  Place {w}_in "the porch" is room at 0, 0 outdoors.',
      '  Place {w}_out "the gate" is room at 1, 0 outdoors.',
      '  Passage {w}_walk "the walk" is path between {w}_in and {w}_out.'];
    const made = filled(lines, { w: 'w12' }), vocabulary = VocabularyContext.none.fork();
    expect(made.every(l => ModuleSource.is(l))).toBe(true);
    const plain = WrittenKyr.of(KyrTemplates.fill(lines, { w: 'w12' }), vocabulary);
    const parse = spyOn(ModuleParser, 'parseWithin');
    try {
      const work = WrittenKyr.of(made, vocabulary);
      expect(work.rooms()).toEqual(['w12_in', 'w12_out']);
      expect(work.ends('w12_walk')).toEqual(['w12_in', 'w12_out']);
      expect(work.module.entities).toEqual(plain.module.entities);
      expect(work.module.initial).toEqual(plain.module.initial);
      expect(parse).not.toHaveBeenCalled();
      const mixed = WrittenKyr.of([...made, '  Place tower "the tower" is room at 2, 0.'], vocabulary);
      expect(mixed.rooms()).toContain('tower');
      expect(parse).toHaveBeenCalledTimes(1);
    } finally { parse.mockRestore(); }
  });
});
