import { ClauseLoad } from './clause-load';
import { ProseLint } from './prose-lint';
import { Sentences } from './sentences';
import { SpeechTurns } from './speech-turns';
import { Typography } from './typography';
import { SpeechWords } from './speech-words';
import { SpeechClutter } from './speech-clutter';

// Prose rules on what people say (OR-2502, the owner's play of 29 November: "We should also impose prose rules (what we
// can statically analyze anyway) on the dialogue. No cluster words, avoid overused words in the corpus, avoid sentences
// with clutter and flotsam and run-ons and endless lists"). Read over the words said (between the marks; an unmarked
// line whole), sentence by sentence, never the narration around them. Each rule is a census held by a ratchet
// (test/small/speech-prose) and advice in `bin/kyrie lint` naming the line (SpeechLint); doc/authoring/plain-prose.md
// says them with an example each.
// - cluster: the words that name nothing (whatever, something, someone…) and the "as if" tic, the first hour's empty-
//   words lists (scripts/empty-words.ts reads the same list), and the prose lint's banned expressions;
// - overused: the content words said most across the corpus, past a rate per 10,000 words said (see overused);
// - run-on: a sentence of more than 20 words, or of more than three clauses (ClauseLoad's joints);
// - list: three or more items coordinated in one sentence ("rope, oil and a lamp"; "and … and … and");
// - clutter: hedges, filler and stacked adverbs (src/presentation/speech-clutter.ts, each word with why).
export type SpeechRule = 'cluster' | 'overused' | 'run-on' | 'list' | 'clutter';
export interface SpeechFault { rule: SpeechRule; sentence: string; match: string }

export class SpeechProse {
  static readonly rules: SpeechRule[] = ['cluster', 'overused', 'run-on', 'list', 'clutter'];
  static readonly indeterminate =
    /\b(whatever|something|somewhere|someone|somebody|some sort of|some kind of)\b|\b(nobody|no one) in particular\b/i;
  static readonly simile = /\bas (if|though)\b/i;
  static readonly runOn = { words: 20, joints: 3 };
  private static readonly hedges = new RegExp(`\\b(?:${SpeechClutter.words.map(w => ProseLint.escape(w.word))
    .join('|')})\\b(?! than)`, 'i');
  // Preference, not a hedge: "I'd rather", "would rather".
  private static readonly preferring = /(?:['’]d|would|had) rather$/i;
  // The words said in a line: what is between its marks, or, unmarked, the whole of it; as sentences.
  // A template's placeholders ({road}) and bare identifiers (road_clear) are not words anyone says: each is read as a
  // name (Ka), which no rule counts, where read as itself it had counted a kit's role names as overused (the Ash's
  // Count kit, 29 November).
  static said(text: string): string[] {
    const line = Typography.curl(text).replace(/\{[^{}]*\}|\b\w+_\w+\b/g, 'Ka');
    const quoted = SpeechTurns.spans(line).filter(s => s.quoted);
    const words = quoted.length ? quoted.map(s => line.slice(s.from + 1, s.to).trim()) : [line];
    return words.flatMap(w => Sentences.split(w)).map(s => s.replace(/[,;:—–\s]+$/, '').trim()).filter(Boolean);
  }
  // A line's faults by every rule but overused, which needs the corpus (see overused).
  static faults(text: string, overused?: ReadonlySet<string>): SpeechFault[] {
    return this.said(text).flatMap(sentence => [...this.cluster(sentence), ...this.runOns(sentence),
      ...this.lists(sentence), ...this.clutter(sentence), ...overused ? this.worn(sentence, overused) : []]);
  }
  static cluster(sentence: string): SpeechFault[] {
    const m = this.indeterminate.exec(sentence) ?? this.simile.exec(sentence);
    const banned = ProseLint.source(sentence).map(f => f.match);
    return [...m ? [m[0]] : [], ...banned].map(match => ({ rule: 'cluster' as const, sentence, match }));
  }
  static runOns(sentence: string): SpeechFault[] {
    const { words, joints } = ClauseLoad.of(sentence);
    return words > this.runOn.words || joints > this.runOn.joints
      ? [{ rule: 'run-on', sentence, match: `${words} words, ${joints + 1} clauses` }] : [];
  }
  // Three or more items coordinated: a run of commas whose last part is coordinated ("A, B and C", "A, B, or C"), or a
  // conjunction said twice in one part ("A and B and C").
  static lists(sentence: string): SpeechFault[] {
    const parts = sentence.split(/\s*,\s*/), conj = /^(?:and|or|nor)\b/i, inner = /\s(?:and|or|nor)\s/i;
    for (let i = 0; i < parts.length; i++) {
      if (/\b(and|or|nor)\b.*\b\1\b/i.test(parts[i]!)) { return [this.listed(sentence, parts[i]!)]; }
      for (let j = i + 1; j < parts.length; j++) {
        const last = parts[j]!, items = j - i + 1 + (inner.test(` ${last}`) && !conj.test(last) ? 1 : 0);
        if (parts.slice(i, j + 1).some(p => p.split(/\s+/).length > 6)) { break; }
        if ((conj.test(last) || inner.test(` ${last}`)) && items >= 3) {
          return [this.listed(sentence, parts.slice(i, j + 1).join(', '))];
        }
      }
    }
    return [];
  }
  private static listed(sentence: string, match: string): SpeechFault { return { rule: 'list', sentence, match }; }
  static clutter(sentence: string): SpeechFault[] {
    const hedge = this.hedges.exec(sentence), preferred = hedge && /^rather$/i.test(hedge[0])
      && this.preferring.test(sentence.slice(0, hedge.index + hedge[0].length));
    const stacked = [...sentence.matchAll(/\b(\w{3,}ly),? (?:and )?(\w{3,}ly)\b/gi)]
      .find(m => ![m[1]!, m[2]!].some(w => SpeechClutter.notAdverbs.has(w.toLowerCase())));
    return [...hedge && !preferred ? [hedge[0]] : [], ...stacked ? [stacked[0]] : []]
      .map(match => ({ rule: 'clutter' as const, sentence, match }));
  }
  // The overused words a sentence says, each once.
  static worn(sentence: string, overused: ReadonlySet<string>): SpeechFault[] {
    return [...new Set(this.words(sentence).filter(w => overused.has(w)))]
      .map(match => ({ rule: 'overused' as const, sentence, match }));
  }
  // A sentence's content words, lower case: four letters or more, and not among the words every sentence needs.
  static words(sentence: string): string[] {
    return (sentence.toLowerCase().replace(/’/g, "'").match(/\p{L}+(?:'\p{L}+)*/gu) ?? [])
      .filter(w => w.length >= 3 && !SpeechWords.common.has(w));
  }
  // The content words said more than `rate` times in 10,000 words said across the lines given, most said first.
  static overused(lines: readonly string[], rate = SpeechWords.rate): { word: string; per10k: number }[] {
    const counts = new Map<string, number>();
    let total = 0;
    for (const s of lines.flatMap(l => this.said(l))) {
      total += s.split(/\s+/).filter(Boolean).length;
      for (const w of this.words(s)) { counts.set(w, (counts.get(w) ?? 0) + 1); }
    }
    return [...counts].map(([word, n]) => ({ word, per10k: total ? 10000 * n / total : 0 }))
      .filter(w => w.per10k > rate).sort((a, b) => b.per10k - a.per10k);
  }
}
