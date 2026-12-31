import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TestLane } from '../test-lane';
import { TestSummary } from '../test-summary';

// What became of the week's own walks (test/lanes.json's week; OR-14100), for the week's page: what was played, what
// failed, and what was not reached. Read of the reports weekly.yml's walks leave, one to a spec, so that a spec whose
// run was cut off is told as not reached and is never taken for a pass.
export interface Walk { spec: string; nightly: readonly string[]; cases: number; minutes: number; failed: string[];
  missed: string[] }

export class WeekWalks {
  static read(dir: string): Walk[] {
    const there = existsSync(dir) ? readdirSync(dir, { recursive: true }).map(String) : [];
    const reports = there.filter(f => f.endsWith('.xml'));
    const cases = reports.flatMap(f => TestSummary.cases(readFileSync(join(dir, f), 'utf8')));
    return Object.entries(TestLane.lanes.week).map(([spec, { nightly }]) => {
      const mine = cases.filter(c => c.file === spec);
      const [failed, skipped] = ['failed', 'skipped'].map(o => mine.filter(c => c.outcome === o).map(c => c.name));
      return { spec, nightly, cases: mine.length, minutes: mine.reduce((n, c) => n + c.seconds, 0) / 60,
        failed: failed!, missed: mine.length ? skipped! : ['the whole of it'] };
    });
  }
  // Said at the head of the page, whatever became of them.
  static said(walks: readonly Walk[] | undefined): string[] {
    if (!walks) { return ['**The week\'s walks:** not read here. The page weekly.yml writes on Sunday tells them.']; }
    const [played, red, missed] = [walks.map(w => w.cases), walks.map(w => w.failed.length),
      walks.map(w => w.missed.length)].map(ns => ns.filter(Boolean).length);
    const lines = walks.flatMap(w => [...w.failed.map(c => `- Failed: ${this.plain(w.spec)}, "${c}"`),
      ...w.missed.map(c => `- Not reached: ${this.plain(w.spec)}, ${c === 'the whole of it' ? c : `"${c}"`}`)]);
    return [`**The week's walks:** ${played} of ${walks.length} played, ${red || 'none'} red, ${missed || 'none'} not reached`
      + `${lines.length ? '. Each red gets its row today.' : '.'}`, ...lines.length ? ['', ...lines] : []];
  }
  static rows(walks: readonly Walk[]): string[][] {
    return walks.map(w => [this.plain(w.spec), w.failed.length ? '**failed**' : w.missed.length ? '**not reached**' : 'passed',
      w.cases ? w.minutes.toFixed(1) : '', w.nightly.map(s => this.plain(s)).join(', ')]);
  }
  private static plain(spec: string): string { return spec.replace(/(\.pin)?\.test\.ts$/, ''); }
}
