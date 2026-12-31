import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { NightRead } from '../scripts/stats/night-reads';
import { Trend } from '../scripts/stats/trend';
import { WeekPage } from '../scripts/stats/week-page';
import { Weeks } from '../scripts/stats/weeks';
import { WeekWalks } from '../scripts/stats/week-walks';
import { TestLane } from '../scripts/test-lane';

// The weekly page (OR-14099, DR-680): this week beside the last and the one four weeks ago, from nights made here.
class Page {
  static night(day: string, values: Record<string, number>): NightRead { return { day, run: 0, values }; }
  static readonly nights = [
    this.night('2026-12-01', { start: 6000, begun: 200, 'met.towns and sites': 17 }),
    this.night('2026-12-22', { start: 4000, commitment: 2, begun: 280, 'held.lost': 14, 'met.towns and sites': 17 }),
    this.night('2026-12-29', { start: 4000, commitment: 4, begun: 280, 'held.lost': 6, 'met.towns and sites': 17 }),
    this.night('2026-12-30', { start: 4000, commitment: 4, begun: 300, 'held.lost': 6, 'met.towns and sites': 2 })];
  static readonly rows = WeekPage.groups.flatMap(g => g.rows);
  private static told?: string[];
  static lines(): string[] { return this.told ??= this.page(); }
  private static page(): string[] {
    const weeks = Weeks.of(this.nights, this.rows), raw = Weeks.of(this.nights, this.rows.map(({ id }) => ({ id })));
    return WeekPage.page('2026-12-28', ['2026-12-28', '2026-12-21', '2026-11-30'].map(m => ({
      week: weeks.find(w => w.monday === m), raw: raw.find(w => w.monday === m) })));
  }
  static cells(label: string): string[] {
    return this.lines().find(l => l.startsWith(`| ${label} |`))!.split(' | ').slice(1).map(c => c.replace(/ ?\|$/, ''));
  }
}
describe('a week beside another', () => {
  test('a climb too small to tell in a week is told beside four weeks ago', () => {
    expect(Page.cells('after the start')).toEqual(
      ['290 MB (280 to 300)', '280 MB', '200 MB', 'as it was', '**worse** by 45%']);
  });
  test('what was not read says so, and what was counted another way is set beside nothing', () => {
    expect(Page.cells('towns and sites')).toEqual(['2', 'counted otherwise', 'counted otherwise', '', '']);
    expect(Page.cells('kinds of foe')).toEqual(['not read', 'not read', 'not read', '', '']);
  });
  test('a speed is by one runner\'s pace, or says that it is its own runners\'', () => {
    expect(Page.cells('a new life to its first frame')).toEqual(
      ['4.0 s', '8.0 s', '6.0 s, its own runners\'', 'better by 50%', '']);
  });
  test('a share moves by points', () => { expect(Page.cells('undertakings lost (%)')[3]).toBe('better by 8 points'); });
  test('what moved inside its own nights is no news, and what came out of them is', () => {
    const nights = [['2026-12-22', 7], ['2026-12-23', 9], ['2026-12-24', 11]] as const;
    const worse = (entered: number) => {
      const read = [...nights, ['2026-12-29', entered] as const].map(([day, n]) => Page.night(day, { entered: n }));
      const weeks = Weeks.of(read, Page.rows).map(week => ({ week })).reverse();
      return WeekPage.page('2026-12-28', weeks).filter(l => l.startsWith('- five outings'));
    };
    expect(worse(7.5)).toEqual([]);
    expect(worse(6)).toEqual(['- five outings enter 6 adventures, from 9']);
  });
  test('what climbed in a month and by little in the week is named at the top as drifting', () => {
    const lines = Page.lines(), at = lines.findIndex(l => l.startsWith('**Drifting'));
    expect(lines.slice(at + 2, at + 4)).toEqual(['- the game holds 290 MB once begun, from 200 MB', '']);
  });
  test('the week\'s walks are told as played, failed and not reached, and none unread is taken for a pass', () => {
    const at = mkdtempSync(join(tmpdir(), 'kyrie-walks-'));
    try {
      const report = (file: string, body: string) => `<testcase name="holds" file="${file}" time="90"${body}`;
      const [first, second] = Object.keys(TestLane.lanes.week);
      writeFileSync(join(at, 'a.xml'), report(first!, ' />'));
      writeFileSync(join(at, 'b.xml'), report(second!, '><failure /></testcase>'));
      const walks = WeekWalks.read(at), of = walks.length, plain = (s: string) => s.replace(/(\.pin)?\.test\.ts$/, '');
      expect(WeekWalks.said(walks).slice(0, 4)).toEqual([
        `**The week's walks:** 2 of ${of} played, 1 red, ${of - 2} not reached. Each red gets its row today.`, '',
        `- Failed: ${plain(second!)}, "holds"`, `- Not reached: ${plain(Object.keys(TestLane.lanes.week)[2]!)}, the whole of it`]);
      expect(WeekWalks.rows(walks).map(r => r[1]).slice(0, 3)).toEqual(['passed', '**failed**', '**not reached**']);
      expect(WeekWalks.read(join(at, 'none')).every(w => w.missed.length === 1)).toBe(true);
    } finally { rmSync(at, { recursive: true }); }
    expect(WeekWalks.said(undefined)[0]).toContain('not read here');
  });
  test('it opens with what moved most, in the health screen\'s sentences', () => {
    expect(Page.lines()).toContain('- a new life shows its first picture in 4.0 s, from 8.0 s');
    expect(Trend.groups.every(g => WeekPage.groups.includes(g))).toBe(true);
  });
});
