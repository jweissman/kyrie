import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RegisterTickets, type Row } from '../register-tickets';
import { HealthScoreModel } from './score';

// The project's pace, outside the score (the owner, 30 November: "it should measure rates of ticket discovery and
// closure; as well as the growth of issues … velocity as measured by time a new bug enters to when it's closed;
// would let us start defining an sla and order of work doctrine"): over the last week, the rows filed and the rows
// closed, and the change in what is open; the days from a row's filing to its closing, by priority, over the rows
// closed in the last four weeks; and main's CI minutes. Rates, not scores, so that a count near nothing still reads.
// A row is filed on the day git first shows its id added to a register (a status keeps its closing date, seldom its
// filing), else the first date its status says; and closed on the date its "closed (…)" says.
export interface PaceRow { id: string; pri: string; filed: string | null; closed: string | null; open: boolean }
export interface Pace {
  week: { filed: number; closed: number; net: number };
  // The median and longest days from filing to closing, by priority, over the last four weeks' closings.
  close: { pri: string; n: number; median: number; longest: number }[];
  // What is open now, by priority: how many, and their days since filing (an SLA reads here).
  open: { pri: string; n: number; median: number; longest: number }[];
  ci: number | null;
}
export class HealthPace {
  static closedOn(status: string, today: string): string | null {
    const m = /closed\W*\((\d{1,2}) ([A-Z][a-z]{2})[a-z]*(?:,? (\d{4}))?/.exec(status.replaceAll('*', ''));
    return m ? HealthScoreModel.calendar(m[1]!, m[2]!, m[3], today) : null;
  }
  // The registers as they are and as they were (the record in full and its archive, until 28 December).
  static readonly registers = [...RegisterTickets.history, 'doc/features'];
  private static git(root: string, args: string[], input?: string): string {
    return spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 30, ...input ? { input } : {} }).stdout ?? '';
  }
  // A clone that left the old texts behind (the nightly's: a sparse checkout asks for none) fetches each as it is read,
  // a journey for every one of some two thousand changes, and the nightly's health job ran out of its time on it for
  // two nights (OR-11680): all of them are fetched at once, first.
  private static fetched(root: string): void {
    if (!this.git(root, ['config', 'remote.origin.partialclonefilter']).trim()) { return; }
    const raw = this.git(root, ['log', '--raw', '--no-renames', '--no-abbrev', '--format=', '--', ...this.registers]);
    const ids = new Set([...raw.matchAll(/^:\d+ \d+ ([0-9a-f]{40}) ([0-9a-f]{40})/gm)].flatMap(m => [m[1]!, m[2]!])
      .filter(id => !/^0+$/.test(id)));
    this.git(root, ['-c', 'fetch.negotiationAlgorithm=noop', 'fetch', 'origin', '--no-tags', '--no-write-fetch-head',
      '--filter=blob:none', '--stdin'], [...ids].join('\n') + '\n');
  }
  // Each id's first day in the registers' history, in one pass of git's log (about two seconds).
  static filings(root: string): Map<string, string> {
    this.fetched(root);
    const log = this.git(root, ['log', '--reverse', '--format=@%as', '--unified=0', '-p', '--', ...this.registers]);
    const first = new Map<string, string>();
    let day = '';
    for (const line of log.split('\n')) {
      if (/^@\d{4}-/.test(line)) { day = line.slice(1); continue; }
      const id = line.startsWith('+') ? /(?:\| |@)([A-Z]{2,4}-\d+)/.exec(line)?.[1] : undefined;
      if (id && !first.has(id)) { first.set(id, day); }
    }
    return first;
  }
  static row(r: Pick<Row, 'id' | 'pri' | 'status' | 'state'>, today: string, filed?: string): PaceRow {
    return { id: r.id, pri: r.pri || '—', filed: filed ?? HealthScoreModel.statusDate(r.status, today),
      closed: this.closedOn(r.status, today), open: r.state === 'open' };
  }
  static within(date: string | null, today: string, days: number): boolean {
    return date !== null && HealthScoreModel.age(today, date) < days && date <= today;
  }
  static of(rows: PaceRow[], today: string, ci: number | null = null): Pace {
    const filed = rows.filter(r => this.within(r.filed, today, 7)).length;
    const closed = rows.filter(r => this.within(r.closed, today, 7)).length;
    const recent = rows.filter(r => r.filed && this.within(r.closed, today, 28));
    const open = rows.filter(r => r.open && r.filed && /^P[0-3]$/.test(r.pri));
    return { week: { filed, closed, net: filed - closed }, ci,
      close: this.spread(recent, r => HealthScoreModel.age(r.closed!, r.filed!)),
      open: this.spread(open, r => HealthScoreModel.age(today, r.filed!)) };
  }
  static spread(rows: PaceRow[], days: (r: PaceRow) => number): Pace['close'] {
    return [...new Set(rows.map(r => r.pri))].sort().map(pri => {
      const d = rows.filter(r => r.pri === pri).map(r => Math.max(0, Math.round(days(r)))).sort((a, b) => a - b);
      return { pri, n: d.length, median: d[Math.floor(d.length / 2)]!, longest: d.at(-1)! };
    });
  }
  static read(root: string, today: string): Pace {
    const base = JSON.parse(readFileSync(join(root, 'scripts/quality/baseline.json'), 'utf8')) as
      { ci?: { ci?: number } };
    const filed = this.filings(root);
    return this.of(RegisterTickets.rows(RegisterTickets.text()).map(r => this.row(r, today, filed.get(r.id))), today,
      base.ci?.ci ?? null);
  }
  static said(p: Pace): string[] {
    return ['Pace (outside the score; rates, not points):',
      `  the last week: ${p.week.filed} rows filed, ${p.week.closed} closed, what is open ${p.week.net > 0 ? 'up'
        : p.week.net < 0 ? 'down' : 'level'} ${Math.abs(p.week.net)}`,
      ...p.close.map(c => `  ${c.pri} closed in the last four weeks: ${c.n}, filed to closed in ${c.median} days `
        + `(median), ${c.longest} at the longest`),
      ...p.open.map(c => `  ${c.pri} open now: ${c.n}, open ${c.median} days (median), ${c.longest} at the longest`),
      `  main's CI: ${p.ci === null ? 'no reading' : `${p.ci} minutes`} (the experience gate's ratchet)`];
  }
}
