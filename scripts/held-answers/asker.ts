import type { Module } from 'kyr-lang';

// A module that asks: its declarations, whether a word in it is the world's or its own, and what each it names is.
export class Asker {
  // words: the words all share. types: what each name here or in the shared rules is.
  constructor(readonly name: string, readonly module: Module,
    private readonly at: { words: ReadonlySet<string>; types: ReadonlyMap<string, string> }) {}
  shared(name: string): boolean { return this.at.words.has(name); }
  type(id: string): string | undefined { return this.at.types.get(id); }
  // Whether whoever has this name is ever lent to a placement: of a module of the library's, it may be.
  lends(_id: string): boolean { return true; }
}
