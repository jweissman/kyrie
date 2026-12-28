// The exposition census as a page to read (scripts/census/exposition.ts): its tables, worklist and examples.
import type { ExpositionRead } from './exposition';
import type { TaughtRead } from './taught';

type Scope = ExpositionRead['corpus'];
type Cell = Scope['channels']['narration'];
export class ExpositionReport {
  static pct(part: number, whole: number): string { return `${(100 * part / Math.max(1, whole)).toFixed(1)} %`; }
  private static pad(cells: (string | number)[], widths: number[]): string {
    return cells.map((c, i) => i ? String(c).padStart(widths[i] ?? 10) : String(c).padEnd(widths[0] ?? 12)).join(' ');
  }

  private static row(name: string, c: Cell): string {
    return this.pad([name, c.sentences, c.words, c.marked, this.pct(c.marked, c.sentences), c.past,
      this.pct(c.marked + c.past, c.sentences), this.pct(c.sensed, c.sentences), this.pct(c.other, c.sentences)],
    [12, 9, 9, 8, 8, 8, 10, 8, 8]);
  }

  static scope(title: string, s: Scope): string[] {
    const n = s.channels.narration, sp = s.channels.speech, share = s.narratorShare;
    return [`${title}`,
      this.pad(['', 'sentences', 'words', 'marked', 'share', 'past', 'both', 'sensed', 'other'],
        [12, 9, 9, 8, 8, 8, 10, 8, 8]),
      this.row('narration', n), this.row('speech', sp), this.row('note', s.channels.note),
      this.row('(endings)', s.after),
      `  of the words told on the scene, speech is ${this.pct(sp.words, n.words + sp.words)}`,
      `  expository words: narration ${n.markedWords} marked + ${n.pastWords} past; speech ${sp.markedWords} marked + `
      + `${sp.pastWords} past; notes ${s.channels.note.markedWords} marked`,
      `  the narrator's share of the exposition, in words: ${this.pct(share.marked, 1)} marked; `
      + `${this.pct(share.both, 1)} marked and past; ${this.pct(share.withNotes, 1)} marked, the notes counted with `
      + 'the narrator',
      '  by family (sentences; narration / speech / note): ' + Object.entries(s.families)
        .map(([f, c]) => `${f} ${c.narration}/${c.speech}/${c.note}`).join(' · '), ''];
  }

  static taught(title: string, t: TaughtRead): string[] {
    return [`${title}: ${t.sites} teaching sites; in play, a person ${this.pct(t.personShare, 1)}, words in the `
      + `telling ${this.pct(t.wordsShare, 1)}, the narrator ${this.pct(t.narratorShare, 1)}; a document `
      + `${t.by.document}, the start ${t.by.start}`,
    ...Object.entries(t.how).sort((a, b) => b[1] - a[1]).map(([how, n]) => `  ${String(n).padStart(6)}  ${how}`), ''];
  }

  private static files(title: string, rows: ExpositionRead['top']): string[] {
    return [title, ...rows.map(f => `  ${String(f.marked).padStart(4)} marked (${String(f.markedWords).padStart(5)} `
      + `words) + ${String(f.past).padStart(4)} past of ${String(f.sentences).padStart(5)} narrated  ${f.file}`), ''];
  }

  private static shown(title: string, rows: ExpositionRead['worklist']): string[] {
    return [title, ...rows.map(s => `  ${s.file}:${s.line} [${s.marks.join(' ')}]\n      ${s.text}`), ''];
  }

  static text(r: ExpositionRead): string {
    return [`Exposition census: ${r.files} files. marked: one of six families of markers (before, age, custom, made, `
      + 'hearsay, cause); past: the simple past alone; both: either.', '',
    ...this.scope('The whole corpus', r.corpus), ...this.scope('The first hour (origins, generation, voice)', r.firstHour),
    ...this.files('Narration carrying the most marked exposition, whole corpus', r.top),
    ...this.files('Narration carrying the most marked exposition, first hour', r.topFirstHour),
    ...this.shown('A worklist: narrated exposition in the first hour, to move into somebody’s mouth', r.worklist),
    ...this.shown('Speech that carries exposition already, first hour', r.spoken),
    ...this.taught('The teachers of the company’s facts, whole corpus', r.taught),
    ...this.taught('The teachers of the company’s facts, first hour', r.taughtFirstHour)].join('\n');
  }
}
