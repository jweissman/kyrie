// Whether a sentence says something of somebody or something that the world could hold, and of what kind (OR-13583):
//   did     somebody has done a thing, or did it ("She sold you a map", "He has slept in here ever since");
//   where   somebody or something is in a place, and not before the reader's eyes (said, or noted);
//   has     somebody has, owes, sells or keeps a thing (said, or noted);
//   habit   what somebody does every night, always, or never;
//   stands  a person or a thing is gone, shut, out, dead or back (said, or noted).
// Told things are apart (DR-045): hearsay, a writing, the doings of those long dead, a question, and what would or
// might be. What is only seen as it is (a room's look, somebody's gesture now) wants no fact: it is the fact.
// Read by the words alone; how often it agrees with a reader is in the header of scripts/census/said-held.ts.
import { ExpositionMarks } from './exposition-marks';
import type { Channel } from './prose-channels';

export type ClaimKind = 'did' | 'where' | 'has' | 'habit' | 'stands';
// Whom it is of: the company; the one who says it, of their own life; or anybody and anything else here.
export type About = 'you' | 'self' | 'here';
export type Claim = ClaimKind | 'told' | undefined;
export class Claims {
  static readonly kinds: readonly ClaimKind[] = ['did', 'where', 'has', 'habit', 'stands'];
  private static readonly irregular = 'was|were|did|had|went|came|gave|swore|took|stood|ran|began|fell|died|lived|rode|'
    + 'wrote|sang|drank|bought|brought|taught|fought|won|knew|grew|drew|threw|bore|wore|broke|chose|drove|froze|spoke|'
    + 'stole|rose|sank|slew|fled|sold|told|said|made|left|lost|found|kept|heard|saw|slept|sat|lay|dug|built|got|met|paid|'
    + 'sent|spent|thought|felt|held|hid|led|meant|ate|woke|caught|burnt|hung';
  private static readonly participle = '(?:[a-z]{2,}(?:ed|en)|been|gone|come|made|left|lost|found|held|sold|cut|dug|laid|'
    + 'set|put|run|sat|worn|told|known|burnt|sung|sunk|begun|grown|thrown|shown|brought|bought|taught|thought|sent|spent|'
    + 'paid|said|heard|won|met|read|fed|led|born|done|seen|rung|drunk|slept|had|kept|hung|built|stood|lain|crept)';
  private static readonly adverb = '(?:not |never |just |already |always |only |all |both |now |long |ever |once |'
    + '[a-z]+ly )*';
  // Words in -ed that are no past.
  private static readonly past = '(?!deed|need|seed|weed|feed|shed|bed|red)[a-z]{2,}ed';
  // Somebody: a name (a hole is read as Nemo), a pronoun, or a word for whoever it is. Not "you" alone in the
  // narrator's mouth, whose act has just been read by the one who did it.
  private static readonly somebody = '(?:nemo|Nemo|he|she|they|He|She|They|I|we|We|[Ss]omebody|[Ss]omeone|[Nn]obody|'
    + '[Nn]o one|[Ee]verybody|[Tt]he (?:(?:inn)?keeper|trader|miller|carter|drover|healer|priest|smith|reeve|steward|cook|'
    + 'warden|ferryman|stranger|traveller|widow|boy|girl|man|woman|child|children|men|women|folk|town|village|guest|'
    + 'burners|brothers|monk|thief|robbers|Hall|miller’s wife|last keeper))';
  private static readonly doer = this.any([`${this.somebody}`, '[Yy]ou']);
  private static any(parts: string[], flags = ''): RegExp { return new RegExp(`\\b(?:${parts.join('|')})\\b`, flags); }

  private static readonly question = /\?[’'"”)]*$/;
  private static readonly writing = /\b[A-Z]{3,}(?:[ ,.’'-]+[A-Z]{2,}){2,}/;
  private static readonly written = /\b(?:inscription|reads,|[Oo]n the wall:|(?:has|is) written|letter says|tablet)/;
  private static readonly unreal = new RegExp(String.raw`\b(?:would|could|will|hope|might|should|going to|if|unless|`
    + String.raw`may|let us|let me|must|shall)\b`, 'i');
  private static readonly gone = this.any(['makers', 'builders', 'Barrow-Kin', 'Delvers', 'Wardens', 'Stone-Singers',
    'Singers', '[Oo]ld (?:ones|folk|people|kings?)', 'Empire', 'cantors?', 'founder', 'first king', 'brothers who',
    'long ago', 'plague', 'quarrymen', '[Rr]aiders', 'hundred years',
    String.raw`my grand\w+`, 'once upon']);
  private static readonly likeness = new RegExp([
    String.raw`\b(?:as if|as though|like (?:a|an|one|someone|somebody))\b[^,;:.]*`,
    String.raw`\bwish (?:it|I|you|they) were\b`,
    String.raw`\bwhat (?:he|she|they) (?:was|were) [a-z]+ing\b`].join('|'), 'g');

  private static readonly perfect = new RegExp(String.raw`\b(?:has|have|’s|’ve|had) ${this.adverb}${this.participle}\b`);
  private static readonly before = this.any([this.irregular,
    `(?:he|she|they|I|we|it|you|who|that|nemo|[A-Z][a-z]+) ${this.adverb}${this.past}`]);
  private static readonly bySomebody = this.any([
    `${this.somebody}(?: who)?,? (?:(?:has|have|had) ${this.adverb}${this.participle}`
      + `|${this.adverb}(?:${this.irregular}|${this.past}))`,
    '(?:[Hh]e|[Ss]he|[Tt]hey|I|we|burners|brothers|town) (?:put|cut|shut|set)', `${this.participle} by nemo`]);
  private static readonly place = '(?:in|at|by|under|behind|on|below|above|near|down|up|out|inside|beyond|round|over|'
    + 'among|against|across)';
  private static readonly where = new RegExp(String.raw`(?:\b(?:nemo|[Hh]e|[Ss]he|[Tt]hey)|\b[Tt]he [a-z]+|^There) `
    + '(?:is|are|lies|lie|waits|sleeps|sits|lives|stands|hides|lodges|works) '
    + '(?:still |now |always |all |up |down |out |an? [^,;.]+ )?'
    + String.raw`(?:here|there|upstairs|${this.place} (?:the|a|an|his|her|their|my|your|our|its|nemo)\b)`);
  private static readonly has = new RegExp([String.raw`\b(?:owes?|owns?|sells?|buys?) [a-z]`,
    String.raw`\b(?:has|have|’ve) got\b`, String.raw`\b${this.somebody} (?:has|have|keeps?|carr(?:y|ies)|holds?) `
      + '(?:a|an|the|my|his|her|their|our|two|three|no) (?!right|look)'].join('|'));
  private static readonly habit = this.any(['(?:every|each) (?:night|day|morning|evening|week|month|market|time)',
    'always', 'never', 'at night', 'these days', 'by night', 'most days']);
  private static readonly standing = new RegExp(String.raw`\b(?:is|are|’s|lies?|stands?|hangs?|sits?) ${this.adverb}`
    + '(?:gone|dead|away|missing|lost|shut|open|locked|barred|lit|out|empty|broken|asleep|drunk|sick|hurt|ill|back|home|'
    + String.raw`safe|over|dry|free|full|mended|bare)\b`);

  static of(channel: Channel, sentence: string): Claim {
    const plain = sentence.replace(this.likeness, ' ');
    if (this.writing.test(sentence) || this.written.test(sentence)) { return 'told'; }
    const kind = channel === 'narration' ? this.narrated(plain) : this.said(plain);
    if (!kind) { return undefined; }
    const framed = this.question.test(sentence) || this.unreal.test(plain) || this.gone.test(plain)
      || ExpositionMarks.families.hearsay!.test(plain.replace(/^[A-Z]/, c => c.toLowerCase()));
    return framed ? 'told' : kind;
  }
  static about(channel: Channel, sentence: string): About {
    if (/\b[Yy]ou(?:r|rs)?\b/.test(sentence)) { return 'you'; }
    return channel === 'speech' && /\b(?:I|my|My|me|we|our)\b/.test(sentence) ? 'self' : 'here';
  }
  // The narrator's: what somebody did before this moment.
  private static narrated(s: string): ClaimKind | undefined {
    if (this.habit.test(s) && this.doer.test(s)) { return 'habit'; }
    return this.bySomebody.test(s) && !/^They\b|\bthey have\b/.test(s) ? 'did' : undefined;
  }
  // Somebody's own words, and the Book's: whatever they say is so.
  private static said(s: string): ClaimKind | undefined {
    if (this.perfect.test(s) || this.before.test(s) || this.bySomebody.test(s)) { return 'did'; }
    if (this.habit.test(s) && this.doer.test(s)) { return 'habit'; }
    if (this.standing.test(s)) { return 'stands'; }
    if (this.where.test(s)) { return 'where'; }
    return this.has.test(s) ? 'has' : undefined;
  }
}
