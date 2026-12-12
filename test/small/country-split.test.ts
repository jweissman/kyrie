import { describe, expect, it } from 'bun:test';
import '../../src/campaign/node-bundle-source';
import { WorldAssembler } from '../../src/world/world-assembler';
import { RegionWriter } from '../../src/world/region-writer';
import { ModuleParser, DeclarationParses, ParseCache, type Declared } from 'kyr-lang';
import { Content } from '../../src/content';

// A drawn country's texts read a declaration at a time are what their whole parse makes. Two countries drawn, each of
// their texts read split with nothing kept by its text, its values declared where their lines were: the module each
// makes is the module its whole parse makes. (Its declarations had been filled from their shapes, a generator's text
// being much the same in every world, AX-04; the shapes went once generators handed their declarations as values,
// OR-8067.) The shared rules and adventures are held so in test/small/declaration-parses.
describe('a drawn country read a declaration at a time', () => {
  it('is what its whole parse makes, in every text of two countries drawn', () => {
    const store = ParseCache.store;
    ParseCache.store = undefined;
    try { drawn(); } finally { ParseCache.store = store; }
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
}
