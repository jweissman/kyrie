import { Words } from './words';

// What the one act of a thing is called where it is the thing's own row (Row.only; OR-8049, DR-389). Under the thing
// an act need not say what it is done to; standing in the thing's place it must, or it reads as an act on nobody:
// "Play the hand out", of the cards on the doorstep, "Give chase", of the children's game (the one-menu census, "words
// naming nothing"). An act whose words name the thing is said as it is written ("Collect a moonstone"), and so is one
// that names someone ("Tell Tomos to warm the glue"); any other is said after the thing's name, as a question led is
// after whom it is asked of ("Gek: the coin on the cord", QuestionTitle): "The cards on the doorstep: play the hand
// out".
export class ThingTitle {
  static of(thing: string, act: string): string {
    if (this.proper.test(act) || this.names(act, thing)) { return act; }
    // One colon a row: "Answer: it fell" is "The Ward: answer, it fell".
    return `${Words.upper(Words.short(thing))}: ${act.charAt(0).toLowerCase()}${act.slice(1).replace(': ', ', ')}`;
  }
  // Whether the act's words hold one of the name's that carries its meaning, in either's number ("coins", "a coin").
  static names(act: string, thing: string): boolean {
    const said = this.meant(act);
    return this.meant(thing).some(n => said.some(w => w === n));
  }
  // A name in the act, past its first word: whoever or whatever it is done to, or to whom it is said.
  private static readonly proper = /[\p{L}\p{N}’'] \p{Lu}/u;
  private static meant(words: string): string[] {
    return words.toLowerCase().replace(/[’']s\b/g, '').split(/[^\p{L}\p{N}]+/u)
      .filter(w => w && !this.slight.has(w)).map(w => w.length > 3 ? w.replace(/s$/, '').replace(/(?:ie|e|y)$/, '') : w);
  }
  private static readonly slight = new Set(('a an the some of to in on at by for with from into onto over under up down '
    + 'out off and or your you his him her hers their them its it is are that this there here what').split(' '));
}
