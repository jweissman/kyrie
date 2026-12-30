import { ClauseLoad } from './clause-load';
import { Sentences } from './sentences';
import { SpeechTurns } from './speech-turns';
import type { Typed } from './line-moments';

// What a screen says at once, and of what kind (the owner, 29 November, after playing mono: "a screen shouldn't give
// you that much at once … user text in the narrative flow but direct action or speech, or direct description of a
// sensory event … tag everything that engine outputs with a specific sense, and audit that the prose is discrete, ie
// focusing on one sense per sentence … penalize pages not just with long sentences but too many clauses").
// - update: an engine update (experience, a level, a count got, a note said as it is noted, a level learned by heart):
//   the engine log's and the Book's, never the flow's, as the line was made (Typed's update). Coin got is a note's
//   (Noted: tally), never a line of the flow.
// - clauses: a sentence's clauses, one and one more for each joint (ClauseLoad's commas, colons, dashes and the
//   conjunctions that chain them).
// - senses: the senses a sentence reaches the company by, read from its words (a lexicon, until the language declares
//   them: doc/design/direction-2026-11-29-senses.md (archived: docs-prune-2026-12-28)); speech is heard. None for told
// knowledge, a thing known.
export type Sense = 'sight' | 'sound' | 'smell' | 'touch' | 'taste';
export class ScreenEconomy {
  // A line of what happened that is an update, as it was made (Typed's update: a level, a count gained, a note said as
  // it is noted), or harm done in a fight told after it (harm: the fight's own page and log tell each blow; the flow
  // tells who struck and who fell). Never known by its words (OR-5203): the regexes over a line's text that had said
  // so ("gains N experience", "reaches level N", "takes N slashing damage", "You know this floor now") are deleted,
  // kept only in test/small/update-typed as its oracle.
  static updated(line: { kind: string; update?: true; harm?: true }): boolean {
    return !!line.update || line.kind === 'fight' && !!line.harm;
  }
  // A line parted into what the flow tells and the update it carries: a fight's last blow told in one line with the
  // harm it did ("Aud uses Cleave on Rat 1, and it lands, for 10. Rat 1 falls. Rat 2 takes 8 slashing damage. Rat 2
  // falls.") had been taken whole for an update, and the blow that ended the fight and both falls were never said
  // (OR-6306). Only the update's own sentences go to the log: by the parts the line was made of (parted, where its
  // words are still those it was made with), never by its sentences read again for their words (OR-5203).
  static parted<L extends { text: string; kind: string } & Pick<Typed, 'update' | 'parted'> & { harm?: true }>(
    line: L): (L & { update?: true })[] {
    const out = { ...line }, parts = line.parted;
    delete out.parted;
    if (this.updated(line)) { return [{ ...out, update: true as const }]; }
    if (!parts || parts.made !== line.text) { return [out]; }
    return parts.told ? [{ ...out, text: parts.told }, { ...out, text: parts.logged, update: true as const }]
      : [{ ...out, update: true as const }];
  }
  static clauses(sentence: string): number { return 1 + ClauseLoad.of(sentence).joints; }
  static clausesOf(lines: readonly string[]): number {
    return lines.flatMap(l => Sentences.split(l)).reduce((n, s) => n + this.clauses(s), 0);
  }
  // A ring that sounds, never "a ring of green bronze", the thing worn (OR-9440: the census had heard the oak's ring
  // taken from its roots, and sold). Whoever is told to be here is seen; a snore, a breath and a whistle are heard; and
  // a load is felt by how the company goes under it (OR-13524: all four had been read as reaching nobody). A hand of
  // stone, or a beetle "as big as a hand", is seen (29 December: twelve sentences of the barrow had been read as felt).
  private static readonly lexicon: Record<Sense, RegExp> = {
    sight: new RegExp(String.raw`\b(see|sees|seen|saw|look|looks|looking|watch|watches|watching|light|lit|torch|`
      + String.raw`candle|lamp|glint|gleam|gleams|shine|shines|shining|glow|glows|bright|dim|shadow|shadows|`
      + String.raw`grey|gray|green|black|white|red|blue|gold|golden|pale|brown|painted|read|reads|written|`
      + String.raw`letters|mark|marks|chalked|blood|catches your light|in sight|visible|shows|show|(?:is|are) here)\b`, 'i'),
    sound: new RegExp(String.raw`\b(hear|hears|heard|sound|sounds|hum|hums|humming|drip|drips|dripping|slap|`
      + String.raw`scrape|scrapes|ring(?! of\b)|rings(?! of\b)|echo|echoes|whisper|whispers|call|calls|called|cry|cries|shout|shouts|`
      + String.raw`sing|sings|song|silence|silent|quiet|noise|creak|creaks|clatter|bell|says|said|ask|asks|hiss|`
      + String.raw`hisses|growl|growls|bark|barks|barking|snoring|breathing|whistle|whistles|without a sound|hums to herself)\b`, 'i'),
    smell: /\b(smell|smells|smelt|reek|reeks|stink|stinks|scent|odour|odor|whiff|smoke-sweet|musty)\b/i,
    touch: new RegExp(String.raw`\b(feel|feels|felt|cold|warm|wet|damp|draught|draft|wind|underfoot|rough|smooth|`
      + String.raw`touch|touches|(?<!\b(?:stone|a) )hand|cheek|under your|brushes|chill|heat|grip|weight|heavy|drags at you|go easier)\b`, 'i'),
    taste: /\b(taste|tastes|tasted|tongue|bitter|sweet|salt on your lips)\b/i,
  };
  // Each sentence of a line, with the senses read in it. What is said is heard to the end of the speech, not its first
  // sentence alone ("‘You’re back. Tell me.’": the second had been read as reaching nobody).
  static heard(line: string): { text: string; senses: Sense[] }[] {
    const said = SpeechTurns.spans(line).filter(s => s.quoted);
    let at = 0;
    return Sentences.split(line).map(text => {
      const from = line.indexOf(text, at);
      at = from + text.length;
      return { text, senses: said.some(s => from > s.from && from <= s.to) ? ['sound' as const] : this.senses(text) };
    });
  }
  // Whether a sentence tells what was, as a place's history does ("The Barrow-Kin burned their first dead"), in a
  // telling that is all of what is: told knowledge, which reaches the company by no sense. By its past verb: one of
  // those here, or one in -ed with what it was done to after it (never a look: "skins are stretched on frames").
  private static readonly past = new RegExp(String.raw`\b(?:was|were|had|did|went|came|gave|held|bet|swore|let|built|`
    + String.raw`(?<!(?:is|are|been|be|being|a|an|the|and|have|has) )[a-z]+ed (?:the|an?|their|his|her|its|your|it|them|him|you))\b`);
  static history(sentence: string): boolean { return this.past.test(sentence) || /^Once\b/.test(sentence); }
  static senses(sentence: string): Sense[] {
    if (/^[‘'“"]/.test(sentence.trim())) { return ['sound']; }
    return (Object.keys(this.lexicon) as Sense[]).filter(s => this.lexicon[s].test(sentence));
  }
}
