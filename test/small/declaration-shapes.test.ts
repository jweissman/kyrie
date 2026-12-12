import { describe, expect, it } from 'bun:test';
import '../../src/campaign/node-bundle-source';
import { WorldAssembler } from '../../src/world/world-assembler';
import { RegionWriter } from '../../src/world/region-writer';
import { ModuleParser, DeclarationParses, DeclarationShapes, ParseCache, type Declared } from 'kyr-lang';
import { Content } from '../../src/content';

// A declaration filled from its shape is the declaration its own parse makes (AX-04: a new world's Kyr is some fifteen
// hundred shapes filled with its own names and words, parsed once and filled after). Two countries drawn, each of
// their texts read a declaration at a time with nothing kept by its text, so that what is not parsed is filled: the
// module each makes is the module its whole parse makes. The shared rules and adventures are held so in
// test/small/declaration-parses.
describe('a declaration filled from its shape', () => {
  it('marks a string and a drawn name, one mark to a value, and fills them back', () => {
    const shape = DeclarationShapes.of('Observe s2_well at s2_green when lit(s2_green) "The well is deep.".')!;
    expect(shape.text).toBe('Observe qz0zq at qz1zq when lit(qz1zq) "qz2zq".');
    expect(shape.values).toEqual(['s2_well', 's2_green', 'The well is deep.']);
    const field = { field: 'observation', value: { id: 'qz0zq', at: 'qz1zq', text: 'qz2zq', [`qz1zq_x`]: 1 } };
    expect(DeclarationShapes.fill(field, shape.values)).toEqual({ field: 'observation',
      value: { id: 's2_well', at: 's2_green', text: 'The well is deep.', s2_green_x: 1 } });
    // A value its parse let go is no filling.
    expect(DeclarationShapes.fill({ field: 'f', value: 'qz0zq' }, ['a', 'b'])).toBeUndefined();
  });
  // Read cold, with no shape known before the first country (none loaded from the parse store, none kept from a spec
  // run before it in the process): the shapes known after are those its two countries made known, the same however
  // warm the machine's store is (OR-8360, 14 December: a warm store had held 193 or more known, CI's cold shard 90 and
  // a cold process 30, so the floor passed here and failed there).
  it('is what the declaration parses to, in every text of two countries drawn', () => {
    const store = ParseCache.store, before = [...DeclarationShapes.known];
    ParseCache.store = undefined;
    DeclarationShapes.known.clear();
    try { drawn(); } finally {
      ParseCache.store = store;
      DeclarationShapes.known.clear();
      for (const [k, v] of before) { DeclarationShapes.known.set(k, v); }
    }
  }, 60000);
});
function drawn() {
  let texts = 0;
  const differ: string[] = [];
  for (const seed of ['shapes-a', 'shapes-b']) {
    const vocabulary = Content.vocabulary();
    const files = RegionWriter.files(WorldAssembler.region(seed, [0, 0]), null, {}, Content.vocabulary());
    for (const [name, text] of Object.entries(files)) {
      if (!RegionWriter.readsAsKyr(name)) { continue; }
      const ir = files[`${name}.ir.json`];
      const declared = ir ? (JSON.parse(ir) as { declared: Declared[] }).declared : [];
      DeclarationParses.kept.clear();
      const split = ModuleParser.chunkedWithin(vocabulary.fork(), text, declared),
        whole = ModuleParser.wholeWithin(vocabulary.fork(), text, declared);
      vocabulary.install(whole.catalog);
      texts++;
      if (!split || JSON.stringify(split) !== JSON.stringify(whole)) { differ.push(`${seed} ${name}`); }
    }
  }
  expect(differ).toEqual([]);
  expect(texts).toBeGreaterThan(20);
  // Shapes became known, and were filled in the second country (fewer since a template's sections are filled as
  // values, never parsed: TemplateShapes, OR-1900; 268 on 28 November). Fewer since the country's writers hand nearly
  // all their declarations as values (OR-8360, 14 December, read cold: 30 known and 50 filled, where the base had 281
  // and 1 617): what is left as text is the country's own kinds, the reference town's people and the deep's few. Fewer
  // again since the town's head and its facts are values (OR-8067, 15 December: 33 filled, cold; 14 once the
  // caches, histories and matters are too; 9 known and 10 filled once a country's own kinds are values).
  // And none filled once the towns' people, the borders' notices, the milestones and the sky are values too (OR-8067,
  // slice 4: 4 known, cold, 2 in a shard, and none filled): the deep's riddle and stage are what a country leaves as
  // text, read where they are. The split still equals the whole parse.
  expect([...DeclarationShapes.known.values()].filter(v => typeof v === 'object').length).toBeGreaterThan(0);
}
