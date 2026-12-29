import { describe, expect, it, spyOn } from 'bun:test';
import { ModuleParser, ModuleSource } from 'kyr-lang';
import { KyrTemplates } from '../../src/world/kyr-template';

// A template's piece put in as it is ("{!ask}") that is one whole Kyr string is a hole for its words, as a value in a
// string is (TemplateShapes; OR-1900): so a topic whose words a writer gives whole, references and all ("Ask
// {s2_innkeeper} about…"), is read once for every keeper and land it is written for, not once each (the borders' news,
// a keeper's for every land beyond: OR-2560). Where a declaration so read is not filled whole, because its words are
// read as more than words (a hazard's effect), it is read with the piece as its text, as before.
const fields = (lines: string[], values: Record<string, string>) => ModuleSource.written(() =>
  ModuleSource.filled(lines, values, KyrTemplates.fill(lines, values), { generator: 'test', construct: 'template' }))
  .map(l => { const d = ModuleSource.is(l) ? ModuleSource.read(l) : undefined; return d && 'field' in d ? d.field : undefined; });
const parsed = (lines: string[], values: Record<string, string>) => {
  const match = ModuleParser.grammar.match(`Module t "t" {\n${KyrTemplates.fill(lines, values).join('\n')}\n}`);
  return (ModuleParser.semantics(match) as unknown as { parts(): { fields: { field: string; value: unknown }[] } })
    .parts().fields.map(f => ({ field: f.field, value: f.value }));
};
describe('a piece of a template that is one whole string', () => {
  const topic = ['  Topic {id}_wordsheld with {keeper} {!ask} when not knows(actor, {id}) {', '    Says {!says}.', '  }'];
  const q = JSON.stringify;
  it('is read once for its words, references and quotes kept, as the filled text parses', () => {
    const uses = [{ id: 'gate_a_beyond', keeper: 's2_innkeeper', ask: q('Ask {s2_innkeeper} about the "crowns"'),
      says: q("'Forty,' says {s2_innkeeper}. 'A back\\slash.'") },
    { id: 'gate_b_beyond', keeper: 's3_innkeeper', ask: q('Ask {s3_innkeeper} about the Long Man'),
      says: q("'North,' says {s3_innkeeper}.") }];
    const first = fields(topic, uses[0]!), match = spyOn(ModuleParser.grammar, 'match');
    const made = [first, fields(topic, uses[1]!)], reads = match.mock.calls.length;
    match.mockRestore();
    expect(made.map(m => m.length)).toEqual([1, 1]);
    expect(made.map(m => m[0])).toEqual(uses.map(v => parsed(topic, v)[0]));
    // The second keeper's topic is the first's shape filled: nothing read again.
    expect(reads).toBe(0);
  });
  it('is its text where its declaration reads the words as more than words', () => {
    const hazard = ['  Hazard {id}_power {!name} means {!effect}.'];
    const v = { id: 'w1', name: q('The Ember Stone'), effect: q('Deal 1d6 fire damage to party.') };
    expect(fields(hazard, v)).toEqual(parsed(hazard, v));
  });
  // What two of a template's declarations say is written once above its sections; any other piece is left to be filled.
  it('is written once above the sections, wherever it is said', () => {
    const { sections } = KyrTemplates.parse(['# x: words', ':: come "Ask {{id}} to come"', '--- a', 'Topic {id}_a {!come}.',
      '--- b', 'Topic {id}_b {!come} {!name}.'].join('\n'));
    expect(sections.map(s => s.lines)).toEqual([['Topic {id}_a "Ask {{id}} to come".'], ['Topic {id}_b "Ask {{id}} to come" {!name}.']]);
  });
});
