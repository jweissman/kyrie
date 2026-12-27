import type { SceneNames } from './scene-names';

// How a passage's lines are tagged (OR-5634): the prose's own convention, read from the script's order, never guessed.
// Measured on the corpus's own passages
// (doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28)), each default is the commonest.
//   - A line is tagged at the end of its first sentence, or where the author writes `(beat)` in it
//     (`YSMAY. Passengers, (beat) pay.` is `'Passengers,' she says, 'pay.'`; between two sentences the tag closes the
//     first: `YSMAY. Pay. (beat) Or swim.` is `'Pay,' she says. 'Or swim.'`).
//   - Its tag is its speaker's pronoun where the narration just before it named them first (`*Ysmay weighs the coin.*`
//     then `YSMAY. There's a hammock.` is "she says"); anywhere else their name (`says Ysmay`). The player's line is
//     "you say".
//   - A line goes untagged where its speaker was the last to speak in the passage (the talk runs on, a direction or
//     not between), and where the narration before it leads into it (`*Then he says,*`).
//   - `(CONT'D)`, the screenplay's word for talk that goes on, leaves any line untagged. A parenthetical that is a tag
//     (`(says the man on the bollard)`, `(she says)`) is the tag as written. Any other is how the line is said, after
//     the tag (`says Rabin, low`).
// A pronoun the cast gives no one is "they".
export interface Voiced { id: string; tag: string }
export class SceneVoice {
  private subject?: string;
  private last?: string;
  private leadIn = false;
  private readonly seen: string[] = [];
  // withWho: whom the page is with, spoken to before the passage names anyone (a pronoun's, an untagged line's).
  constructor(private readonly names: SceneNames, private readonly withWho?: string) {}
  static readonly continued = /^CONT['’]?D$/i;
  static readonly tagged = /(^|\s)(says|say)(\s|$)/;
  static readonly beat = /\s*\(beat\)\s*/i;
  // The tag a line takes unless its author says otherwise; undefined where it goes untagged.
  tag(who: Voiced): string | undefined {
    if (this.leadIn || this.last === who.id) { return undefined; }
    if (who.id === 'you') { return 'you say'; }
    if (this.subject !== who.id) { return `says ${who.tag}`; }
    const pronoun = this.names.pronouns.get(who.id) ?? 'they';
    return `${pronoun} ${pronoun === 'they' ? 'say' : 'says'}`;
  }
  pronoun(id: string): string { return id === 'you' ? 'you' : this.names.pronouns.get(id) ?? 'they'; }
  // Who a pronoun tag in the prose is: whoever is in view, where the pronoun is theirs; else the last of the passage's
  // people that it is.
  inView(pronoun: string): string | undefined {
    if (pronoun === 'you') { return 'you'; }
    if (this.subject && this.pronoun(this.subject) === pronoun) { return this.subject; }
    return [this.withWho, ...this.seen].findLast(id => id && this.pronoun(id) === pronoun);
  }
  // Who a name that could be another's is likeliest to be: whom the narration just named, the last to speak, whom the
  // page is with.
  get likely(): (string | undefined)[] { return [this.subject, this.last, this.withWho]; }
  get speaking(): string | undefined { return this.last; }
  // Who an untagged line is: whom the narration just named, else the last to speak, else whom the page is with.
  get unnamed(): string | undefined { return this.subject ?? this.last ?? this.withWho; }
  get about(): string | undefined { return this.subject ?? this.withWho; }
  spoke(id: string): void { this.seen.push(id); this.subject = undefined; this.last = id; this.leadIn = false; }
  narrated(text: string): void {
    this.leadIn = /[,:]$/.test(text.trim());
    const named = this.names.mentions(text);
    this.seen.push(...named);
    this.subject = named[0] ?? this.subject;
  }
  // The words said, tagged: at the beat the author marks, or after the first sentence.
  static said(words: string, tag: string | undefined, how: readonly string[]): string {
    const plain = SceneVoice.quoting(words.replace(SceneVoice.beat, ' ').trim());
    if (!tag) { return `'${plain}'`; }
    const after = `${tag}${how.map(h => `, ${h}`).join('')}`;
    const beat = SceneVoice.beat.exec(words), [first = '', ...rest] = SceneVoice.sentences(plain);
    if (!beat) { return SceneVoice.closed(first, after, rest.join(' ')); }
    const before = SceneVoice.quoting(words.slice(0, beat.index).trim());
    const then = SceneVoice.quoting(words.slice(beat.index + beat[0].length).trim());
    return /[.?!]$/.test(before) && /^[A-Z]/.test(then) ? SceneVoice.closed(before, after, then)
      : `'${before}' ${after}, '${then}'`;
  }
  // What a speaker quotes stands in the other marks, or two would run together (`''Bump him,' he says.'`: OR-12292).
  private static quoting(words: string): string {
    return words.replace(/(^|\s)'((?:[^']|'(?=[a-z]))+[,.?!…])'(?=\s|$)/g, '$1"$2"');
  }
  // Words that end a sentence, the tag closing it, and what is said after.
  private static closed(words: string, after: string, then: string): string {
    const head = /[?!]$/.test(words) ? words : `${words.replace(/[.,;:]$/, '')},`;
    return `'${head}' ${after}.${then ? ` '${then}'` : ''}`;
  }
  static sentences(words: string): string[] {
    return words.split(/(?<=[.?!])\s+(?=['"(A-Z])/).map(s => s.trim()).filter(Boolean);
  }
}
