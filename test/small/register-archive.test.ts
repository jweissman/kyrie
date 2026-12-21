import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RegisterArchive } from '../../scripts/register-archive';
import { RegisterState } from '../../scripts/register-state';
import { RegisterTickets } from '../../scripts/register-tickets';

// The record (the owner, 20 November: archive old items once verified or proved by a spec; and 28 December: the
// documentation compacted). A closed row moves from the buglist only on a spec that exists, a clean closure lint and a
// second reading (or a closure older than fourteen days); it moves as one line, its state, date, priority and
// capability read as they were; both readers read both files, so nothing counted is lost; and an id stands in only
// one of the two.
const root = RegisterTickets.root;
const ids = (file: string): string[] => readFileSync(join(root, file), 'utf8').split('\n')
  .filter(l => /^\| [A-Z][A-Z0-9-]+[a-z]? \|/.test(l)).map(l => l.split('|')[1]!.trim());
const today = new Date('2026-11-20T00:00:00Z');
const row = (status: string, state = RegisterTickets.state(status).state): Parameters<typeof RegisterArchive.why>[0] =>
  ({ id: 'ZZ-01', what: 'a thing', status, state, loose: false });
describe('the record', () => {
  const [record, bugs] = RegisterTickets.files.map(ids) as [string[], string[]];
  it('holds each id in only one of the record and the buglist, once', () => {
    expect(record.filter(id => bugs.includes(id))).toEqual([]);
    expect(record.filter((id, i) => record.indexOf(id) !== i)).toEqual([]);
  });
  it('is read by both readers with the buglist, every row counted', () => {
    const state = new Set(RegisterState.rows(RegisterTickets.text()).map(r => r.id));
    const tickets = new Set(RegisterTickets.rows(RegisterTickets.text()).map(r => r.id));
    expect([...record, ...bugs].filter(id => !state.has(id) || !tickets.has(id))).toEqual([]);
  });
  it('holds no live row, one line each, sorted by id', () => {
    const rows = RegisterTickets.rows(readFileSync(join(root, RegisterArchive.record), 'utf8'));
    expect(rows.filter(r => RegisterTickets.live.includes(r.state)).map(r => r.id)).toEqual([]);
    expect(rows.length).toBe(record.length);
    expect(record).toEqual([...record].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })));
  });
  it('moves a closed row only on a spec, a clean lint and a second reading or age', () => {
    const verdicts = ['fixed (19 Nov, verified): held by test/small/own-hex', 'fixed (2 Nov): test/small/own-hex',
      'closed (20 Nov, s3-45; for a second reading): test/small/own-hex', 'fixed (19 Nov): test/small/own-hex',
      'fixed (19 Nov, verified): nothing cited', 'fixed (19 Nov, verified): test/small/own-hex, test/no-such-spec',
      'met in part (20 Nov, tribunal): test/small/own-hex', 'open (19 Nov, verified): test/small/own-hex',
      'duplicate of ZZ-02 (verified): test/small/own-hex', 'deferred (verified): test/small/own-hex']
      .map(s => RegisterArchive.why(row(s), today).split(':')[0]);
    expect(verdicts).toEqual(['a second reading; held by test/small/own-hex',
      'closed 18 days ago; held by test/small/own-hex', ...Array<string>(6).fill('stays'),
      RegisterArchive.duplicate, 'stays']);
    // Old and settled (the owner, 20 November: "archive old/solved defects"): a duplicate, and a closure from before
    // proof specs were asked for, once older than the fortnight (undated: of the first compiling); never lately.
    expect(['fixed: nothing cited', 'fixed (2 Nov): nothing cited', 'duplicate of ZZ-02 (19 Nov)']
      .map(s => RegisterArchive.why(row(s), today))).toEqual([RegisterArchive.unproved, RegisterArchive.unproved,
      'stays: duplicate, lately']);
    expect(RegisterArchive.why({ ...row('fixed (19 Nov, verified): test/small/own-hex'), state: 'reference' }, today))
      .toBe('stays: reference');
  });
  it('lifts a row out of the buglist into the record as one line, read as it was', () => {
    const bugs = '# B\n\n## 1. I Play\n\n| id | what | sources | status | pri | blocked by | capability | when |\n'
      + '|---|---|---|---|---|---|---|---|\n| ZZ-01 | One two three four five six seven eight nine ten eleven twelve '
      + 'thirteen | E1 | **fixed (19 Nov, verified by the tribunal):** the reading, held by test/small/own-hex | P1 |  | '
      + 'scene | M22 |\n| ZZ-02 | b | E2 | open | P1 |  | scene | M22 |\n';
    const { moves } = RegisterArchive.moves(bugs, today);
    expect(moves.map(m => m.id)).toEqual(['ZZ-01']);
    expect(RegisterArchive.lift(bugs, moves)).not.toContain('ZZ-01');
    const placed = RegisterArchive.place('# Record\n\nWhat belongs here.\n', moves.map(m => RegisterArchive.line(m.row!)));
    expect(placed).toBe('# Record\n\nWhat belongs here.\n\n| id | what | status | pri | capability |\n'
      + '|---|---|---|---|---|\n| ZZ-01 | One two three four five six seven eight nine ten eleven twelve… | '
      + 'fixed (19 Nov): test/small/own-hex | P1 | scene |\n');
    expect(RegisterArchive.place(placed, moves.map(m => RegisterArchive.line(m.row!)))).toBe(placed);
    const was = RegisterTickets.rows(bugs).find(r => r.id === 'ZZ-01')!;
    const now = RegisterTickets.rows(placed).find(r => r.id === 'ZZ-01')!;
    expect([now.state, now.pri, now.capability, RegisterArchive.said(now.status)])
      .toEqual([was.state, was.pri, was.capability, RegisterArchive.said(was.status)]);
  });
  it('keeps the date a status is read by, where its lead does not say it', () => {
    const status = 'closed (r5, Nightly 50756729877 at 6feae5c96). test/small/own-hex (2). · before: open (27 Nov)';
    const compact = RegisterArchive.compact({ status, state: 'closed' });
    expect(compact).toBe('closed (r5) · 27 Nov: test/small/own-hex');
    expect(RegisterArchive.said(compact)).toBe(RegisterArchive.said(status));
  });
});
