import { Typography } from './typography';
import { Words } from './words';

// Where a text says somebody's or something's name: whole, in any case, with or without its article, and never in the
// name of what is theirs ("To Aiden's house" says nothing of Aiden).
// Found by its letters, the character either side then looked at, and no pattern made of it: a browser's engine takes
// most of a millisecond to ready a pattern of any case with the letters of every script beside it, and a page looked
// for each of its people and things by one of its own, some twenty of them new at every place first come to (a
// fifteenth of the act: OR-13111).
export class NamedIn {
  private readonly text: string;
  constructor(said: string) { this.text = said.toLowerCase(); }
  // Where it first stands, or none (-1).
  at(name: string): number {
    const bare = Words.bare(Typography.curl(name)).toLowerCase();
    for (let at = this.text.indexOf(bare); at >= 0; at = this.text.indexOf(bare, at + 1)) {
      if (!NamedIn.before.test(this.text.slice(Math.max(0, at - 2), at))
        && !NamedIn.after.test(this.text.slice(at + bare.length, at + bare.length + 3))) { return at; }
    }
    return -1;
  }
  says(name: string): boolean { return this.at(name) >= 0; }
  // Two units of the text at most before it, three after: a letter of any script is one or two.
  private static readonly before = /[\p{L}’-]$/u;
  private static readonly after = /^(?:[\p{L}-]|’\p{L})/u;
}
