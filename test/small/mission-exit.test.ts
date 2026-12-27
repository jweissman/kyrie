import { describe, expect, it } from 'bun:test';
import { MissionExit, type Condition } from '../../scripts/health/exit';
import { readFileSync } from 'node:fs';
import { ColdPlay, type Judged } from '../../scripts/health/cold-play';
import { PlanningViews } from '../../scripts/planning-views';
import { QualityBands } from '../../scripts/quality/bands';

// M22-beta's exit conditions (BRIEF.md §11; scripts/health/exit.ts), read from the instruments that measure them:
// all seven, in order, each told at the four levels §11 asks a closeout to keep apart; a budget over its target said
// unmet, never met; and human acceptance outstanding wherever no human's acceptance is recorded, never inferred from
// the cold rounds or a structural proof.
describe('the exit conditions', () => {
  it('builds the exit report from its current instruments', () => {
    expect(MissionExit.run(true)).toBe(0);
    expect(readFileSync(MissionExit.page, 'utf8')).toContain('# M22-beta: the exit conditions');
  });
  const cs = MissionExit.conditions('2026-11-29');
  it('are the seven of BRIEF.md §11, each told implemented, proved and cold-agent verified', () => {
    expect(cs.map(c => c.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const c of cs) {
      const [made, proved, cold, played] = MissionExit.level(c).split(' · ');
      expect([made, proved]).toEqual([`${c.implemented ? '' : 'not '}implemented`,
        `${c.proved ? '' : 'not '}structurally proved`]);
      expect(cold).toMatch(/^(cold agents: not this condition's|(not )?cold-agent verified)$/);
      // Humans are never the gate (the owner, 7 December): a person's play is said only where it is recorded.
      expect(played === undefined || /^played by a person \(.+\)$/.test(played)).toBe(true);
      expect(c.evidence.length).toBeGreaterThan(0);
    }
  });
  // The numbers a direction and a forcing function, not the bar (the owner, 18 December): each said met or unmet,
  // never dropped; the condition proved by the start's fall by deferral (OR-7850), not by every number met.
  it('says a budget over its target unmet, and proves the condition by the start\'s fall by deferral', () => {
    const budgets = cs.find(c => c.n === 3)!, said = budgets.evidence.filter(e => !e.startsWith('the start\'s fall'));
    expect(said.length).toBeGreaterThan(0);
    // Each budget with a target said met or unmet; each p95 beside it by its ratchet, held or broken on main's last
    // night (§11.3: "including p95").
    expect(said.every(e => / met \(|unmet \(|its ratchet|ratchet broken/.test(e))).toBe(true);
    expect(said.some(e => e.startsWith('p95 '))).toBe(true);
    expect(budgets.evidence.some(e => e.startsWith(`the start's fall by deferral (${MissionExit.deferral})`))).toBe(true);
    const deferral = budgets.criteria.find(c => c.name.startsWith('the start falls by deferral'))!;
    if (!deferral.met) { expect(budgets.proved).toBe(false); }
  });
  // The first frame and the first act read together (the owner's review of 21 December, item 5.7): the first act
  // pressed at once beside the first act, against the first act's 1.5 s; said unread, never dropped, where unread.
  it('reads the first act pressed at once beside the first act, against the first act\'s target', () => {
    const names = cs.find(c => c.n === 3)!.criteria.map(c => c.name), labels = QualityBands.labels;
    const first = names.indexOf(labels.first), atOnce = names.indexOf(labels.atOnce);
    expect([first >= 0, atOnce]).toEqual([true, first + 1]);
    expect(cs.find(c => c.n === 3)!.criteria[atOnce]!.target).toBe('< 1.5 s');
    const unread = MissionExit.unread([], ['atOnce']);
    expect(unread.map(r => [r.id, r.reading, r.status])).toEqual([['atOnce', null, 'no reading']]);
  });
  it('waits on no person: a condition cold-verified and proved asks nothing more, and a play recorded is evidence', () => {
    const none: Condition = { ...cs[6]!, human: null, cold: true, proved: true };
    expect(MissionExit.level(none)).not.toContain('human');
    expect(MissionExit.level({ ...none, human: 'the owner, 7 Dec' })).toContain('played by a person (the owner, 7 Dec)');
    expect(MissionExit.markdown(cs)).toContain('evidence, never a requirement');
  });
  // §11.4's criteria by id (the lead's ruling, 21 December): the played loop's requirements (OR-8129, OR-2053) and the
  // owner's reports that are its defects (OR-8558, OR-8485); every other report of the owner's told as a direction,
  // never counted and never hidden. Until then every open P0/P1 the owner's play had filed held the condition.
  it('holds played quality by its criteria by id, the owner\'s other reports told as directions', () => {
    const row = (id: string, state: string) => ({ id, pri: 'P1', state, kind: 'defect',
      what: 'the owner\'s play, 8 December', status: state }) as unknown as Parameters<typeof MissionExit.played>[1][number];
    const ids = MissionExit.loop.map(c => c.id);
    expect(ids).toEqual(['OR-8129', MissionExit.departure, 'OR-8558', 'OR-8485']);
    const open = MissionExit.played('2026-11-29', [...ids.map(id => row(id, id === 'OR-8558' ? 'open' : 'closed')),
      row('OR-1', 'open')]);
    expect(open.proved).toBe(false);
    expect(open.criteria.flatMap(c => c.blockers)).toEqual(['OR-8558']);
    const said = open.evidence.join('\n');
    expect(said).toContain('3 of 4 closed, open: OR-8558');
    expect(said).toContain('directions and not this condition\'s criteria: 1 (OR-1)');
    const closed = MissionExit.played('2026-11-29', [...ids.map(id => row(id, 'closed')), row('OR-1', 'open')]);
    expect(closed.proved).toBe(closed.implemented);
    // A criterion's row missing from the register is never met.
    expect(MissionExit.played('2026-11-29', []).criteria.flatMap(c => c.blockers)).toEqual(ids);
  });
  // The instruments read honestly (21 December): every cold round of the last three weeks on the latest rubric, not an
  // older rubric's chosen three; a kept budget measured more than two weeks ago stale, never measured; and authorial
  // leverage proved by a retained form that simplified real authored work, never by a form's existence alone.
  it('counts every cold round of three weeks on the latest rubric, the rounds judge.sh judged among them', () => {
    const r = (session: string, date: string, total: number, rubric: string): Judged =>
      ({ date, kind: 'careful-reader', session, total, rubric, client: 'the page' });
    const older = [r('a', '2026-12-01', 84, 'reference-loop v1'), r('b', '2026-12-02', 85, 'reference-loop v1'),
      r('c', '2026-12-05', 80, 'reference-loop v1')];
    expect(ColdPlay.latest(older, '2026-12-16').map(x => x.session)).toEqual(['a', 'b', 'c']);
    expect(ColdPlay.latest([...older, r('d', '2026-12-19', 39, 'reference-loop v2')], '2026-12-16')
      .map(x => x.session)).toEqual(['d']);
    expect(ColdPlay.latest(older, '2026-12-30').map(x => x.session)).toEqual([]);
    const judged = ColdPlay.judged('.').filter(x => x.rubric === 'reference-loop v2');
    expect(judged.length).toBeGreaterThan(0);
    expect(judged.every(x => x.total >= 0 && x.total <= 100 && x.kind.length > 0)).toBe(true);
  });
  it('says a kept budget measured more than two weeks ago stale', () => {
    const row = { id: 'fresh-start', label: 'A fresh start', target: 1000, unit: 'ms', reading: 3870,
      status: '4.0× the target', source: 'its run', date: '2026-11-28' };
    expect(MissionExit.aged(row, '2026-12-16')).toBe(true);
    expect(MissionExit.aged({ ...row, date: '2026-12-10' }, '2026-12-16')).toBe(false);
    expect(MissionExit.aged({ ...row, date: undefined }, '2026-12-16')).toBe(false);
  });
  it('proves authorial leverage only once a retained form has simplified real authored work', () => {
    const rows = [...PlanningViews.rows().values()], as = (state: string) => MissionExit.language(rows
      .map(x => x.id === MissionExit.script ? { ...x, state } : x) as typeof rows);
    const open = as('open'), closed = as('closed');
    expect(open.proved).toBe(false);
    expect(open.criteria.find(c => c.name.startsWith('a retained form'))!.blockers).toEqual([MissionExit.script]);
    expect(closed.criteria.find(c => c.name.startsWith('a retained form'))!.met).toBe(true);
  });
});
