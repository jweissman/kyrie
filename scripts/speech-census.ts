#!/usr/bin/env bun
// The prose rules on dialogue over every speech line of the corpus (OR-2502; src/presentation/speech-prose.ts): how
// many faults of each rule in the corpus and in what every first hour meets, the overused words and their rates, and an
// editor's worklist, the files with the most first. The ratchet is test/small/speech-prose; `bin/kyrie lint --verbose`
// names each line.
//   bun scripts/speech-census.ts [--rule=cluster|overused|run-on|list|clutter] [--first-hour] [--top=20] [--words]
import '../src/boot/preload';
import { SpeechCorpus } from '../src/cli/speech-corpus';
import { SpeechLint } from '../src/cli/speech-lint';
import { SpeechProse } from '../src/presentation/speech-prose';

export class SpeechCensus {
  static main(args: string[]): number {
    const rule = args.find(a => a.startsWith('--rule='))?.slice(7);
    const top = Number(args.find(a => a.startsWith('--top='))?.slice(6) ?? 20);
    const all = SpeechCorpus.lines(), overused = SpeechLint.overused(all);
    const census = SpeechLint.census(SpeechLint.faults(all, overused));
    console.log(`${all.length} speech lines; corpus ${JSON.stringify(census.corpus)}`);
    console.log(`first hour ${JSON.stringify(census.firstHour)}`);
    if (args.includes('--words')) {
      for (const w of SpeechProse.overused(all.map(l => l.text))) { console.log(`  ${w.word} ${w.per10k.toFixed(1)}`); }
    }
    const faults = SpeechLint.faults(args.includes('--first-hour') ? all.filter(l => SpeechCorpus.firstHour.test(l.file))
      : all, overused).filter(f => !rule || f.rule === rule);
    for (const f of faults.slice(0, rule ? top : 0)) {
      console.log(`${f.file}:${f.line} ${f.rule} [${f.match}] ${f.sentence.slice(0, 110)}`);
    }
    return 0;
  }
}
if (import.meta.main) { process.exit(SpeechCensus.main(process.argv.slice(2))); }
