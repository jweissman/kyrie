#!/usr/bin/env bun
import '../../src/boot/preload';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { HeldLife } from '../census/held';
import { HeldNight } from '../census/held-night';
import { LoopCensus, type LoopLife } from '../census/loop';
import type { Life } from '../census/met';
import { MetNight } from '../census/met-night';
import { Lanes } from '../health/lanes';
import { DefectTurnover, type Turnover } from '../health/turnover';
import { NightReads, type NightRead, type NightRun } from './night-reads';
import { Trend, type Measure } from './trend';
import { Weeks, type Move, type Spread, type Week } from './weeks';
import { WeekWalks, type Walk } from './week-walks';

// One week beside another (OR-14099, DR-680; the owner, 31 December: "a weekly run that … mostly just tracks things it
// would be interesting to know week over week"). Read from what the nights leave and keep for ninety days: each number
// the middle of a week's nights, its least and most beside it, this week by the last and by the one four weeks ago. It
// gates nothing. A number no night of a week read says so, and so does one counted another way then; a move is told
// only past a tenth, and one that keeps inside what the older week's nights ran between is said to.
// weekly.yml writes it on Sunday, once the night is over.
// The walks that are the week's alone (test/lanes.json's week) are told at its head: played, failed and not reached.
//   bun scripts/stats/week-page.ts [--week=2026-12-28]      (the week a day is in; this one's, else), as Markdown
//   … --walks=<folder>                                      the reports those walks left
type Row = Pick<Measure, 'id' | 'label' | 'way' | 'speed' | 'within' | 'unit' | 'from'>;
interface Group { title: string; rows: readonly Row[] }
// A week as the page shows it: its nights by one runner's pace, and as they were read; and its work.
interface Column { week?: Week | undefined; raw?: Week | undefined; red?: Spread | undefined;
  turnover?: Turnover | undefined }

export class WeekPage {
  static readonly groups: readonly Group[] = [...Trend.groups,
    { title: 'Whether the loop closes: a new life goes down, comes home and goes down again', rows: [
      { id: 'loop.closed', label: 'led lives that go down again (%)', way: 'up' },
      { id: 'loop.presses', label: 'presses to that, led', way: 'down' },
      { id: 'loop.read closed', label: 'lives that look about, and go down again (%)', way: 'up' },
      { id: 'loop.read presses', label: 'presses to that, looking about', way: 'down' },
      { id: 'loop.turning', label: 'of those presses, turning a page (%)', way: 'down' },
      { id: 'loop.nowhere', label: 'lives led nowhere, or round', way: 'down' }] },
    { title: 'What becomes of what is undertaken, sixteen led lives', rows: [
      { id: 'held.over', label: 'undertakings that come to their end (%)', way: 'up' },
      { id: 'held.lost', label: 'undertakings lost (%)', way: 'down' },
      { id: 'held.empty', label: 'presses with nothing toward one (%)', way: 'down' },
      { id: 'held.untrue', label: 'told to wait, untruly', way: 'down' },
      { id: 'held.stopped', label: 'led nowhere, or round, before the end', way: 'down' },
      { id: 'held.silent', label: 'pages with an aim, no gold and no word why', way: 'down' }] },
    { title: 'What sixteen led lives come upon, the middle life', rows: [
      { id: 'met.foes', label: 'kinds of foe', way: 'up' }, { id: 'met.things', label: 'kinds of thing', way: 'up' },
      // By the map since the night of 30 December; before it, each room of a story's own was one (OR-11102).
      { id: 'met.towns and sites', label: 'towns and sites', way: 'up', from: '2026-12-30' },
      // Stories: of the situations written, those that are no favour and no pastime, by how far a life came with each
      // (SituationsMet, OR-13850), read since the night of 31 December.
      { id: 'met.stories near', label: 'stories within a day of it', way: 'up' },
      { id: 'met.stories said', label: 'stories it is told of', way: 'up' },
      { id: 'met.stories', label: 'stories it does an act in', way: 'up' },
      { id: 'met.stories all', label: 'stories any of the sixteen does an act in', way: 'up' },
      { id: 'met.walked', label: 'moves that only walk (%)', way: 'down' },
      { id: 'met.aimless', label: 'moves with no aim held (%)', way: 'down' },
      { id: 'met.fell', label: 'lives that fell', way: 'down' }] }];
  // The record of lives a night keeps, read by the census that wrote it; one of an older form is not read.
  private static lives(name: string, lines: unknown[]): Record<string, number> {
    switch (name) {
      case 'held': return HeldNight.read(lines as HeldLife[]);
      case 'met': return this.met(lines as Life[]);
      case 'loop': return LoopCensus.read(lines as LoopLife[]);
      default: return {};
    }
  }
  // What an older night did not write of its lives is not read, and is no 0.
  private static met(lives: Life[]): Record<string, number> {
    const { stories, 'stories all': all, walked, ...read } = MetNight.read(lives);
    return { ...read, ...lives.some(l => l.walked === undefined) ? {} : { walked: walked! },
      ...lives.some(l => !l.situations) ? {} : { stories: stories!, 'stories all': all!,
        'stories near': MetNight.reached(lives, 'near'), 'stories said': MetNight.reached(lives, 'said') } };
  }
  static whole(n: NightRead): NightRead {
    const at = join(NightReads.dir, String(n.run)), values = { ...n.values };
    const files = existsSync(at) ? readdirSync(at, { recursive: true }).map(String) : [];
    for (const f of files.filter(f => f.endsWith('.jsonl'))) {
      const name = /([a-z]+)\.jsonl$/.exec(f)?.[1] ?? '';
      const lines = readFileSync(join(at, f), 'utf8').split('\n').filter(Boolean);
      try {
        for (const [k, v] of Object.entries(this.lives(name, lines.map(l => JSON.parse(l) as unknown)))) {
          if (Number.isFinite(v)) { values[`${name}.${k}`] = v; }
        }
      } catch { console.error(`${n.day}: ${name}.jsonl is of an older form, and is not read`); }
    }
    return { ...n, values };
  }
  static before(monday: string, weeks: number): string {
    return new Date(Date.parse(`${monday}T12:00:00Z`) - weeks * 7 * 864e5).toISOString().slice(0, 10);
  }
  // What a week read of a measure. (A speed with no yardstick beside it, as before 20 December, is as its own runners
  // read it.)
  static cell(m: Row, at: Column): string {
    const s = at.week?.values[m.id], own = s ? undefined : at.raw?.values[m.id];
    if (s) { return this.spread(m, s); }
    if (own && m.from) { return 'counted otherwise'; }
    return own ? `${this.spread(m, own)}, its own runners'` : 'not read';
  }
  private static spread(m: Row, s: Spread): string {
    const unit = m.label.includes('%') ? '' : m.unit ?? '';
    const [mid, least, most] = [s.median, s.least, s.most].map(v => Weeks.amount({ ...m, unit: '' }, v));
    return least === most ? `${mid}${unit}` : `${mid}${unit} (${least} to ${most})`;
  }
  // The move from one week to this. (Beside four weeks ago as well: a climb of some hundredths a week is "as it was"
  // every Sunday, and is a third in a month.)
  static word(m: Row, was: Spread | undefined, now: Spread | undefined): string {
    if (!was || !now) { return ''; }
    if (m.within && now.median >= m.within[0] && now.median <= m.within[1]) { return `held, ${m.within.join(' to ')}`; }
    const by = now.median - was.median;
    if (!by || Math.abs(by) < Trend.least * Math.abs(was.median)) { return 'as it was'; }
    const inside = now.median >= was.least && now.median <= was.most ? ', inside its nights' : '';
    return `${(by < 0) === (m.way === 'down') ? 'better' : '**worse**'} by ${this.by(m, was.median, Math.abs(by))}${inside}`;
  }
  // How far: in points where it is itself a share, in its own count where it is a small one, and else in parts of what
  // it was. (From 2 to 4 is two more, and no "100%".)
  private static by(m: Row, was: number, by: number): string {
    const n = +by.toFixed(1);
    if (m.label.includes('%')) { return `${n} ${n === 1 ? 'point' : 'points'}`; }
    return !m.speed && was < 10 ? String(n) : `${Math.round(by / was * 100)}%`;
  }
  private static table(title: string, head: readonly string[], rows: readonly string[][]): string[] {
    return ['', `### ${title}`, '', this.line(head), this.line(head.map(() => '---')), ...rows.map(r => this.line(r))];
  }
  private static line(cells: readonly string[]): string { return `| ${cells.join(' | ')} |`; }
  // What moved most, in sentences, as the health screen says it: only what came out of all that last week's nights ran
  // between, since a number that moved within them is no news (the lead, 31 December, of "five outings enter 7.5
  // adventures, from 9").
  private static most(now: Week | undefined, last: Week | undefined, far: Week | undefined): string[] {
    const moved = now && last ? Weeks.moved(last, now).filter(m => this.beyond(m)) : [];
    return [...this.list('Better', moved.filter(m => m.better).slice(0, 3)),
      ...this.list('Worse', moved.filter(m => !m.better).slice(0, 3)),
      ...this.list('Drifting: worse than four weeks ago, by little a week', this.drifting(now, far))];
  }
  private static list(title: string, moves: readonly Move[]): string[] {
    return moves.length ? ['', `**${title}**`, '', ...moves.map(m => `- ${Weeks.said(m)}`)] : [];
  }
  // Worse by a tenth and more than it was four weeks ago, and beyond all that week's nights ran between.
  static drifting(now: Week | undefined, far: Week | undefined): Move[] {
    return now && far ? Weeks.moved(far, now).filter(m => !m.better && this.beyond(m)) : [];
  }
  private static beyond({ was, now }: Move): boolean { return now.median > was.most || now.median < was.least; }
  static page(monday: string, columns: readonly Column[], walks?: readonly Walk[]): string[] {
    const [now, last, far] = columns.map(c => c.week), head = ['', 'This week', 'Last week', 'Four weeks ago'];
    return [`# The week from ${monday}, beside the last and the one four weeks ago`, '',
      `The middle of ${now?.nights ?? 0} nights, and what they ran between; last week ${last?.nights ?? 0} nights, four `
      + `weeks ago ${far?.nights ?? 0}. Speeds are as the last night's runner would have read them. It gates nothing.`,
      '', ...WeekWalks.said(walks),
      ...this.most(now, last, far),
      ...this.groups.flatMap(g => this.table(g.title, [...head, 'On last week', 'On four weeks ago'],
        g.rows.map(m => [m.label.trim(), ...columns.map(c => this.cell(m, c)),
          ...[last, far].map(w => this.word(m, w?.values[m.id], now?.values[m.id]))]))),
      ...this.table('The work', head, columns.map(c => this.work(c)).reduce((all, c) => all.map((r, i) => [...r, c[i]!]),
        [['jobs red in a night'], ['defects found'], ['defects mended'], ['defects open at its end']])),
      ...walks ? this.table('What the week alone plays', ['', 'This week', 'Minutes', 'Held each night by'],
        WeekWalks.rows(walks)) : []];
  }
  // A week's work, in the order of the table's rows.
  private static work({ red, turnover: t }: Column): string[] {
    const told = t ? [t.found.length, t.closed.length + t.mended.length, t.left].map(String)
      : ['not read', 'not read', 'not read'];
    return [red ? `${red.median} (${red.least} to ${red.most})` : 'not read', ...told];
  }
  private static async column(monday: string, runs: readonly NightRun[], weeks: readonly Week[],
    raw: readonly Week[]): Promise<Column> {
    const mine = runs.filter(r => Weeks.monday(r.createdAt.slice(0, 10)) === monday);
    const red = await Promise.all(mine.map(async r => Lanes.ran(await NightReads.jobs(r.databaseId))
      .filter(j => Lanes.red(j)).length));
    const { told } = DefectTurnover.week(monday);
    return { week: weeks.find(w => w.monday === monday), raw: raw.find(w => w.monday === monday),
      red: red.length ? Weeks.spread(red) : undefined, turnover: told ?? undefined };
  }
  static async run(args: string[]): Promise<number> {
    const day = args.find(a => a.startsWith('--week='))?.slice(7) ?? new Date().toISOString().slice(0, 10);
    const monday = Weeks.monday(day), mondays = [monday, this.before(monday, 1), this.before(monday, 4)];
    const runs = NightReads.runs(60).filter(r => mondays.includes(Weeks.monday(r.createdAt.slice(0, 10))));
    await NightReads.fetched(runs);
    const nights = NightReads.read(runs).map(n => this.whole(n)), rows = this.groups.flatMap(g => g.rows);
    const weeks = Weeks.of(nights, rows), raw = Weeks.of(nights, rows.map(({ id }) => ({ id })));
    const columns: Column[] = [];
    for (const m of mondays) { columns.push(await this.column(m, runs, weeks, raw)); }
    const walks = args.find(a => a.startsWith('--walks='))?.slice(8);
    console.log(this.page(monday, columns, walks ? WeekWalks.read(walks) : undefined).join('\n'));
    if (!columns[0]?.week) { console.error(`No night of the week from ${monday} was read.`); return 1; }
    return 0;
  }
}
if (import.meta.main) { process.exit(await WeekPage.run(process.argv.slice(2))); }
