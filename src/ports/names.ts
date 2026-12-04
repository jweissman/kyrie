import { Namer } from 'languages';

// Names made one way (the owner, 4 December: "we should try harder to use the languages library for its own sake,
// since it will be easier to switch to using the other languages if we are already using it"; OR-7480): the chain of
// letters that draws new names in the manner of names already given is the languages library's Namer, and this port is
// its one importer. Kyrie's own chain (NameChain) moved there whole: the same names for the same corpus and seed (its
// golden fixture, test/fixtures/golden-names.json in languages). A draw is always seeded, never Math.random.
export type Chain = Namer;
export class Names {
  // A chain learnt from the names given, each letter drawn by the `order` before it.
  static chain(corpus: readonly string[], order = 2): Chain { return Namer.of(corpus, { order }); }
  // The numbers a draw is made with, the same for the same seed.
  static seeded(seed: string): () => number { return Namer.seeded(seed); }
}
