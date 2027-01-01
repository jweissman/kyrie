#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ColdPlay } from './cold-play';

// The blind runs of the reference loop's version 3 (doc/cold-play/rubric.md; the owner, 24 December: "no caps", and a
// run that fails a basic element is a failed run, with no score). Two things are said of them, never one number: how
// many got through without a basic fault, and what those scored. They had been read as "of 27 rounds that count, none
// above 60", which was version 2's of 19 December, a failed run of version 3 having no total to be read by.
//   scripts/support health plays      what the last ten that failed did fail on, by kind, the commonest first
export interface ColdRun { session: string; begun: string; passed: boolean; total?: number; faults: Fault[] }
export interface Fault { kind: string; said: string }

export class ColdRuns {
  static readonly version = 3;
  static readonly needed = 3;
  static readonly over = 60;
  // The rubric's basic elements, each as a judge's heading of a failure words it, in the order they are looked for: a
  // heading that speaks of the gold is the gold's, whatever else it says.
  static readonly kinds: readonly { kind: string; as: RegExp }[] = [
    { kind: 'the game stopped or said an error', as: /softlock|\bhang\b|\bhung\b|crash|an error/i },
    { kind: 'the gold went round, or stopped without a word',
      as: /\bgold (row )?(goes|went|going|stop|led|leads|turn|is|points)|the gold's|no gold\b/i },
    { kind: 'a loss nobody could see coming',
      as: /(could|can) (not |n't )?(have )?(see|seen)\b.*coming|lost without a word|\bunforeseen\b/i },
    { kind: 'a control did nothing',
      as: /(did|does|do|doing|to do) nothing|dead (control|press|row)|controls that/i },
    { kind: 'something happened and was not told', as: new RegExp('untold|(not|never|nothing) (told|said)|unsaid|'
      + 'without a word|say nothing|did not say|does not say|no (reason|result)', 'i') },
    { kind: 'an act did not do what it said', as: new RegExp('act that lies|acts? that|not do what|'
      + 'never (took place|happened)|says? what the world does not|cannot be kept|broke it|refuses', 'i') },
    { kind: 'the world told what was not so, or forgot', as: new RegExp('false|not so\\b|forg[eo]t|lost state|'
      + 'still (there|here|hang|free)|contradict|two (damages|reckonings)|wrong|then up|then burns|has one|cannot\\.|stale|'
      + 'does not hold|as if|does not know|lost and found|is missing|of things never|not there', 'i') },
  ];
  static readonly other = 'of no kind its judge named';
  // A false or a lost state so called by its judge is one, however the heading goes on, but where it is the gold's.
  static kind(said: string): string {
    const [gold, told] = [1, 6].map(i => this.kinds[i]);
    if (/(false|lost|forgotten) state/i.test(said) && !gold!.as.test(said)) { return told!.kind; }
    return this.kinds.find(k => k.as.test(said))?.kind ?? this.other;
  }
  // The failures a judge lists, each by its heading: the numbered ones of the part that is of failures, with the bold
  // line of a kind they stand under, if any; nothing of the parts after it (lesser faults, what was not upheld).
  // A judge may head its verdict one step lower, under a title of its own (OR-14299).
  static faults(judged: string): Fault[] {
    const judge = judged.replace(/^## (?=FAILED RUN)/m, '# ');
    const lines = judge.split('\n'), out: Fault[] = [];
    let inside = !/^## .*fail/im.test(judge), under = '';
    for (const l of lines.slice(lines.findIndex(x => /^# FAILED RUN/.test(x)) + 1)) {
      if (l.startsWith('## ')) { inside = /fail/i.test(l) && !/not |claims/i.test(l); under = ''; continue; }
      const bold = /^\*\*([A-Z][^*]*)\*\*$/.exec(l)?.[1], said = /^(?:\*\*)?\d+\. (.*)$/.exec(l)?.[1];
      if (bold && !/^\d/.test(bold)) { under = bold; }
      if (!inside || !said) { continue; }
      const title = said.replaceAll('**', '').trim(), own = this.kind(title);
      out.push({ said: title, kind: own === this.other && under ? this.kind(under) : own });
    }
    return out;
  }
  static read(root: string): ColdRun[] {
    const dir = join(root, ColdPlay.judgedIn);
    return !existsSync(dir) ? [] : readdirSync(dir).flatMap(session => {
      const [judge, about] = ['judge.md', 'about.txt'].map(f => existsSync(join(dir, session, f))
        ? readFileSync(join(dir, session, f), 'utf8') : '');
      const ended = /^##? (FAILED|PASSED) RUN\b/m.test(judge!);
      if (!ended || ColdPlay.version(session, about!) !== this.version) { return []; }
      const passed = !/^##? FAILED RUN\b/m.test(judge!), total = passed ? ColdPlay.total(judge!) : undefined;
      return [{ session, begun: /^begun: (\S+)/m.exec(about!)?.[1] ?? session, passed,
        ...total === undefined ? {} : { total }, faults: passed ? [] : this.faults(judge!) }];
    }).sort((a, b) => a.begun.localeCompare(b.begun));
  }
  // How many of the last, one after another, passed above sixty: three in a row are what beta waits on.
  static row(runs: readonly ColdRun[]): number {
    const broke = runs.findLastIndex(r => !r.passed || (r.total ?? 0) <= this.over);
    return runs.length - 1 - broke;
  }
  static said(runs: readonly ColdRun[]): string {
    const scored = runs.flatMap(r => r.passed ? [r.total ?? 'no score'] : []);
    return `${scored.length} of ${runs.length} without a basic fault${scored.length ? `, scored ${scored.join(', ')}` : ''}; `
      + `${this.row(runs)} in a row`;
  }
  static plays(runs: readonly ColdRun[], last = 10): string[] {
    const failed = runs.filter(r => !r.passed).slice(-last), faults = failed.flatMap(r => r.faults);
    const kinds = [...new Set(faults.map(f => f.kind))].map(kind => ({ kind, times: faults.filter(f => f.kind === kind),
      runs: failed.filter(r => r.faults.some(f => f.kind === kind)).length }));
    return [`Blind runs on the reference loop's version ${this.version}: ${this.said(runs)}.`,
      `What the last ${failed.length} that failed did fail on, to ${failed.at(-1)?.session ?? 'none'}:`,
      ...kinds.sort((a, b) => b.runs - a.runs || b.times.length - a.times.length).flatMap(k => [
        `  ${`${k.runs} of ${failed.length}`.padEnd(9)}${k.kind} (${k.times.length} in all)`,
        `             lately: ${k.times.at(-1)!.said.slice(0, 100)}`])];
  }
}
if (import.meta.main) { console.log(ColdRuns.plays(ColdRuns.read(join(import.meta.dir, '../..'))).join('\n')); }
