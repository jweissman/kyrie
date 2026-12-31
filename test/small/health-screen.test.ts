import { describe, expect, it } from 'bun:test';
import { Lanes, type Ran, type Stands } from '../../scripts/health/lanes';
import { HealthScreen, type Condition, type NightState, type State } from '../../scripts/health/screen';
import type { Row } from '../../scripts/register-tickets';
import type { NightRead } from '../../scripts/stats/night-reads';
import { Weeks } from '../../scripts/stats/weeks';

// The state of things (scripts/support health; OR-14102), over given readings: no network, no register.
const now = new Date('2026-12-31T17:00:00Z');
type Criterion = [name: string, reading: string, target: string, met: boolean];
const condition = (n: number, met: boolean, ...criteria: Criterion[]): Condition => ({ n, met,
  criteria: criteria.map(([name, reading, target, ok]) => ({ name, reading, target, met: ok, blockers: [] })) });
const night: NightState = { ok: false, at: '2026-12-31T08:00:00Z', jobs: 43, red: 23, behind: 111, unread: [], rows: [],
  nobody: ['led lives'], mended: ['the suite (1 of 16)'], again: { at: '2026-12-31T14:00:00Z', jobs: 32, red: 5 } };
const state: State = { now, main: { ok: true, at: '2026-12-31T16:48:00Z' }, play: { up: false, said: 'is down' }, night,
  beta: [condition(1, true, ['P0 and P1 defects', '0 of 347', '0', true]),
    condition(3, false, ['Median decision, act', '20 ms', '< 15 ms', false],
      ['New life to first frame (headless ms)', '4.35 s to 4.43 s', '< 1 s', false], ['settled', '222 ms', '< 300 ms', true]),
    condition(4, false)],
  plays: { runs: 37, scored: [66] },
  week: { better: ['a decision takes 20 ms, from 27 ms'], worse: [] },
  defects: { before: 362, opened: 12, closed: 20, left: 354 }, work: ['World: Buildings of great size (OR-1)'],
  urgent: { defects: 1, wanted: 264 }, yours: [] };
describe('the state of things on one screen', () => {
  it('says each part in its order, a state once for the lines that share it, and names no gate by its number', () => {
    expect(HealthScreen.lines(state)).toEqual([
      'OK       NOW    Main\'s last check passed, 12 minutes ago',
      'RED             Last night failed: 23 of 43 jobs, on what stood 111 commits ago',
      '                Run again since, the last 3 hours ago: 5 red of 32',
      '                Nobody has these yet: led lives',
      'NOT YET         Mended since, not yet run again: the suite (1 of 16)',
      'RED             The play server is down',
      'NOT YET  BETA   1 of 3 met. Fast enough: 1 of 3 targets; a new life to its first picture takes 4.43 s for 1 s',
      '                Worth playing: 1 of 37 blind runs had no basic fault, and scored 66; three in a row must, above 60',
      'OK              No urgent defect in the first hour',
      'BETTER   WEEK   a decision takes 20 ms, from 27 ms',
      '                354 defects are open, from 362 on Monday: 12 opened, 20 closed',
      '         WORK   World: Buildings of great size (OR-1)',
      '                Open at the first priority: 1 of the defects, 264 of the things wanted',
      '         YOURS  nothing',
      'Further: scripts/support health speed | night | plays | --all']);
  });
  it('says what could not be read, and how old an answer is that is not of now', () => {
    const lines = HealthScreen.lines({ now, asked: '2026-12-31T14:00:00Z', work: [], yours: [], beta: [],
      urgent: { defects: 0, wanted: 0 } });
    expect(lines[0]).toBe('NOT YET  NOW    GitHub does not answer; this is as it stood 3 hours ago');
    for (const what of ['Main\'s last check', 'Last night', 'The play server']) {
      expect(lines.join('\n')).toContain(`${what} could not be read`);
    }
    expect(lines.join('\n')).not.toMatch(/\b(OK|RED)\b/);
  });
  it('says how many urgent defects stand in the first hour, and the first of them in its own words', () => {
    const beta = [condition(1, false, ['P0 and P1 defects', '4 (0 P0) of 351 declared', '0', false])];
    expect(HealthScreen.lines({ ...state, beta, slice: 'Flee is a flight (OR-1)' })).toContain('NOT YET  BETA   0 of 1 met. '
      + 'Urgent defects in the first hour: 4 open, first: Flee is a flight (OR-1)');
  });
  it('gives the lanes nobody has two lines at the most, and says how many more there are', () => {
    const nobody = Array.from({ length: 30 }, (_, i) => `a lane of some length ${i}`);
    const lines = HealthScreen.lines({ ...state, night: { ...night, nobody } }).filter(l => l.includes('a lane of'));
    expect(lines).toHaveLength(2);
    expect(lines[1]).toMatch(/, and \d+ more$/);
  });
});

const ran = (id: number, jobs: Record<string, string>, since: string[] = []): Ran => ({ id, at: `2026-12-31T1${id}:00:00Z`,
  since, jobs: Object.entries(jobs).map(([name, conclusion]) => ({ name, conclusion })) });
const row = (id: string, what: string, status: string): Row => ({ id, section: '', what, status, pri: 'P2', loose: false,
  feature: '', how: 'none', ...status.startsWith('open') ? { state: 'open', readiness: 'ready' } : { state: 'closed' } });
describe('the night\'s lanes as they stand', () => {
  it('takes a later run\'s word for a lane only where it ran the whole of it', () => {
    const dark = ran(0, { 'night / 1 · suite 1/2': 'failure', 'night / 1 · suite 2/2': 'success',
      'night / 2 · what led lives meet': 'failure', 'night / the funnel': 'failure' });
    const stand = (...later: Ran[]): unknown[] => Lanes.stand(dark, later).map(s => [s.name, s.run.id, s.red]);
    const part = ran(1, { 'lanes / 1 · suite 1/2': 'success', 'lanes / 1 · suite 2/2': 'skipped' });
    expect(stand(part)).toEqual([['the suite', 0, 1], ['led lives', 0, 1]]);
    const whole = ran(2, { 'lanes / 1 · suite 1/2': 'success', 'lanes / 1 · suite 2/2': 'success' });
    expect(stand(part, whole)).toEqual([['the suite', 2, 0], ['led lives', 0, 1]]);
  });
  const lane = (name: string, ...since: string[]): Stands => ({ name, run: ran(1, {}, since), jobs: [], red: 1 });
  const census = { what: 'the census > holds', file: 'test/standing-words-census.test.ts', said: '33' };
  const fate = (rows: Row[], of: Stands, red: { what: string; file?: string; said: string }): string => {
    const f = Lanes.fate(rows, '2026-12-31', of, red);
    return f.row?.id ?? f.fate;
  };
  it('gives a failure to the row that says it answers it, by the lane and what failed there', () => {
    const rows = [row('OR-1', 'An aim waits', 'open (31 Dec). Answers: undertakings, untrue')];
    expect(fate(rows, lane('undertakings'), { what: 'untrue', said: '1' })).toBe('OR-1');
    expect(fate(rows, lane('undertakings'), { what: 'stopped', said: '1' })).toBe('nobody');
    expect(fate(rows, lane('led lives'), { what: 'untrue', said: '1' })).toBe('nobody');
  });
  it('gives it to an open defect of these days that names its spec, and to no older one', () => {
    const says = 'red in test/standing-words-census.test.ts';
    expect(fate([row('OR-1', says, 'open (2 Dec)')], lane('the suite'), census)).toBe('nobody');
    expect(fate([row('OR-2', says, 'open (30 Dec)')], lane('the suite'), census)).toBe('OR-2');
  });
  it('says it mended since only where a commit the run had not names the spec, or a closed row that has it', () => {
    expect(fate([], lane('the suite', 'The standing words\' census reads a view'), census)).toBe('mended');
    expect(fate([], lane('the suite', 'The census of words is quicker'), census)).toBe('nobody');
    const shut = [row('OR-3', 'red', 'closed (31 Dec): test/standing-words-census.test.ts')];
    expect(fate(shut, lane('the suite', 'The words stand (OR-3)'), census)).toBe('mended');
    expect(fate(shut, lane('the suite', 'Another thing (OR-33)'), census)).toBe('nobody');
  });
});

describe('one week beside another', () => {
  const read = (day: string, fifth: number, costs: number): NightRead => ({ day, run: 1, values: { fifth, costs } });
  it('sets the middles of their nights side by side, and calls nothing worse that is inside its bounds', () => {
    const weeks = Weeks.of([read('2026-12-26', 80, 21), read('2026-12-27', 60, 21), read('2026-12-28', 190, 16),
      read('2026-12-29', 90, 16), read('2026-12-30', 200, 16)]);
    expect(weeks.map(w => [w.monday, w.nights, w.values.fifth])).toEqual([
      ['2026-12-21', 2, { median: 70, least: 60, most: 80, nights: 2 }],
      ['2026-12-28', 3, { median: 190, least: 90, most: 200, nights: 3 }]]);
    expect(Weeks.moved(weeks[0]!, weeks[1]!).map(m => [m.better, Weeks.said(m)]))
      .toEqual([[true, 'the fifth outing brings home 190 coin, from 70']]);
  });
});
