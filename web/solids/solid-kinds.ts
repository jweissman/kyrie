import { type SolidStuff, stuffs } from './solid-types';

// What tells, in a shader, whether a place is of one of these stuffs.
export class Kinds {
  // The same words with nothing in them of any stuff but these: a card is twice as long over the whole of them.
  static only(words: string, few: readonly SolidStuff[]): string {
    return words.replaceAll(/\bkind == (\d+)/g, (told, n: string) => few.includes(stuffs[Number(n)]!) ? told : 'false');
  }
  static is(...all: SolidStuff[]): string { return `(${all.map(s => `kind == ${stuffs.indexOf(s)}`).join(' || ')})`; }
}
