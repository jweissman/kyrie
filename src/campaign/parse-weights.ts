import { Caches, type ReadAmong, type Module } from 'kyr-lang';

// What ModuleBundle's memos hold, weighed for the caches' one budget (Caches, OR-7971), each from its key alone: a
// key ends with its texts' hashes, and a hash ends with its text's length (TextHash: "hash.length", base 36).
export class ParseWeights {
  static length(hash: string): number { return parseInt(hash.split('.')[1] ?? '0', 36); }
  // A file's parses, each held as a parse of its text is (Caches.parse).
  static parses(this: void, key: string, variants: ReadAmong<Module>[]): number {
    return Caches.parse(ParseWeights.length(key.split('\u0000')[1] ?? '')) * variants.length;
  }
  // The rules joined hold the files' own parses (kept uncopied), and only their joined arrays besides: weighed as
  // their texts are, a seventh of their parses' weight (on the walk they held 0.8 MB, weighed as parses 7 MB).
  static rules(this: void, key: string, variants: ReadAmong<Module>[]): number {
    const hashes = (key.split('\u0000')[1] ?? '').split('\u0001');
    return hashes.reduce((n, hash) => n + Caches.text('') + ParseWeights.length(hash) * 2, 0) * variants.length;
  }
  // A situation drawn, by its key and what was drawn, as text.
  static drawn(this: void, key: string, made: unknown): number {
    return Caches.text(key) + Caches.text(JSON.stringify(made));
  }
}
