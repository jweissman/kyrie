import type { Declared } from './module-source';
import { FileValues } from './file-values';
import { TextHash } from './text-hash';
import { VocabularyContext } from './vocabulary';

// What a parse is kept by. A parse is kept uncopied for a caller that changes nothing of it (ModuleParser.keptWithin:
// ModuleBundle's parses, and what it reads ahead; a reading of a country's places, Composition.region), and copied for
// one that may (ModuleParser.parse). Copying every kept parse as it was read ahead had been 0.4 s of a start (OR-144's
// profile). Proved unwritten frozen (test/frozen-modules).
export class KeptParses {
  // What a text's parses are kept by: the vocabulary, the text, and what was declared for it as values
  // (ModuleSource), and the macros it may expand (their library's key); each parse by what it read of the kinds (see
  // ParseCache) and of the verbs, its format the version's (7: a kept module says which verbs it was checked by, where
  // it asked any).
  // The text and what was declared for it by their hashes (TextHash), not themselves: kept by its text, every parse
  // kept held its source again as its key, 3.7 million characters at an s0 start, most of them two bytes wide
  // (OR-1742), and the disk's store hashed the whole key again for its path.
  static readonly version = 7;
  static key(context: VocabularyContext, text: string, declared: readonly Declared[] | FileValues = []): string {
    const values = declared instanceof FileValues ? declared.key : declared.length ? this.declared(declared) : '';
    return `\u0002${this.version}:${context.id}${context.macroKey ? `:${context.macroKey}` : ''}\u0000${
      TextHash.of(text)}${values ? `\u0000${values}` : ''}`;
  }
  // What was declared for a text, by its hash (that of the file it was read from: FileValues.key).
  private static declared(declared: readonly Declared[]): string { return TextHash.of(JSON.stringify(declared)); }
}
