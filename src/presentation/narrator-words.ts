import { Sentences } from './sentences';
import { SpeechTurns } from './speech-turns';
import { Typography } from './typography';
import type { Tally } from './action-feedback';

// The narrator's small reckonings of words, kept apart from its telling (narrator.ts, for the lint's limits): a line as
// words, flattened for comparing, how many words, a learned fact's gist, whether it was just said, and a resource's
// change in words.
export class NarratorWords {
  // A line as words, whatever its quotes were curled to.
  static plain(text: string): string { return text.replace(/[‘’]/g, '\'').replace(/[“”]/g, '"').trim(); }
  // "Coin: 22 → 21" reads "−1 coin (21 now)".
  static resource(t: Tally): string {
    const delta = t.to - t.from;
    return `${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${t.name.toLowerCase()} (${t.to} now)`;
  }
  // "Coin: 22 → 21", as a count's change is listed where its words are its own line.
  static listed(t: Tally): string { return `${t.name}: ${t.from} → ${t.to}`; }
  // Whether what was learned has just been said, if in the middle of a longer line (OR-30: a priest "tells you what the
  // shrine has always kept of it: what sleeps in the king's grave cannot abide the light of day; …", and "You know
  // now" said it again word for word), or an aim says it again, in its first words.
  static heard(learned: string, said: Set<string>, aims: string[]): boolean {
    const fact = NarratorWords.flat(learned), gist = NarratorWords.gist(learned).replace(/\.$/, '');
    const bare = NarratorWords.bare(learned);
    return [...said].some(l => NarratorWords.flat(l).includes(fact) || NarratorWords.quoted(l).includes(bare))
      || aims.some(a => a.startsWith(gist));
  }
  // What of a line is said, without who says it, which may stand between two sentences of it ("‘They say…,’ says
  // Samwise. ‘That is…’"); and words without their stops, by which the two are known for the same.
  private static quoted(line: string): string {
    const text = Typography.curl(line);
    return NarratorWords.bare(SpeechTurns.spans(text).filter(s => s.quoted).map(s => text.slice(s.from + 1, s.to))
      .join(' '));
  }
  private static bare(text: string): string { return NarratorWords.flat(text).replace(/[.,;:!?…]/g, ''); }
  static flat(text: string): string { return NarratorWords.plain(text).toLowerCase().replace(/\s+/g, ' ').replace(/[.!?'"]+$/, ''); }
  // What was learned, as much of it as can be acted on: its first sentence ("The way to the round tower on the
  // Sharpmunt: north from the ford, then..."), or its first part when the sentence runs long, never cut mid-thought.
  static gist(fact: string): string {
    const sentence = Sentences.first(fact).replace(/\.$/, ''), part = sentence.split(/[;:]\s/)[0]!;
    return NarratorWords.words(sentence) <= 30 ? sentence : NarratorWords.words(part) <= 30 ? part
      : `${sentence.split(/\s+/).slice(0, 24).join(' ')}…`;
  }
  static words(text: string): number { return text.split(/\s+/).length; }
}
