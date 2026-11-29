import { SpeechProse, type SpeechFault, type SpeechRule } from '../presentation/speech-prose';
import { SpeechCorpus, type SpeechLine } from './speech-corpus';
import type { Finding } from './kyr-lint';

export type SpeechCount = Record<SpeechRule, number>;
// The census of the rules over speech lines: each line's faults, the corpus's overused words taken from the lines
// themselves unless given, and how many faults by rule.
export class SpeechLint {
  static faults(lines: readonly SpeechLine[], overused = this.overused(lines)): (SpeechLine & SpeechFault)[] {
    return lines.flatMap(l => SpeechProse.faults(l.text, overused).map(f => ({ ...l, ...f })));
  }
  static overused(lines: readonly SpeechLine[]): Set<string> {
    return new Set(SpeechProse.overused(lines.map(l => l.text)).map(w => w.word));
  }
  static count(faults: readonly SpeechFault[]): SpeechCount {
    const out = Object.fromEntries(SpeechProse.rules.map(r => [r, 0])) as SpeechCount;
    for (const f of faults) { out[f.rule]++; }
    return out;
  }
  // The corpus's and the first hour's counts: the first hour read against the corpus's overused words.
  static census(faults = this.faults(SpeechCorpus.lines())): { corpus: SpeechCount; firstHour: SpeechCount } {
    const firstHour = faults.filter(f => SpeechCorpus.firstHour.test(f.file));
    return { corpus: this.count(faults), firstHour: this.count(firstHour) };
  }
  // As advice for `bin/kyrie lint`: each fault at its line. Advice fails nothing; the ratchet holds the counts.
  static findings(faults = this.faults(SpeechCorpus.lines())): Finding[] {
    return faults.map(f => ({ level: 'advice', check: `speech ${f.rule}`,
      where: `${f.file}:${f.line}`, message: `${f.match}: "${f.sentence.slice(0, 90)}"` }));
  }
}
