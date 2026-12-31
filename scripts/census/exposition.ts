#!/usr/bin/env bun
// The carriers of the story (the owner, 28 December: "moving exposition into dialogue, let people carry the story and
// for the descriptive/environmental prose voice itself to be less directly expository"). Every authored sentence of
// the corpus, by the channel that carries it (ProseChannels: the narrator, somebody's speech, the Book's notes) and
// by the kind of thing it tells (ExpositionMarks): exposition (history, age, cause, custom, lore: things nobody
// standing there could perceive), something sensed, or other. Read over the whole corpus and over the first hour's
// share of it (data/origins, data/generation, data/voice). An Ending's words are told after the play and are
// counted apart.
// Its readings: the expository share of narration and of speech; the narrator's share of the exposition, in words;
// the files where narration carries the most; a worklist of narrated exposition in the first hour, and speech that
// carries exposition already; and the teacher of each of the company's facts, a person or the narrator (Taught).
// It changes nothing and holds no ratchet.
//
// The classifier, judged by hand on 28 December after two tunings, on 80 sentences of narration and speech it had
// not been tuned on (`--sample=30 --seed=11`; a first draw, `--seed=7`, was judged before the second tuning and
// came out alike). A sentence counts as exposition where it tells history, age, cause, custom or lore that nobody
// standing there could perceive.
// - marked (the six families): 27 of 30 flagged were exposition, 90 % (narration 11 of 13, speech 16 of 17); 25 of
//   30 if a cause that is only the narrator's wit is not counted. Wrong: a cause in plain sight ("Abel stands up
//   too, because she has"), "each spring" of water, "the town says" of a promise.
// - past (the simple past alone): 12 of 20, 60 %, and unlike by channel: speech 9 of 13, narration 3 of 7. With
//   the first draw, 23 of 40: speech 19 of 27, narration 4 of 13. In narration the past is mostly a clause of a
//   present scene ("the shelf where the jar stood"), not history.
// - unflagged: 2 or 3 of 30 were exposition it missed (4 or 5 of 60 with the first draw): history in the present
//   perfect ("has absconded", "has been told who you are"), a bare past ("And he burned children"), and news of
//   elsewhere in the plain present.
// So the marked counts are a floor that is nearly all exposition and perhaps a quarter of all there is; the past
// counts are fair for speech and poor for narration. The draws are small: each share is good to about ten points.
//   bun scripts/census/exposition.ts [--json] [--top=15] [--sample=30 --seed=7]
import '../../src/boot/preload';
import { ExpositionMarks } from './exposition-marks';
import { ExpositionReport } from './exposition-report';
import { type Carried, type Channel, ProseChannels } from './prose-channels';
import { Taught, type TaughtRead } from './taught';

interface Judged extends Carried { marks: string[]; tier?: 'marked' | 'past'; sensed: boolean }
interface Cell { sentences: number; words: number; marked: number; markedWords: number; past: number;
  pastWords: number; sensed: number; other: number }
interface Scope { channels: Record<Channel, Cell>; after: Cell; families: Record<string, Record<Channel, number>>;
  narratorShare: { marked: number; both: number; withNotes: number } }
interface FileRow { file: string; sentences: number; marked: number; markedWords: number; past: number }
interface Shown { file: string; line: number; marks: string[]; text: string }
export interface ExpositionRead { files: number; corpus: Scope; firstHour: Scope; top: FileRow[];
  topFirstHour: FileRow[]; worklist: Shown[]; spoken: Shown[]; taught: TaughtRead; taughtFirstHour: TaughtRead }

export class Exposition {
  static readonly channels: Channel[] = ['narration', 'speech', 'note'];

  static judged(files: string[]): Judged[] {
    return files.flatMap(f => ProseChannels.read(f)).map(c => {
      const marks = ExpositionMarks.marks(c.text);
      return { ...c, marks, tier: !marks.length ? undefined : marks[0] === 'past' ? 'past' : 'marked',
        sensed: !marks.length && ExpositionMarks.told(c.text) === 'sensed' };
    });
  }

  private static words(rows: Judged[]): number { return rows.reduce((n, r) => n + r.words, 0); }

  private static cell(rows: Judged[]): Cell {
    const marked = rows.filter(r => r.tier === 'marked'), past = rows.filter(r => r.tier === 'past');
    const sensed = rows.filter(r => r.sensed).length;
    return { sentences: rows.length, words: this.words(rows), marked: marked.length, markedWords: this.words(marked),
      past: past.length, pastWords: this.words(past), sensed,
      other: rows.length - marked.length - past.length - sensed };
  }

  static scope(all: Judged[]): Scope {
    const played = all.filter(r => !r.after);
    const channels = Object.fromEntries(this.channels.map(c => [c, this.cell(played.filter(r => r.channel === c))])) as
      Record<Channel, Cell>;
    const families: Scope['families'] = {};
    for (const r of played) {
      for (const f of r.marks) {
        const row = families[f] ??= { narration: 0, speech: 0, note: 0 };
        row[r.channel]++;
      }
    }
    const n = channels.narration, s = channels.speech, b = channels.note;
    return { channels, after: this.cell(all.filter(r => r.after)), families, narratorShare: {
      marked: n.markedWords / Math.max(1, n.markedWords + s.markedWords),
      both: (n.markedWords + n.pastWords) / Math.max(1, n.markedWords + n.pastWords + s.markedWords + s.pastWords),
      withNotes: (n.markedWords + b.markedWords) / Math.max(1, n.markedWords + b.markedWords + s.markedWords) } };
  }

  static top(all: Judged[], count: number): FileRow[] {
    const rows = new Map<string, FileRow>();
    for (const r of all.filter(x => x.channel === 'narration' && !x.after)) {
      const row = rows.get(r.file) ?? { file: r.file, sentences: 0, marked: 0, markedWords: 0, past: 0 };
      row.sentences++;
      if (r.tier === 'marked') { row.marked++; row.markedWords += r.words; }
      if (r.tier === 'past') { row.past++; }
      rows.set(r.file, row);
    }
    return [...rows.values()].sort((a, b) => b.marked - a.marked || b.past - a.past).slice(0, count);
  }

  // A spread of sentences over their files, the files with the most first, one from each in turn: the longest of
  // a file's first, as the ones that tell the most.
  static spread(rows: Judged[], count: number): Shown[] {
    const byFile = new Map<string, Judged[]>();
    for (const r of rows) { byFile.set(r.file, [...byFile.get(r.file) ?? [], r]); }
    const lists = [...byFile.values()].sort((a, b) => b.length - a.length)
      .map(l => l.sort((a, b) => b.marks.length - a.marks.length || b.words - a.words));
    const out: Shown[] = [];
    for (let turn = 0; out.length < count && lists.some(l => l.length > turn); turn++) {
      for (const l of lists) {
        const r = l[turn];
        if (r && out.length < count) { out.push({ file: r.file, line: r.line, marks: r.marks, text: r.text }); }
      }
    }
    return out;
  }

  static read(top = 15): ExpositionRead {
    const files = ProseChannels.files(), all = this.judged(files);
    const first = all.filter(r => ProseChannels.firstHour.test(r.file));
    const marked = first.filter(r => r.tier === 'marked' && !r.after), sites = Taught.sites(files);
    return { files: files.length, corpus: this.scope(all), firstHour: this.scope(first), top: this.top(all, top),
      topFirstHour: this.top(first, top),
      worklist: this.spread(marked.filter(r => r.channel === 'narration' && r.words >= 8), 25),
      spoken: this.spread(marked.filter(r => r.channel === 'speech' && r.words >= 10 && r.words <= 40), 10),
      taught: Taught.read(sites),
      taughtFirstHour: Taught.read(sites.filter(s => ProseChannels.firstHour.test(s.file))) };
  }

  // So many of some sentences, the same ones for the same seed: those whose keyed hash is least.
  private static drawn(rows: Judged[], count: number, seed: number): Shown[] {
    return rows.map(r => ({ r, key: Bun.hash(`${seed}:${r.file}:${r.line}:${r.text}`) }))
      .sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0).slice(0, count)
      .map(({ r }) => ({ file: r.file, line: r.line, marks: [r.channel, ...r.marks], text: r.text }));
  }

  // Sentences to judge by hand, drawn by a seed: so many the six families flag, as many nothing flags, and two
  // thirds as many the simple past alone flags; narration and speech of the play, never notes or endings.
  static sample(count: number, seed: number): Record<string, Shown[]> {
    const all = this.judged(ProseChannels.files()).filter(r => r.channel !== 'note' && !r.after && r.words >= 4);
    return { marked: this.drawn(all.filter(r => r.tier === 'marked'), count, seed),
      past: this.drawn(all.filter(r => r.tier === 'past'), Math.round(count * 2 / 3), seed),
      unflagged: this.drawn(all.filter(r => !r.tier), count, seed) };
  }

  private static value(args: string[], name: string, otherwise: number): number {
    return Number(args.find(a => a.startsWith(`--${name}=`))?.split('=')[1] ?? otherwise);
  }

  static main(args: string[]): number {
    if (args.some(a => a.startsWith('--sample'))) {
      const drawn = this.sample(this.value(args, 'sample', 30), this.value(args, 'seed', 7));
      for (const [group, rows] of Object.entries(drawn)) {
        console.log(`== ${group}`);
        rows.forEach((r, i) => { console.log(`${i + 1}. [${r.marks.join(' ')}] ${r.file}:${r.line}\n   ${r.text}`); });
      }
      return 0;
    }
    const read = this.read(this.value(args, 'top', 15));
    console.log(args.includes('--json') ? JSON.stringify(read, null, 2) : ExpositionReport.text(read));
    return 0;
  }
}
if (import.meta.main) { process.exit(Exposition.main(process.argv.slice(2))); }
