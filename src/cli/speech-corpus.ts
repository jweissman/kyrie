import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { SceneModules, SceneProse } from 'kyr-lang';
import { SpeechTurns } from '../presentation/speech-turns';
import { Typography } from '../presentation/typography';

// Every speech line of the corpus, where it is written (OR-2502): a string of a Kyr source (a topic's answer, a
// person's Says, an observation's words) or of a table (a greeting, a voice, a scene's line) that says words between
// marks, its author's notes aside. `firstHour`: what every first hour meets (ClauseCensus.firstHour: the origins, the
// generation tables and templates, the voice tables). Read for the prose rules on dialogue (SpeechProse), as a census
// (scripts/speech-census.ts), a ratchet (test/small/speech-prose) and advice in `bin/kyrie lint` naming the line.
export interface SpeechLine { file: string; line: number; text: string }
export class SpeechCorpus {
  static readonly firstHour = /^data\/(origins|generation|voice)\//;
  private static readonly tables = 'data/{voice,generation,origins,goings-on,kits,situations,openings}/**/*.json';
  static files(firstHour = false): string[] {
    return [...new Glob('data/**/*.{kyr,kyrt,scene}').scanSync('.'), ...new Glob(this.tables).scanSync('.')]
      .filter(f => !f.startsWith('data/assembly/') && !f.endsWith('.ir.json') && (!firstHour || this.firstHour.test(f)))
      .sort();
  }
  static lines(firstHour = false, files = this.files(firstHour)): SpeechLine[] {
    return files.flatMap(f => this.read(f)).filter(l => SpeechTurns.spans(Typography.curl(l.text)).some(s => s.quoted));
  }
  static read(file: string): SpeechLine[] {
    const text = readFileSync(file, 'utf8'), rows = text.split('\n');
    // A scene script's words told, each at its own line (OR-5635): a speaker's line is its words between marks.
    if (SceneModules.is(file)) { return SceneProse.lines(text, file).map(l => ({ file, line: l.line, text: l.text })); }
    if (/\.kyrt?$/.test(file)) {
      return rows.flatMap((row, i) => /^\s*(\/\/|#)/.test(row) ? []
        : [...row.matchAll(/"([^"\n]*[a-z][^"\n]* [^"\n]*)"/g)].map(m => ({ file, line: i + 1, text: m[1]! })));
    }
    const strings: string[] = [];
    this.walk(JSON.parse(text) as unknown, strings);
    return strings.map(s => ({ file, line: this.lineOf(rows, s), text: s }));
  }
  private static walk(v: unknown, out: string[]) {
    if (typeof v === 'string') { if (v.includes(' ')) { out.push(v); } return; }
    if (Array.isArray(v)) { v.forEach(x => this.walk(x, out)); return; }
    if (v && typeof v === 'object') {
      Object.entries(v).filter(([k]) => !/^(about|note|notes|why|evidence|_.*)$/.test(k)).forEach(([, x]) => {
        this.walk(x, out);
      });
    }
  }
  private static lineOf(rows: string[], s: string): number {
    const probe = JSON.stringify(s).slice(1, 41);
    return rows.findIndex(r => r.includes(probe)) + 1;
  }
}
