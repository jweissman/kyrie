import { ClauseLoad } from './clause-load';
import { Sentences } from './sentences';

// What a screen says at once, and of what kind (the owner, 29 November, after playing mono: "a screen shouldn't give
// you that much at once … user text in the narrative flow but direct action or speech, or direct description of a
// sensory event … tag everything that engine outputs with a specific sense, and audit that the prose is discrete, ie
// focusing on one sense per sentence … penalize pages not just with long sentences but too many clauses").
// - update: an engine update (experience, a level, a thing or coin got, a note taken, a level learned by heart): the
//   engine log's and the Book's, never the flow's.
// - clauses: a sentence's clauses, one and one more for each joint (ClauseLoad's commas, colons, dashes and the
//   conjunctions that chain them).
// - senses: the senses a sentence reaches the company by, read from its words (a lexicon, until the language declares
//   them: doc/design/direction-2026-11-29-senses.md); speech is heard. None for told knowledge, a thing known.
export type Sense = 'sight' | 'sound' | 'smell' | 'touch' | 'taste';
export class ScreenEconomy {
  static readonly updates: readonly RegExp[] = [
    /\b(gains?|each gain) \d+ experience\b/, /\breaches level \d+\b/, /^[A-Z][\w’' -]* gains \d+ [^.]+\.$/,
    /[−-]\d+ coin\b/, /\+\d+ coin\b/, /\bcoin \(\d+ now\)/, /^You know this level now\b/,
  ];
  static update(text: string): boolean { return this.updates.some(r => r.test(text)); }
  // A line of what happened that is an update: one of the above, or a blow's damage in a fight told after it (the
  // fight's own page and log tell each blow; the flow tells who struck and who fell).
  static updated(line: { text: string; kind: string }): boolean {
    return this.update(line.text) || line.kind === 'fight' && /\btakes? \d+ [a-z]+ damage\b/.test(line.text);
  }
  // A line parted into what the flow tells and the update it carries, sentence by sentence: a fight's last blow told in
  // one line with the harm it did ("Aud uses Cleave on Rat 1, and it lands, for 10. Rat 1 falls. Rat 2 takes 8
  // slashing damage. Rat 2 falls.") had been taken whole for an update, and the blow that ended the fight and both
  // falls were never said (OR-6306). Only the update's own sentences go to the log.
  static parted<L extends { text: string; kind: string }>(line: L): (L & { update?: true })[] {
    if (!this.updated(line)) { return [line]; }
    const sentences = Sentences.split(line.text), told = sentences.filter(t => !this.updated({ ...line, text: t }));
    if (!told.length || told.length === sentences.length) { return [{ ...line, update: true as const }]; }
    return [{ ...line, text: told.join(' ') },
      { ...line, text: sentences.filter(t => !told.includes(t)).join(' '), update: true as const }];
  }
  static clauses(sentence: string): number { return 1 + ClauseLoad.of(sentence).joints; }
  static clausesOf(lines: readonly string[]): number {
    return lines.flatMap(l => Sentences.split(l)).reduce((n, s) => n + this.clauses(s), 0);
  }
  private static readonly lexicon: Record<Sense, RegExp> = {
    sight: new RegExp(String.raw`\b(see|sees|seen|saw|look|looks|looking|watch|watches|watching|light|lit|torch|`
      + String.raw`candle|lamp|glint|gleam|gleams|shine|shines|shining|glow|glows|bright|dim|shadow|shadows|`
      + String.raw`grey|gray|green|black|white|red|blue|gold|golden|pale|brown|painted|read|reads|written|`
      + String.raw`letters|marks|catches your light|in sight|visible|shows|show)\b`, 'i'),
    sound: new RegExp(String.raw`\b(hear|hears|heard|sound|sounds|hum|hums|humming|drip|drips|dripping|slap|`
      + String.raw`scrape|scrapes|ring|rings|echo|echoes|whisper|whispers|call|calls|called|cry|cries|shout|shouts|`
      + String.raw`sing|sings|song|silence|silent|quiet|noise|creak|creaks|clatter|bell|says|said|ask|asks|hiss|`
      + String.raw`hisses|growl|growls|without a sound|hums to herself)\b`, 'i'),
    smell: /\b(smell|smells|smelt|reek|reeks|stink|stinks|scent|odour|odor|whiff|smoke-sweet|musty)\b/i,
    touch: new RegExp(String.raw`\b(feel|feels|felt|cold|warm|wet|damp|draught|draft|wind|underfoot|rough|smooth|`
      + String.raw`touch|touches|hand|cheek|under your|brushes|chill|heat|grip|weight|heavy)\b`, 'i'),
    taste: /\b(taste|tastes|tasted|tongue|bitter|sweet|salt on your lips)\b/i,
  };
  static senses(sentence: string): Sense[] {
    if (/^[‘'“"]/.test(sentence.trim())) { return ['sound']; }
    return (Object.keys(this.lexicon) as Sense[]).filter(s => this.lexicon[s].test(sentence));
  }
}
