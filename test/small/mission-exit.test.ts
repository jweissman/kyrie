import { describe, expect, it } from 'bun:test';
import { MissionExit, type Condition } from '../../scripts/health/exit';
import { readFileSync } from 'node:fs';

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
  it('are the seven of BRIEF.md §11, each told implemented, proved, cold-agent verified and human accepted', () => {
    expect(cs.map(c => c.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const c of cs) {
      const [made, proved, cold, human] = MissionExit.level(c).split(' · ');
      expect([made, proved]).toEqual([`${c.implemented ? '' : 'not '}implemented`,
        `${c.proved ? '' : 'not '}structurally proved`]);
      expect(cold).toMatch(/^(cold agents: not this condition's|(not )?cold-agent verified)$/);
      expect(human).toMatch(/^(human accepted \(.+\)|human acceptance outstanding)$/);
      expect(c.evidence.length).toBeGreaterThan(0);
    }
  });
  it('says a budget over its target unmet, and the condition unproved while one is', () => {
    const budgets = cs.find(c => c.n === 3)!;
    const unmet = budgets.evidence.filter(e => /unmet \(/.test(e));
    expect(budgets.evidence.every(e => / met \(|unmet \(/.test(e))).toBe(true);
    if (unmet.length) { expect(budgets.proved).toBe(false); }
  });
  it('holds human acceptance outstanding unless it is recorded, whatever the cold rounds say', () => {
    const none: Condition = { ...cs[6]!, human: null, cold: true, proved: true };
    expect(MissionExit.level(none)).toContain('human acceptance outstanding');
    expect(MissionExit.markdown(cs)).toContain('never asserted on proxy evidence');
  });
});
