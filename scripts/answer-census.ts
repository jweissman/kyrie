#!/usr/bin/env bun
// How long a talk's answer is, over what every first hour meets (the owner, 29 November: "just asking someone what they
// were doing turned into CLOVIS telling / the engine narrating 10 sentences of content. We really need to prune things
// back"). Every topic's answer (a Topic's Says in the Kyr of the origins, the generation templates and the voice
// tables) and every answer a table gives a person to say when asked (an occupation's talk), each counted in sentences,
// the narration round the words with them, as the talk page shows them. An answer to "what are you doing" is one or two
// sentences: what they are doing, and at most one detail that matters; the rest is a further ask. A ratchet holds the
// mean and the answers past three sentences (test/small/answer-length), which may only fall.
//   bun scripts/answer-census.ts [--show=10]
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Sentences } from '../src/presentation/sentences';

export interface Answer { file: string; topic: string; text: string; sentences: number }
export class AnswerCensus {
  static readonly firstHour = /^data\/(origins|generation|voice)\//;
  static readonly long = 3;
  static files(): string[] {
    return [...new Glob('data/{origins,generation,voice}/**/*.{kyr,kyrt}').scanSync('.'),
      'data/generation/scenes/occupations.json'].sort();
  }
  static sentences(text: string): number { return Sentences.split(text.trim()).length; }
  // A topic's answer: the Says within its block (the first after the Topic's line, before the block closes).
  static kyr(file: string): Answer[] {
    const rows = readFileSync(file, 'utf8').split('\n'), out: Answer[] = [];
    rows.forEach((row, i) => {
      const topic = /^\s*Topic (\S+) with /.exec(row);
      if (!topic) { return; }
      for (let j = i + 1; j < Math.min(rows.length, i + 6); j++) {
        const says = /^\s*Says "((?:[^"\\]|\\.)*)"/.exec(rows[j]!);
        if (says) { out.push({ file, topic: topic[1]!, text: says[1]!, sentences: this.sentences(says[1]!) }); break; }
        if (/^\s*}/.test(rows[j]!)) { break; }
      }
    });
    return out;
  }
  // What an occupation's worker says of their work when asked (CommunityWriter's "Ask … about their work").
  static occupations(file: string): Answer[] {
    const d = JSON.parse(readFileSync(file, 'utf8')) as { occupations: Record<string, { talk?: string[] }> };
    return Object.entries(d.occupations).flatMap(([k, o]) => (o.talk ?? [])
      .map((text, i) => ({ file, topic: `${k}.talk.${i}`, text, sentences: this.sentences(text) })));
  }
  static answers(): Answer[] {
    return this.files().flatMap(f => f.endsWith('.json') ? this.occupations(f) : this.kyr(f));
  }
  static read(answers = this.answers()): { answers: number; mean: number; long: Answer[] } {
    const mean = answers.reduce((n, a) => n + a.sentences, 0) / Math.max(1, answers.length);
    return { answers: answers.length, mean: Math.round(mean * 100) / 100,
      long: answers.filter(a => a.sentences > this.long).sort((a, b) => b.sentences - a.sentences) };
  }
  static main(args: string[]): number {
    const show = Number(args.find(a => a.startsWith('--show='))?.slice(7) ?? 10), r = this.read();
    console.log(`${r.answers} answers · ${r.mean} sentences an answer · ${r.long.length} past ${this.long}`);
    for (const a of r.long.slice(0, show)) { console.log(`  [${a.sentences}] ${a.file} ${a.topic}: ${a.text.slice(0, 160)}`); }
    return 0;
  }
}
if (import.meta.main) { process.exit(AnswerCensus.main(process.argv.slice(2))); }
