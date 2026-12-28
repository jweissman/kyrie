import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ColdPlay } from './cold-play';

// followed, found: the two marks a player gives since 27 December 2026 (briefs/common.md: whether it followed what
// happened, and whether it could find and judge what to do), in the place of the one of clarity, which had asked both
// and had stood at 5 or 6 in every run (DR-500). A run before that keeps its one, read as it was.
interface Annotation { depth?: string; families?: number[]; passed?: boolean; clarity?: number; followed?: number;
  found?: number; continuation?: number }
interface Run {
  revision: string; inputs: number; failures: number; depth: string; families: number[];
  scores?: number[];
}

// Keep the two styles of play separate. The unit is an attempted input, even one that produced no response.
// The judge numbers findings, sometimes spanning several presses. Never turn the absence of a score into zero.
export class Played {
  static readonly names = ['telling', 'reckoning', 'acts', 'world', 'other'];
  static run(revision: string, turns: string, judge: string, note: Annotation): Run | undefined {
    const inputs = turns.match(/^> (?:press|hold|key) .+/gm)?.length ?? 0;
    const failed = /^# FAILED RUN\s*$/m.test(judge);
    const found = this.failures(judge);
    if (!judge.trim() || !inputs || (failed ? !found : !note.passed)) { return undefined; }
    const failures = failed ? found : 0;
    const tags = note.families ?? [];
    const families = tags.length === failures && tags.every(f =>
      Number.isInteger(f) && f >= 1 && f <= this.names.length)
      ? tags : [];
    const run: Run = { revision, inputs, failures, depth: note.depth ?? 'unknown', families };
    const two = note.followed !== undefined || note.found !== undefined;
    const marks = [...two ? [note.followed, note.found] : [note.clarity], note.continuation];
    if (!failed && marks.every((n): n is number => n !== undefined && n >= 0 && n <= 10)) { run.scores = marks; }
    return run;
  }
  // The numbered lines of the judge's own list of failures alone: under its heading of them, or, where it has none,
  // before the first heading of anything else. What the judge would do about them is numbered too, further down
  // (OR-11281: impatient-presser-v3-4's twelve failures and three recommendations had read as fifteen).
  // A judge that gives each failure a numbered heading of its own is counted by those.
  private static failures(judge: string): number {
    const headed = judge.match(/^## \d+\. /gm)?.length;
    if (headed) { return headed; }
    const [first, ...parts] = judge.split(/^## /m), own = parts.find(p => /^Failures\b/.test(p)) ?? first!;
    return own.match(/^(?:\*\*)?\d+\. /gm)?.length ?? 0;
  }
  static rate(runs: Run[], n = runs.reduce((s, r) => s + r.failures, 0)): string {
    return (100 * n / runs.reduce((s, r) => s + r.inputs, 0)).toFixed(1);
  }
  static describe(kind: string, all: Run[]): string {
    const now = all.slice(-3), before = all.slice(-6, -3);
    const trend = before.length === 3 ? ` (previous three ${this.rate(before)})` : '';
    const labels = now.flatMap(r => r.families);
    const missing = now.reduce((s, r) => s + r.failures, 0) - labels.length;
    const families = [...this.names, 'unclassified'].flatMap((name, i) => {
      const count = i === this.names.length ? missing : labels.filter(f => f === i + 1).length;
      return count ? [`${name} ${this.rate(now, count)}`] : [];
    });
    const scores = (['clarity/continuation', 'followed/found/continuation'] as const).flatMap((marks, i) => {
      const said = now.flatMap(r => r.scores?.length === i + 2 ? [r.scores.join('/')] : []);
      return said.length ? [`, ${marks} out of ten ${said.join(', ')}`] : [];
    });
    return `${kind} (${now.length} runs) ${this.rate(now)} findings per 100 inputs${trend}`
      + (families.length ? ` [${families.join(', ')}]` : '') + `, reached ${now.map(r => r.depth).join(', ')}`
      + (scores.join('') || ', no scores')
      + ` through ${now.at(-1)!.revision}`;
  }
  private static text(dir: string, file: string): string {
    const path = join(dir, file);
    return existsSync(path) ? readFileSync(path, 'utf8') : '';
  }
  static read(root: string): string[] {
    const base = join(root, ColdPlay.judgedIn), index = join(base, '../window.json');
    if (!existsSync(base)) { return []; }
    const notes: Record<string, Annotation> = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {};
    const sessions = readdirSync(base).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    return ['careful-reader', 'impatient-presser'].flatMap(kind => {
      const runs: Run[] = [], missing: string[] = [];
      for (const session of sessions) {
        if (!session.slice(11).startsWith(`${kind}-v3-`)) { continue; }
        const dir = join(base, session);
        const revision = /^revision: (\w+)/m.exec(this.text(dir, 'about.txt'))?.[1] ?? 'unknown revision';
        const run = this.run(revision, this.text(dir, 'turns.txt'), this.text(dir, 'judge.md'), notes[session] ?? {});
        if (run) { runs.push(run); } else { missing.push(session); }
      }
      return [...runs.length ? [this.describe(kind, runs)] : [], ...missing.map(s => `incomplete evidence for ${s}`)];
    });
  }
}
if (import.meta.main) { console.log(Played.read(join(import.meta.dir, '../..')).join('\n')); }
