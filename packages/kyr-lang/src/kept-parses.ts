import { SceneMap } from './scene-map';
import type { Module } from './module';
import type { Declared } from './module-source';
import { ParseCache } from './parse-cache';
import { TextHash } from './text-hash';
import { VocabularyContext } from './vocabulary';

// A parse kept, uncopied, for a caller that changes nothing of it: a cache of its own that copies what it hands out
// (ModuleBundle's parses, and what it reads ahead), a reading of a country's places (Composition.region). Copying every
// kept parse as it was read ahead had been 0.4 s of a start (OR-144's profile; ModuleParser.parse copies each one it
// gives, for callers that change it). Proved unwritten frozen (test/small/frozen-modules).
export class KeptParses {
  // What a text's parses are kept by: the vocabulary, the text, and what was declared for it as values
  // (ModuleSource), as ModuleParser.parse keeps them, and the macros it may expand (their library's key); each parse
  // by what it read of the kinds (see ParseCache), its format the version's (6: a kept module has passed its verb
  // vocabulary's validation).
  // The text and what was declared for it by their hashes (TextHash), not themselves: kept by its text, every parse
  // kept held its source again as its key, 3.7 million characters at an s0 start, most of them two bytes wide
  // (OR-1742), and the disk's store hashed the whole key again for its path.
  static readonly version = 6;
  static key(context: VocabularyContext, text: string, declared: readonly Declared[] = []): string {
    return `\u0002${this.version}:${context.id}:${context.verbKey}${context.macroKey ? `:${context.macroKey}` : ''}\u0000${TextHash.of(text)}${declared.length
      ? `\u0000${this.declared(declared)}` : ''}`;
  }
  // What was declared for a text, by its hash, kept for the declarations read once and shared (ModuleSource.sources):
  // one hash for every key of them (ModuleBundle's too), each written out and hashed once.
  static declared(declared: readonly Declared[]): string {
    let hash = this.hashes.get(declared);
    if (hash === undefined) { hash = TextHash.of(JSON.stringify(declared)); this.hashes.set(declared, hash); }
    return hash;
  }
  private static readonly hashes = new WeakMap<object, string>();
  // The kept parse, or the text parsed (ModuleParser.parse keeps a copy of its own).
  static of(context: VocabularyContext, text: string, declared: readonly Declared[],
    parse: (t: string, d: readonly Declared[]) => Module): Module {
    SceneMap.within(text, context);
    const known = ParseCache.get(context, this.key(context, text, declared), text.length);
    if (known) { context.install(known.catalog); return known; }
    return parse(text, declared);
  }
}
