import { describe, expect, it } from 'bun:test';
import { FeatureFiles } from '../../scripts/features/file';
import { DefectTurnover } from '../../scripts/health/turnover';
import { RegisterState } from '../../scripts/register-state';
import { RegisterTickets } from '../../scripts/register-tickets';

// The register measures all of itself (OB-01, the obligations audit's first reduction): every line that begins with
// an id is a row both of its readers count, and no id names two rows. Before OB-01 the three-column tables of
// §49–50 (id, finding, state) were read by neither, a blank line inside §37's table cut ten rows out of both,
// and OPR-05 and PB-15 each named two rows. The register is read with its archive, as both readers read it.
const text = RegisterTickets.text();
const lines = text.split('\n').filter(l => /^\| [A-Z][A-Z0-9]*-/.test(l)).map(l => l.split('|')[1]!.trim());
describe('the register counts every row', () => {
  it('reads every id-like line, by both of its readers', () => {
    const state = new Set(RegisterState.rows(text).map(r => r.id));
    const tickets = new Set(RegisterTickets.rows(text).map(r => r.id));
    expect(lines.filter(id => !state.has(id))).toEqual([]);
    expect(lines.filter(id => !tickets.has(id))).toEqual([]);
  });
  // One reading, one state model (the planning report's Sprint 0, item 1): every status leads with a state its reader
  // knows, and none says closed while saying open.
  it('leads every status with a known state, and closes none that is still open', () => {
    expect(RegisterState.hygiene(RegisterState.rows(text)).slice(1)).toEqual(['statuses leading with no known state (0): ',
      'closed, yet saying open (0): ']);
  });
  it('gives each row an id of its own', () => {
    expect(lines.filter((id, i) => lines.indexOf(id) !== i)).toEqual([]);
  });
  it('reads a three-column table by its state, and ends a table at its first line that is not a row', () => {
    const table = '| id | finding | state |\n|---|---|---|\n| ZZ-01 | a | open |\n| ZZ-01b | a `p | q` rule | fixed |\n'
      + '\n| ZZ-02 | b | closed | P1 | M |';
    expect(RegisterState.rows(table).map(r => [r.id, RegisterState.kind(r.status)]))
      .toEqual([['ZZ-01', 'open'], ['ZZ-01b', 'closed']]);
    expect(RegisterTickets.rows(table).map(r => [r.id, r.state, r.pri]))
      .toEqual([['ZZ-01', 'open', ''], ['ZZ-01b', 'closed', '']]);
  });
  // The defects there were, apart from the defects just found (OR-13930): one total had hidden that of 367 two were
  // closed, while 83 of 89 new ones were.
  it('counts a week\'s defects by what became of those there were, and of those found in it', () => {
    const table = (rows: Record<string, string>) => ['| id | what | status | pri |', '|---|---|---|---|',
      ...Object.entries(rows).map(([id, status]) => `| ${id} | a | ${status} | P2 |`)].join('\n');
    const proof = 'closed: test/small/register-count', past = table({ 'ZZ-00': proof });
    const week = (last: Record<string, string>, record = past) => DefectTurnover.count([
      DefectTurnover.read(table({ 'ZZ-01': 'open', 'ZZ-02': 'open', 'ZZ-03': proof, 'ZZ-04': 'open' }), past),
      DefectTurnover.read(table({ 'ZZ-01': 'open', 'ZZ-02': 'open', 'ZZ-03': proof, 'ZZ-04': 'open', 'ZZ-05': 'open' }),
        past), DefectTurnover.read(table(last), record)]);
    // One closed and gone to the record, one a duplicate, one opened again; of two found, one mended.
    expect(week({ 'ZZ-01': 'open', 'ZZ-03': 'open', 'ZZ-04': 'duplicate of ZZ-01', 'ZZ-05': proof, 'ZZ-06': 'open' },
      table({ 'ZZ-00': proof, 'ZZ-02': proof }))).toEqual({ open: 3, closed: ['ZZ-02'], found: ['ZZ-05', 'ZZ-06'],
      mended: ['ZZ-05'], aside: ['ZZ-04'], again: ['ZZ-03'], left: 3, unproved: [] });
    // And fails where one is closed with no spec named, or by one that is not there.
    expect(week({ 'ZZ-01': 'closed: seen to be gone', 'ZZ-02': 'closed: test/small/no-such-spec', 'ZZ-03': proof,
      'ZZ-04': 'open' }).unproved).toEqual(['ZZ-01', 'ZZ-02']);
  });
  // Some twenty defects stood open in the feature files, and the count read the buglist alone (OR-14080).
  it('counts a defect of a feature file with the buglist\'s, and nothing there that is only wanted', () => {
    const bugs = '| id | what | status | pri |\n|---|---|---|---|\n| ZZ-01 | a | open | P2 |';
    const stood = (...lines: string[]) => {
      const { scenarios } = FeatureFiles.parse(lines.join('\n'), 'zz.feature');
      return DefectTurnover.read(bugs, '', scenarios.map(s => RegisterTickets.scenario(s)));
    };
    const defect = ['  @ZZ-02 @P2 @defect', '  Scenario: a', '    Wanted: b'];
    const wanted = ['  @ZZ-03 @P2 @requirement', '  Scenario: c', '    Wanted: d'];
    const spec = '    Spec: test/small/register-count.test.ts';
    const [open, met] = [stood(...defect, ...wanted), stood(...defect, spec, '    Test: e', ...wanted)];
    expect(DefectTurnover.count([open, met])).toMatchObject({ open: 2, closed: ['ZZ-02'], found: [], left: 1,
      unproved: [] });
    const lost = stood(...defect, spec.replace('register-count', 'no-such-spec'), '    Test: e');
    expect(DefectTurnover.count([open, lost]).unproved).toEqual(['ZZ-02']);
  });
});
