#!/usr/bin/env bun
// `scripts/support stats` (and `metrics`, the same page): every instrument's last recorded reading on one page, and the
// project as counts (the owner, 29 November: "aggregate (readonly, just last recorded values) performance metrics from
// any instrument we've written … just a nice page of metrics", and "a human window into the size of the different
// register buckets"). Nothing on it is measured now, and nothing on it can fail it: each line is a value, its target
// where one is held, the day it was recorded and whence. Grouped: the start, a turn and its parts, the browser,
// memory, tests and CI, the world gate, the architecture's counts; then the project.
//   scripts/support stats [--fetch] [--performance | --project]
//     --fetch   first download the last nightly's readings (the gates' own) into a cache the page then reads
import { execSync } from 'node:child_process';
import { Tui } from '../tui';
import { StatsCounts } from './counts';
import { Nightly } from './nightly';
import { ProjectStats, type CountGroup } from './project';
import { StatsReadings, type StatGroup, type StatLine } from './readings';
import { Recorded } from './recorded';

export class StatsPage {
  static readonly widths = { label: 46, value: 16, target: 9, meter: 10 };
  static readonly sections = ['the start', 'a turn', 'the browser', 'memory', 'the tests', 'the world gate',
    'the architecture'] as const;
  static performance(): StatGroup[] {
    return this.sections.map(what => Recorded.safely(what, () => this.section(what),
      { title: what, lines: [], about: 'not read' }));
  }
  static section(what: typeof StatsPage.sections[number]): StatGroup {
    switch (what) {
      case 'the start': return StatsReadings.start();
      case 'a turn': return StatsReadings.turn();
      case 'the browser': return StatsReadings.browser();
      case 'memory': return StatsReadings.memory();
      case 'the tests': return StatsCounts.tests();
      case 'the world gate': return StatsCounts.world();
      default: return StatsCounts.architecture();
    }
  }
  static line(l: StatLine, c: boolean): string {
    const w = this.widths, value = l.value === null ? '—' : l.high === undefined ? StatsReadings.amount(l.value, l.unit)
      : `${StatsReadings.amount(l.value, l.unit)}–${StatsReadings.amount(l.high, l.unit)}`;
    const target = l.target === undefined ? '' : `< ${StatsReadings.amount(l.target, l.unit)}`;
    const reading = l.high ?? l.value, meter = l.target === undefined || reading === null ? ' '.repeat(w.meter)
      : Tui.meter(Math.min(100, 100 * l.target / Math.max(reading, 1e-9)), c, w.meter);
    const said = l.target !== undefined && reading !== null ? reading <= l.target ? 'met     '
      : `${StatsReadings.amount(Math.round(10 * reading / l.target) / 10, '')}×`.padEnd(8) : ' '.repeat(8);
    return `  ${this.fit(l.label, w.label)} ${value.padStart(w.value)}  ${target.padStart(w.target)}  ${meter} ${said}`
      + `${(l.at || '').padEnd(10)} ${this.stale(l) ? 'stale' : '     '}  `
      + `${Tui.dim(`${l.source}${l.note ? ` · ${l.note}` : ''}`, c)}`;
  }
  // A timed reading recorded more than a week ago (OR-2191: a kept reading goes stale unseen); a count a spec holds
  // to its baseline is as current as the baseline, never stale.
  static stale(l: Pick<StatLine, 'at' | 'unit'>, today = new Date()): boolean {
    const day = Date.parse(l.at);
    if (!['ms', 'KB', 'MB', 'min'].includes(l.unit)) { return false; }
    return Number.isFinite(day) && today.getTime() - day > 7 * 86400000;
  }
  static group(g: StatGroup, c: boolean): string[] {
    return ['', Tui.bold(g.title, c), ...g.about ? [Tui.dim(`  ${g.about}`, c)] : [],
      ...g.lines.map(l => this.line(l, c)), ...g.lines.length || g.about ? [] : [Tui.dim('  nothing recorded', c)]];
  }
  static counts(g: CountGroup, c: boolean): string[] {
    const max = Math.max(1, ...g.counts.map(n => n.value));
    return ['', Tui.bold(g.title, c), ...g.about ? [Tui.dim(`  ${g.about}`, c)] : [], ...g.counts.map(n =>
      `  ${this.fit(n.label, 30)} ${n.value.toLocaleString('en-GB').padStart(7)}  ${Tui.bar(n.value, max)}`
      + `${n.note ? `  ${Tui.dim(n.note, c)}` : ''}`)];
  }
  static fit(text: string, n: number): string { return text.length > n ? `${text.slice(0, n - 1)}…` : text.padEnd(n); }
  static head(c: boolean): string[] {
    let sha = '';
    try {
      sha = execSync('git rev-parse --short=9 HEAD', { cwd: Recorded.root, stdio: ['ignore', 'pipe', 'ignore'] })
        .toString().trim();
    } catch { /* No checkout: no sha. */ }
    return [Tui.bold(`Kyrie's stats, ${new Date().toISOString().slice(0, 10)}${sha ? ` at ${sha}` : ''}`, c),
      Tui.dim('Each line its instrument\'s last recorded reading, none measured now: the value, its target where one is '
        + 'held (the meter how near), the day recorded (stale: more than a week ago) and whence.', c)];
  }
  static render(args: string[], c: boolean): string[] {
    const project = !args.includes('--performance'), performance = !args.includes('--project');
    return [...this.head(c),
      ...performance ? this.performance().flatMap(g => this.group(g, c)) : [],
      ...project ? ['', Tui.bold('The project', c), ...ProjectStats.groups().flatMap(g => this.counts(g, c))] : [],
      '', Tui.dim('--fetch first reads the last nightly\'s own readings; bin/kyrie stats, the corpus\'s.', c)];
  }
  static run(args: string[]): number {
    if (args.includes('--fetch')) { console.error(Nightly.fetch()); }
    console.log(Recorded.safely('the page', () => this.render(args, Tui.colour()), ['stats: the page not read'])
      .join('\n'));
    return 0;
  }
}

if (import.meta.main) { process.exit(StatsPage.run(process.argv.slice(2))); }
