#!/usr/bin/env bun
// The words a first hour reads (the owner, 29 November, after playing the Spectrum: "we are way too wordy … take an axe
// to most existing prose and ruthlessly streamline it. Just the facts"). A life made by the engine's own creation on
// the reference seed and followed by the page's leads alone (FirstHour, HonestPlayer: through the town, up into the old
// woods and down under the fallen stones), and after each move what the page and the terminal tell of it, as the
// terminal's scene tells it (TerminalScene: one presentation, TM-03): the opening's pages, an arrival's glance, what
// came of an act. Counted whole: the words read, the lines they came in, the sentences a move told. The experience
// gate holds the words read (scripts/quality: words), which may only fall; the rest is said beside it.
// And a talk's answer apart (the owner, 29 November: "just asking someone what they were doing turned into … the
// engine narrating 10 sentences of content"): the sentences told after each thing said to someone, on the mean
// (answer), which may only fall too.
//   bun scripts/quality/words-read.ts [--calling=warrior] [--moves=40] [--show] [--answers]
import '../../src/boot/preload';
import { FirstHour } from '../../test/support/first-hour';
import { HonestPlayer } from '../../test/support/honest-player';
import { TerminalScene, type Turned } from '../../src/cli/terminal-scene';
import { Typography } from '../../src/presentation/typography';
import { Sentences } from '../../src/presentation/sentences';
import type { Reading } from './walk-timings';

// answers: each talk's answer (a move that said something to someone: what the exchange told after it), its sentences.
export interface Read { words: number; lines: number; sentences: number; moves: number; told: string[];
  answers: { said: string; sentences: number; lines: string[] }[] }
export class WordsRead {
  static readonly calling = 'warrior';
  static readonly moves = 40;
  static count(text: string): number { return text.split(/\s+/).filter(w => /\w/.test(w)).length; }
  static async walk(calling = this.calling, moves = this.moves): Promise<Read> {
    const { s } = await FirstHour.made(calling), h = new HonestPlayer(s), scene = new TerminalScene();
    const r: Read = { words: 0, lines: 0, sentences: 0, moves: 0, told: [], answers: [] };
    this.tell(r, h, scene, 'arrive');
    for (; r.moves < moves && s.campaign.running; r.moves++) {
      const from = h.log.length, ok = await h.step(), lines = this.tell(r, h, scene, h.glanced.leaf.moved ? 'arrive' : 'act');
      const said = h.log.slice(from).find(l => l.startsWith('  says: '));
      if (said) { r.answers.push({ said: said.slice(8), sentences: this.sentences(lines), lines }); }
      if (!ok) { break; }
    }
    return { ...r, words: r.told.reduce((k, l) => k + this.count(l), 0), lines: r.told.length };
  }
  // What the page tells of the move just made, as the terminal's scene says it: the opening's pages first, once.
  private static tell(r: Read, h: HonestPlayer, scene: TerminalScene, turned: Turned): string[] {
    const g = h.glanced, leaf = scene.leaf(h.s.campaign, g.screen, g.told), p = leaf.prologue;
    const opening = p ? [...p.beats, ...p.meeting ? [p.meeting.text] : []] : [];
    scene.lines(g.screen, leaf, turned);
    const lines = [...opening, ...scene.told.at(-1)!.lines].map(l => Typography.plain(l)).filter(l => l.trim());
    r.told.push(...lines);
    r.sentences += this.sentences(lines);
    return lines;
  }
  static sentences(lines: string[]): number { return lines.reduce((k, l) => k + Sentences.split(l).length, 0); }
  // The sentences a talk's answer told, on the mean, to a tenth.
  static answered(r: Read): number {
    return Math.round(10 * r.answers.reduce((k, a) => k + a.sentences, 0) / Math.max(1, r.answers.length)) / 10;
  }
  static async played(): Promise<Record<'words' | 'answer', Reading>> {
    const r = await this.walk(), most = [...r.answers].sort((a, b) => b.sentences - a.sentences)[0];
    return { answer: { value: this.answered(r), note: `over ${r.answers.length} answers, the longest ${most?.sentences ?? 0} `
      + `(${most?.said ?? 'none'})` },
    words: { value: r.words, note: `${r.lines} lines, ${(r.words / Math.max(1, r.lines)).toFixed(1)} words a `
      + `line, ${(r.sentences / Math.max(1, r.moves + 1)).toFixed(1)} sentences a move, over ${r.moves} moves of a `
      + `${this.calling} on ${FirstHour.seed}` } };
  }
  static async main(args: string[]): Promise<number> {
    const calling = args.find(a => a.startsWith('--calling='))?.slice(10) ?? this.calling;
    const moves = Number(args.find(a => a.startsWith('--moves='))?.slice(8) ?? this.moves);
    const r = await this.walk(calling, moves);
    if (args.includes('--show')) { console.log(r.told.join('\n')); }
    if (args.includes('--answers')) {
      for (const a of r.answers) { console.log(`[${a.sentences}] ${a.said}\n  ${a.lines.join('\n  ')}`); }
    }
    console.log(`words ${r.words} · lines ${r.lines} · words a line ${(r.words / Math.max(1, r.lines)).toFixed(1)} · `
      + `sentences ${r.sentences} · a move ${(r.sentences / Math.max(1, r.moves + 1)).toFixed(1)} · moves ${r.moves} · `
      + `an answer ${this.answered(r)} sentences over ${r.answers.length}`);
    return 0;
  }
}
if (import.meta.main) { process.exit(await WordsRead.main(process.argv.slice(2))); }
