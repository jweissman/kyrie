// Speech as the told prose writes it, between quotation marks (the teleplay's and the serial's one reading of it).
export class SpokenWords {
  // What stands between quotation marks. A mark within is closed only after a stop (‘the lockwrights’ ledger on his
  // cart.’ is one speech, its first mark a possessive's).
  static readonly quoted = /‘((?:[^’]|(?<![.,?!…—;:])’)*)’/g;
  // A speech's words, lifted out of its quotation marks; what is around them (the "says Finnan", an act between) is
  // returned apart, as a bracketed indication.
  static lifted(text: string): { words: string; around: string } {
    const words = [...text.matchAll(this.quoted)].map(m => m[1]!.trim().replace(/,$/, '.')).join(' ');
    const around = text.replace(this.quoted, ' ')
      .replace(/(?:^|[\s,.])(?:\w+ )?(?:says|asks|calls|whispers)(?: (?:the )?[A-Za-z][\w’]*(?: [A-Z]\w*| \w+(?=[.,]))?)?(?:[,.]|$)/g, ' ').replace(/\s+/g, ' ').trim();
    return { words: words || text, around: words ? around.replace(/^[,.\s]+/, '') : '' };
  }
}
