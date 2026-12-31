#!/usr/bin/env bun
// Words kept back (data/editorial/reserved-words.json; DR-227, DR-525): the unlovely, foul in the mouth whatever they
// mean, and the worn, which the corpus says until they mean nothing. Each has an allowance in one adventure, or in one
// of the shared tables every game reads (the origins, the generation tables, the rules); what is said past it is
// counted, by word and by adventure, for an editor to work down, and held by a ratchet (test/small/sound).
//   bun scripts/sound/reserved-words.ts [--word=ledger] [--top=20]
import '../../src/boot/preload';
import list from '../../data/editorial/reserved-words.json';
import { HeardProse, type Heard } from './heard';
import { Scansion } from './scansion';
import { SoundReport } from './sound-report';

// over: how many times past its allowance a word is said in one part of the corpus.
export interface Over { word: string; part: string; said: number; most: number; over: number }
export class ReservedWords {
  static readonly kept: { word: string; most: number }[] = [
    ...list.unlovely.words.map(word => ({ word, most: list.unlovely.most })),
    ...list.worn.map(w => ({ word: w.word, most: w.most }))];
  private static readonly listed = new Set(this.kept.map(k => k.word));
  // An adventure by its folder; a shared table by its own (data/generation, data/voice).
  static part(file: string): string {
    return /^data\/adventures\/([^/]+)\//.exec(file)?.[1] ?? /^data\/([^/]+)\//.exec(file)?.[1] ?? 'data';
  }
  // A word as the list has it: its plural and its -ed and -ing are the same word (chalked, seals).
  static stem(word: string): string {
    const w = word.toLowerCase().replace(/[’']s$/, '');
    for (const cut of [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ed$/, ''), w.replace(/d$/, ''),
      w.replace(/ing$/, ''), w.replace(/ies$/, 'y'), w.replace(/ied$/, 'y')]) {
      if (this.listed.has(cut)) { return cut; }
    }
    return w;
  }
  static of(heard: Heard[]): Over[] {
    const said = new Map<string, number>(), most = new Map(this.kept.map(k => [k.word, k.most]));
    for (const h of heard) {
      for (const w of Scansion.words(h.sentence)) {
        const stem = this.stem(w);
        if (most.has(stem)) { const key = `${stem}\t${this.part(h.file)}`; said.set(key, (said.get(key) ?? 0) + 1); }
      }
    }
    return [...said].map(([key, n]) => {
      const [word, part] = key.split('\t') as [string, string];
      return { word, part, said: n, most: most.get(word)!, over: Math.max(0, n - most.get(word)!) };
    }).filter(o => o.over > 0).sort((a, b) => b.over - a.over);
  }
  static count(heard = HeardProse.corpus(false)): number { return this.of(heard).reduce((n, o) => n + o.over, 0); }
  static run(args: string[]): void {
    const word = SoundReport.flag(args, 'word'), top = Number(SoundReport.flag(args, 'top') ?? 20);
    const over = this.of(HeardProse.corpus(false)).filter(o => !word || o.word === word);
    const by = new Map<string, number>();
    over.forEach(o => by.set(o.word, (by.get(o.word) ?? 0) + o.over));
    console.log(`${over.reduce((n, o) => n + o.over, 0)} said past their allowance\n`);
    console.log([...by].sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', '));
    console.log();
    over.slice(0, top).forEach(o => {
      console.log(`${o.word.padEnd(10)} ${o.part.padEnd(24)} ${o.said} said, ${o.most} allowed`);
    });
  }
}
if (import.meta.main) { ReservedWords.run(process.argv.slice(2)); }
