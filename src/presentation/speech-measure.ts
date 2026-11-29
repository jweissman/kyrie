// How much one turn of speech says, and how much of the talk page it fills (OR-2500, the owner's play of 29 November:
// "Orym told me five different things … if they say more than three things, it has to go into a separate turn. If
// visually it would produce more than five lines, a separate turn"; and "Again Aster says way too many things to me").
// Said by the engine for every client and every speaker (SpeechTurns cuts by it), never measured in the page.
// - A thing said: a sentence, and each clause joined into it by a semicolon ("Go up by the field path; keep to the
//   ride" is two), and each "and" of a chain of two or more ("bread and salt and a coin" is three). One "and" joins
//   one thing ("Go up by the field path, and keep to the old ride"): counted as two, a question and its asking had
//   been cut apart, the shrine's "Tell me what the old ones cut on them, and I'll tell you what is under them" owed
//   while the answers to it were offered.
// - A line drawn: the talk page's measure on a phone, 390 px wide. Its column is 312 px (the dialogue's insets are
//   10vw a side: web/reader/talk.css, foundations.css), set in Newsreader at 20 px (the talk's speech and telling);
//   Newsreader's own advance widths, averaged over the first hour's speech, are 0.390 em a character (7.81 px), so a
//   line holds 40 characters, the words wrapped whole, as the four's 34 were measured for their rows (RowDepth.width).
export class SpeechMeasure {
  static readonly things = 3;
  static readonly lines = 5;
  static readonly perLine = 40;
  private static readonly ands = /\band\b/gi;
  // How many things a sentence says.
  static said(sentence: string): number {
    const plain = sentence.replace(/[‘“”"]|’(?!\p{L})/gu, '');
    const semis = plain.match(/;/g)?.length ?? 0, ands = plain.match(this.ands)?.length ?? 0;
    return 1 + semis + (ands >= 2 ? ands : 0);
  }
  // How many lines a paragraph takes at the talk page's measure on a phone, its words wrapped whole.
  static drawn(text: string, perLine = this.perLine): number {
    let lines = 0, at = 0;
    for (const w of text.split(/\s+/).filter(Boolean)) {
      if (lines && at + 1 + w.length <= perLine) { at += 1 + w.length; continue; }
      lines += Math.max(1, Math.ceil(w.length / perLine)); at = w.length % perLine || perLine;
    }
    return lines;
  }
  // Whether a turn is past either bound: more than three things, or more than five lines.
  static over(things: number, text: string, room = this.things): boolean {
    return things > room || this.drawn(text) > this.lines;
  }
}
