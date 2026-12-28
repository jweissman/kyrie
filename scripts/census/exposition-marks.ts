// Whether a sentence is exposition: it tells something nobody standing there could perceive (history, age, cause,
// custom, lore), read from its words by families of markers, each a regex that can be explained to an author.
// Marked, the six families that name the telling:
// - before: the past perfect ("had hung", "had been"), the state of things before the scene;
// - age: durations and ages ("for a hundred years", "since the flood", "long ago", "in the days of", "sixty years
//   of"), and "once" as an adverb of the past ("was once", "Once the hall held");
// - custom: habit and rule ("every spring", "has always", "used to", "by custom", "nobody remembers");
// - made: passive history, with an agent or without ("was dug by", "were built", "built by", "a mine the
//   Water-Wardens dug");
// - hearsay: a thing said of something, and the name it goes by ("is said to", "they say", "is called the",
//   "named for");
// - cause: "because", "which is why", "on account of".
// Past, a seventh and weaker: a sentence with none of those that is told in the simple past where the page is told
// in the present ("was", "were", "came", "went", a verb in -ed with its object), less the company's own acts ("You
// asked him twice") and a past that is only a likeness ("as if he had dropped it") or a comparison ("warmer than it
// was"). The two are counted apart: the past alone is wrong more often.
// A sentence with no marker is sensed where ScreenEconomy's lexicon of the senses reads a sense in it, else other.
// Their precision, measured by hand on sampled sentences, is in the header of scripts/census/exposition.ts.
import { ScreenEconomy } from '../../src/presentation/screen-economy';

export type Told = 'expository' | 'sensed' | 'other';
export class ExpositionMarks {
  private static readonly participle = String.raw`(?:been|[a-z]{3,}(?:ed|en)|hung|built|stood|gone|come|kept|made|`
    + String.raw`left|lost|found|held|sold|cut|dug|laid|set|put|run|sat|worn|told|known|taken|given|burnt|sung|sunk|`
    + String.raw`begun|grown|thrown|shown|brought|bought|taught|thought|sent|spent|paid|said|heard|won|met|read|fed|`
    + String.raw`led|born|done|seen|swum|rung|drunk|slept|wept|swept|dealt|meant|felt|bent|lent)`;
  private static readonly span = String.raw`(?:years?|generations?|centuries|century|winters|summers|seasons|reigns|`
    + String.raw`lifetimes?|ages|decades)`;
  private static readonly number = String.raw`(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|`
    + String.raw`twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|score|dozen|many|some|several|`
    + String.raw`\d+|[a-z]+teen|[a-z]+ty(?:-[a-z]+)?)`;
  private static readonly work = String.raw`(?:built|dug|raised|founded|planted|carved|laid|cut|made|left|abandoned|`
    + String.raw`buried|drowned|burned|burnt|sacked|walled|sealed|granted|sworn|forged|cast|hewn|sunk|struck|drained)`;
  private static readonly agent = String.raw`[A-Z][a-z][\w’'-]*`;
  private static readonly events = String.raw`(?:war|flood|fire|plague|siege|empire|kings?|drowning|road|town|wall|`
    + String.raw`company|legion)`;
  private static readonly kin = String.raw`(?:father|grandfather|mother|grandmother|grandam)`;
  private static readonly folk = String.raw`(?:folk|people|the village|the town|everyone|everybody)`;

  private static any(parts: string[], flags = ''): RegExp { return new RegExp(parts.join('|'), flags); }

  static readonly families: Record<string, RegExp> = {
    before: new RegExp(String.raw`\bhad (?!not (?:thought|meant|expected|noticed|known|seen|heard|realised)\b)`
      + String.raw`(?:[a-z]+ly |never |not |once |long |already |just |all |both )?`
      + String.raw`${this.participle}\b`, 'i'),
    age: this.any([
      String.raw`\bfor (?:the last |these |the past |over |nearly |more than )?${this.number}(?: ${this.number})*`
      + String.raw` ${this.span}\b`,
      String.raw`\b${this.number}(?: ${this.number})* ${this.span} (?:ago|since|back|past|before|old|of|now|gone)\b`,
      String.raw`\b${this.span} (?:ago|old|before|since)\b`,
      String.raw`\bsince (?:the|before|his|her|their|my|our|your|anyone|any|[A-Z][a-z]+|${this.number} )\b`,
      String.raw`\blong (?:ago|since|dead|gone)\b|\blong before (?:the|any|his|her|their|[A-Z])`,
      String.raw`\bin the (?:days|time|reign|years?) of\b`,
      String.raw`\bin (?:his|her|their|my|our) (?:[a-z]+ )?${this.kin}[’']s (?:day|time)\b`,
      String.raw`\b(?:was|were|had|stood|ran|held|kept|is|are|has|have) (?:all )?once\b(?! more| again| round| a | or )`,
      String.raw`\b(?:which|that|who|where|and|it|there|he|she|they) once (?:was|were|had|stood|held|ran|kept|[a-z]+ed)\b`,
      String.raw`^Once,? (?:the|a|an|this|that|there|it|he|she|they|[A-Z][a-z]+) [^.]*\b(?:was|were|had|stood|held|ran|kept|[a-z]+ed)\b`,
      String.raw`\b(?:older|elder) than (?:the|any|anyone)\b`, String.raw`\bfirst time in ${this.number}\b`,
      String.raw`\bin all (?:these|those|his|her|my|their|its) ${this.span}\b`,
      String.raw`\bbefore (?:the|there (?:was|were)) [a-z ]{0,20}${this.events}\b`,
      String.raw`\b(?:the|a) (?:first|last|old) (?:makers|builders|kings?|lords?|abbots?|wardens?) `,
    ]),
    custom: this.any([
      String.raw`\bevery (?:spring|summer|autumn|winter|year|harvest|midsummer|midwinter|generation|market[- ]day)\b`,
      String.raw`\bevery [A-Z][a-z]+(?:day|mas|tide)\b`,
      String.raw`\b(?:always|never) (?:has|have|had) \b`, String.raw`\b(?:has|have|had) (?:always|never yet)\b`,
      String.raw`(?<!\b(?:not|is|are|was|were|am|get|gets|got|grown|grow|be|been) )used to\b`,
      String.raw`\bby (?:old |long |ancient )?(?:custom|tradition|law|right|charter|habit|rule|use)\b`,
      String.raw`\b(?:the|a|an|old|its|their|is) (?:custom|tradition)\b`, String.raw`\bcustomar(?:y|ily)\b`,
      String.raw`\b(?:no ?one|nobody|none|no (?:man|woman|living soul)) (?:now |here |alive |living )?`
      + String.raw`(?:remembers?|recalls?|knows? (?:why|who|how|when|what))\b`,
      String.raw`\beach (?:year|spring|autumn|winter|summer|harvest)\b`,
      String.raw`\b(?:once|twice) a (?:year|generation|century)\b`,
      String.raw`\bas (?:it|they|he|she) (?:has|have|had) (?:always |ever )?(?:been |done )?(?:since|for ${this.number})\b`,
      String.raw`\bit is (?:the |a )?(?:rule|law|custom|way) (?:here|that|in|of|at)\b`,
    ], 'i'),
    made: this.any([
      String.raw`\b(?:was|were) (?:[a-z]+ly |once |first |never |not |all |long )?`
      + String.raw`(?:${this.work}|[a-z]{3,}(?:ed|en)) by\b`,
      String.raw`\b(?:was|were) (?:[a-z]+ly |once |first |never |all |long )?${this.work}\b`,
      String.raw`\b${this.work} (?:by|in the (?:days|time|reign|year)|long (?:ago|before|since)|before (?:the|any)|`
      + String.raw`when the|for the (?:old|first))\b`,
      String.raw`\b(?:the|a|an|that|which) (?:[\w’'-]+ ){0,3}(?:the |an? )?${this.agent}(?: ${this.agent})? `
      + String.raw`${this.work}\b(?! (?:it|them|him|her|you|me|us)\b)`,
    ]),
    hearsay: this.any([
      String.raw`\b(?:is|are|was|were) said (?:to|that|of|in|by)\b`, String.raw`\b[Ii]t is said\b`,
      String.raw`\b(?:they|folk|people|some|men|the old (?:folk|ones|people)) say\b(?! to\b)(?!\W*$)`,
      String.raw`\b(?:is|are|was|were) (?:still |now |always |properly |also )?`
      + String.raw`(?:(?:called|named) (?:the |an? |[A-Z‘“])|known (?:as|for|to)\b)`,
      String.raw`\bnamed (?:for|after)\b`, String.raw`\bthe (?:story|tale|saying|word) (?:is|goes|runs|was)\b`,
      String.raw`\b(?:is|are|was|were) (?:reckoned|held|believed|thought|reputed|counted) (?:to|that)\b`,
      String.raw`\b(?:which|that|what|whom|as) (?:the )?(?:folk|people|locals|village|town|they|everyone|everybody) `
      + String.raw`(?:here )?calls?\b`,
      String.raw`\b${this.folk} (?:here |in [A-Z][a-z]+ )?(?:calls?|says?|tells?|holds?|believes?)\b`,
      String.raw`\bso (?:the|it) (?:is said|story goes|tale goes)\b`, String.raw`\bby (?:all accounts|repute|report)\b`,
    ]),
    cause: this.any([String.raw`\b(?:because(?! you\b)|which is why|that is why|which is how|on account of)\b`,
      String.raw`\b(?:for which reason|the reason (?:is|was|why|for))\b`], 'i'),
  };

  // The simple past: a verb that is past and nothing else, or one in -ed with its object after it.
  private static readonly past = this.any([
    String.raw`\b(?:was|were|did|went|came|gave|swore|took|stood|ran|began|fell|died|lived|rode|wrote|sang|`
    + String.raw`drank|bought|brought|taught|fought|won|knew|grew|drew|threw|bore|wore|broke|chose|drove|froze|spoke|`
    + String.raw`stole|rose|sank|slew|fled)\b`,
    String.raw`\b[a-z]+ed (?:the|an?|their|his|her|its|it|them|him)\b`,
  ]);

  // Words that are no telling of the past though they are worded as one: a likeness ("as if he had dropped it"), a
  // comparison ("warmer than it was") and the company's own earlier act ("which you had not noticed").
  private static readonly likeness = this.any([
    String.raw`\b(?:as if|as though|like (?:a|an|one|someone|somebody) [a-z]+ (?:who|that))\b[^,;:.]*`,
    String.raw`\b(?:than|as) (?:it|he|she|they|there|you|ever) (?:was|were|did|had)\b`,
    String.raw`\b[Yy]ou (?:[a-z]+ly |never |all |both )?had(?: not| never)? [a-z]+\b`,
  ], 'g');

  // And, for the simple past alone: the company's own act ("the road you came in by"), and a thing that has been
  // or is done ("has opened it", "is nailed the wrong way", "a painted door").
  private static readonly done = this.any([
    String.raw`\b[Yy]ou (?:[a-z]+ly |never |all |both )?(?:came|went|did|were|took|gave|saw|heard|left|found|made|`
    + String.raw`[a-z]+ed)\b`,
    String.raw`\b(?:what|whatever|where|wherever) (?:[a-z]+ ){1,3}(?:was|were)\b|\bwho did not\b`,
    String.raw`\b(?:has|have|having|is|are|am|be|been|being|gets?|got|’s|’ve|’re|and|or|a|an|the|not|never|`
    + String.raw`just|already|half|well|newly|freshly|[a-z]+ly)(?: not| never| just| already| ever| all| been| only| so)*`
    + String.raw` [a-z]+ed\b`,
  ], 'g');

  static marks(sentence: string): string[] {
    const plain = sentence.replace(this.likeness, ' ');
    const found = Object.entries(this.families).filter(([, mark]) => mark.test(plain)).map(([family]) => family);
    return !found.length && this.past.test(plain.replace(this.done, ' ')) ? ['past'] : found;
  }

  // marked: by one of the six families; past: by the simple past alone.
  static tier(sentence: string): 'marked' | 'past' | undefined {
    const marks = this.marks(sentence);
    return !marks.length ? undefined : marks[0] === 'past' ? 'past' : 'marked';
  }

  static told(sentence: string): Told {
    return this.marks(sentence).length ? 'expository' : ScreenEconomy.senses(sentence).length ? 'sensed' : 'other';
  }
}
