import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MissionGates, type Declarations, type Probe } from '../../scripts/health/gates';
import { HealthPage, type Gate, type HealthDoc } from '../../scripts/health/page';
import { Tracks, type TracksRead } from '../../scripts/health/tracks';
import { PlanningViews } from '../../scripts/planning-views';
import type { Row } from '../../scripts/register-tickets';

// The language, expressivity and maturity tracks beside the health page's readings (OR-10484): each figure from what
// already keeps it, a thing nothing measures said so and never met, a probe ripe by its rows alone, and what moved.
const row = (id: string, state: Row['state'], status: string = state, capability = 'forms'): [string, Row] => [id, { id,
  section: '', what: id, status, pri: id === 'OR-1' ? 'P1' : 'P2', state, loose: false, feature: 'forms', how: 'row', capability }];
const rows = new Map([row('OR-1', 'open'), row('OR-2', 'closed', 'met: a.test.ts'), row('OR-3', 'closed', 'bankrupt (29 Nov)'),
  row('OR-4', 'open', 'open', 'layers')]);
const gate = (name: string, criteria: Gate['criteria']): Gate => MissionGates.gate({ id: name, name, track: '', source: '' }, criteria);
const waits = (...ids: string[]) => MissionGates.rows('its rows', ids, rows);
const probe = (name: string, ids: string[], unnamed?: string): Probe => ({ name, spec: `${name}.test.ts`, test: name,
  waits: ids, ...unnamed ? { unnamed } : {} });
const unread = { name: 'its proof', reading: 'not measured: no spec gone.test.ts', target: 'its proof stands', met: null,
  blockers: [] };
const read = (over: Partial<TracksRead> = {}): TracksRead => ({ rows, aspects: new Map([['forms', 'V'], ['layers', 'VI']]),
  language: [gate('Gate 0: one', [waits('OR-2')]), gate('Gate 1: two', [waits('OR-1')])],
  properties: [gate('Property 1: alone', [waits('OR-2')]), gate('Property 2: proved', [waits('OR-2'), unread]),
    gate('Property 3: unsaid', [])],
  extraction: gate('The extraction gate', [waits('OR-2'), { ...waits('OR-4'), name: 'narrow imports' }]),
  probes: [probe('a', ['OR-2']), probe('b', ['OR-1', 'OR-2']), probe('c', ['OR-2'], 'a law of a place'), probe('d', ['OR-3'])],
  broken: new Map(), words: { semantic: 26, folders: ['src/ui', 'src/rules'] }, player: { importing: 82, files: 407 },
  ...over });
const track = (id: string, r = read()) => Tracks.all('2026-12-28T06:00:00Z', [], r).find(t => t.id === id)!;

describe('the three tracks', () => {
  it('are declared so that they can be read: each probe names the rows it waits on, done or not, or what none names', () => {
    const { expressivity } = MissionGates.read<Declarations>(MissionGates.file);
    const said = (p: Probe) => Array.isArray(p.waits) && (p.waits.length > 0 || !!p.unnamed);
    expect(expressivity.filter(p => !said(p)).map(p => p.name)).toEqual([]);
  });
  it('are read from the gates, the registers and the censuses, each figure with its source', () => {
    expect(track('language').lines).toEqual([
      '1 of 2 gates met; not yet: Gate 1: two (waits on OR-1) (gates.json, the registers).',
      'Open rows: 1 (1 at P0 or P1) in the language aspect (the registers).']);
    const maturity = track('maturity').lines;
    expect(maturity[1]).toBe('The extraction gate: 1 of 2 conditions met; not yet: narrow imports (waits on OR-4) '
      + '(gates.json, the registers).');
    expect(maturity[2]).toBe('Words read for meaning: 26, in src/ui, src/rules; src/campaign not measured '
      + '(scripts/engine-word-reads.ts).');
    expect(maturity[3]).toContain('82 of 407 files import src/campaign (scripts/player-contract.ts)');
    expect(Tracks.all('', [], read()).flatMap(t => t.lines).every(l => /\([^()]+\)\.$/.test(l))).toBe(true);
  });
  it('say a property nothing measures so, never met by the rest of it', () => {
    expect(track('maturity').lines[0]).toBe('1 of 3 properties hold; not measured: Property 2: proved (no spec gone.test.ts); '
      + 'Property 3: unsaid (nothing reads it) (gates.json, the registers).');
    expect(MissionGates.criterion({ name: 'its proof', spec: 'test/small/no-such.test.ts', test: 'x' }).met).toBeNull();
  });
  it('call a probe ripe when its rows are done and nothing it lacks is unnamed, a row let go never done', () => {
    const states = (r: TracksRead) => r.probes.map(p => Tracks.ripeness(p, r).state);
    expect(states(read())).toEqual(['ripe', 'one row open', 'lacks what no row names', 'one row open']);
    expect(states(read({ probes: [probe('e', ['OR-1', 'OR-4']), probe('f', [])] })))
      .toEqual(['more rows open', 'lacks what no row names']);
    expect(states(read({ broken: new Map([['a', 'no spec a.test.ts']]) }))[0]).toBe('not measured');
    expect(track('expressivity').lines[0]).toBe('1 of 4 probes ripe: a (gates.json, the registers).');
  });
  it('say what moved since the page\'s last reading, and that there was none', () => {
    const first = Tracks.all('2026-12-27T06:00:00Z', [], read());
    expect(first[0]!.moved).toBe('Moved: no earlier reading to tell it from.');
    const next = Tracks.all('2026-12-28T06:00:00Z', first, read({ language: read().language.slice(0, 1),
      words: { semantic: 20, folders: ['src/ui', 'src/rules'] } }));
    expect(next.map(t => t.moved)).toEqual(['Since 27 Dec 06:00: gate 1, not met to no longer read.',
      'Since 27 Dec 06:00: nothing moved.', 'Since 27 Dec 06:00: words read for meaning, 26 to 20.']);
  });
  it('stand on the health page and in its report, an old reading said as not measured since', () => {
    const doc: HealthDoc = { written: '2026-12-28T06:00:00Z', by: 'a test', readings: {},
      tracks: Tracks.all('2026-12-28T06:00:00Z', [], read()) };
    const page = (day: string) => HealthPage.markdown(doc, new Date(`${day}T12:00:00Z`));
    expect(page('2026-12-28')).toContain('### Expressivity\n\n- 1 of 4 probes ripe: a (gates.json, the registers).');
    expect(page('2027-01-02')).toContain('### Expressivity\n\n- Not measured since 28 Dec 06:00.');
    expect(HealthPage.markdown({ ...doc, tracks: undefined })).toContain('## The three tracks\n\nNot measured.');
    const said = HealthPage.trackReport(doc, false, new Date('2026-12-28T12:00:00Z'));
    expect(said).toHaveLength(8);
    expect(said[2]).toStartWith('  Language: 1 of 2 gates met');
  });
  it('declare the study\'s own probes, each with a proof that stands and rows that are filed', () => {
    const { expressivity, maturity } = MissionGates.read<Declarations>(MissionGates.file), filed = PlanningViews.rows();
    const study = readFileSync(join(MissionGates.root, 'doc/architecture/gamma-expressive-capability.md'), 'utf8');
    const scored = [...study.matchAll(/^\| ([^|]+) \|(?: \d \|){5}/gm)].map(m => m[1]!);
    expect(expressivity.map(p => p.name)).toEqual(scored);
    expect(expressivity.map(p => MissionGates.broken(p.spec, p.test)).filter(Boolean)).toEqual([]);
    expect([...expressivity.flatMap(p => p.waits), ...maturity.flatMap(d => d.criteria.flatMap(c => c.rows ?? []))]
      .filter(id => !filed.has(id))).toEqual([]);
    expect(maturity).toHaveLength(6);
  });
});
