// The defects there were, counted apart from the defects just found (OR-13930, DR-639): between 28 and 30 December 83
// of 89 new ones were mended and two of the 367 there had been, and one total hides it. For a week: how many stood open
// at its first commit; how many of those are closed since; how many were newly found, and how many of them mended; how
// many were opened again; and how many are left. Read from the register in git, at the week's first commit and at the
// last of each day since: the buglist's rows, and those a feature file tags @defect (OR-14080: read without them, the
// week from 28 December had 198 newly found and 167 mended, and with them 471 and 426). A row counted closed whose
// closing names no spec that is in the tree is a fault, named, and the count fails on it: a row closed with no proof
// misleads more than one left open. (A duplicate, or one set aside, or one that a feature file holds as something
// wanted, is no mend, and is said by itself.)
//   bun scripts/planning-instruments.ts turnover [--week=2026-12-28]      (the Monday it began; this week's, else)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ClosureLint } from '../closure-lint';
import { FeatureFiles } from '../features/file';
import { RegisterTickets, type Row, type State } from '../register-tickets';

// The register's rows as they stood once, by id, and which of them are defects: the buglist's rows, and the feature
// files' that are tagged so.
type Stands = Pick<Row, 'id' | 'state' | 'status' | 'kind'>;
export interface Stood { rows: ReadonlyMap<string, Stands>; defects: ReadonlySet<string> }
export interface Turnover { open: number; closed: string[]; found: string[]; mended: string[]; aside: string[];
  again: string[]; left: number; unproved: string[] }

export class DefectTurnover {
  private static readonly shut: readonly State[] = ['closed', 'duplicate', 'reference'];
  // Read of the week's registers in order, its first and its last among them.
  static count(stood: readonly Stood[]): Turnover {
    const first = stood[0]!, last = stood.at(-1)!;
    const old = [...first.defects].filter(id => this.live(first, id));
    const found = [...new Set(stood.slice(1).flatMap(s => [...s.defects]))].filter(id => !first.rows.has(id));
    // Shut once, at the week's start or in it, and open at a later reading.
    const again = [...last.defects].filter(id => stood.some((s, i) =>
      this.shut.includes(s.rows.get(id)?.state ?? 'open') && stood.slice(i + 1).some(t => this.live(t, id))));
    const closed = old.filter(id => this.mended(last, id)), fixed = found.filter(id => this.mended(last, id));
    return { open: old.length, closed, found, mended: fixed, again,
      aside: [...old, ...found].filter(id => !this.mended(last, id) && !this.live(last, id)),
      left: [...last.defects].filter(id => this.live(last, id)).length,
      unproved: [...closed, ...fixed].filter(id => !this.proved(last.rows.get(id)!.status)) };
  }
  private static live(s: Stood, id: string): boolean {
    return s.defects.has(id) && RegisterTickets.live.includes(s.rows.get(id)!.state);
  }
  private static mended(s: Stood, id: string): boolean { return s.rows.get(id)?.state === 'closed'; }
  // Whether a closing names a spec, and one that is there: a test, or an adventure's own (its specs/).
  static proved(status: string): boolean {
    return ClosureLint.cites(status).some(c => c.files.some(f => f.endsWith('.test.ts') || f.includes('/specs/')));
  }
  // The register's own words, read as it stood: the buglist's rows and the record's, and the feature files' scenarios.
  static read(bugs: string, record: string, scenarios: readonly Stands[] = []): Stood {
    const all = RegisterTickets.rows(`${record}\n\n${bugs}`), own = RegisterTickets.rows(bugs);
    const defects = [...own, ...scenarios.filter(r => r.kind === 'defect')].map(r => r.id);
    return { rows: new Map([...all, ...scenarios].map(r => [r.id, r])), defects: new Set(defects) };
  }
  private static list(ids: string[]): string {
    return !ids.length ? '' : ` (${ids.slice(0, 20).join(', ')}${ids.length > 20 ? ', …' : ''})`;
  }
  static report(week: string, t: Turnover): string[] {
    return [`the week from ${week}: ${t.open} defects open at its first commit; ${t.closed.length} of those closed`
      + `${this.list(t.closed)}; ${t.found.length} newly found, ${t.mended.length} of them mended; `
      + `${t.again.length} opened again${this.list(t.again)}; ${t.aside.length} set aside or no longer a defect`
      + `${this.list(t.aside)}; ${t.left} left`,
    ...t.unproved.length ? [`closed with no spec named: ${t.unproved.join(', ')}`] : []];
  }
  private static git(...args: string[]): string {
    try {
      return execFileSync('git', args, { cwd: RegisterTickets.root, maxBuffer: 1 << 26, stdio: 'pipe' })
        .toString().trim();
    } catch { return ''; }
  }
  private static at(sha: string): Stood {
    const [bugs, record] = [RegisterTickets.bugs, RegisterTickets.record].map(f => this.git('show', `${sha}:${f}`));
    return this.read(bugs!, record!, this.scenarios(sha));
  }
  // The feature files' rows at a commit, read by the reader of the files themselves from the commit's own, laid apart.
  private static scenarios(sha: string): Row[] {
    const dir = mkdtempSync(join(tmpdir(), 'kyrie-turnover-')), tar = join(dir, 'files.tar');
    try {
      this.git('archive', '--format=tar', `--output=${tar}`, sha, FeatureFiles.dir, 'doc/architecture/feature-map.json');
      execFileSync('tar', ['-xf', tar, '-C', dir]);
      return RegisterTickets.wanted(dir);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  // The Monday of the week a day is in.
  static monday(day: string): string {
    const d = new Date(`${day}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
    return d.toISOString().slice(0, 10);
  }
  // The week a day is in (today's, where none is said), read from its first commit on: nothing where it has none.
  static week(day?: string): { from: string; told?: Turnover } {
    const from = this.monday(day ?? this.git('log', '-1', '--format=%cd', '--date=short'));
    const end = new Date(Date.parse(`${from}T12:00:00Z`) + 7 * 864e5).toISOString().slice(0, 10);
    const log = this.git('log', '--first-parent', '--reverse', '--format=%H %cd', '--date=short',
      `--since=${from}T00:00:00`, `--until=${end}T00:00:00`).split('\n').filter(Boolean).map(l => l.split(' '));
    if (!log.length) { return { from }; }
    const days = new Map(log.map(([sha, d]) => [d!, sha!]));
    return { from, told: this.count([...new Set([log[0]![0]!, ...days.values()])].map(s => this.at(s))) };
  }
  static run(args: string[]): number {
    const { from, told } = this.week(args.find(a => a.startsWith('--week='))?.slice('--week='.length));
    if (!told) { console.error(`no commit in the week from ${from}`); return 1; }
    console.log(this.report(from, told).join('\n'));
    return told.unproved.length ? 1 : 0;
  }
}
