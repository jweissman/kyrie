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
    expect(said.every(e => / met \(|unmet \(/.test(e))).toBe(true);
    expect(budgets.evidence.some(e => e.startsWith(`the start's fall by deferral (${MissionExit.deferral})`))).toBe(true);
    const deferral = budgets.criteria.find(c => c.name.startsWith('the start falls by deferral'))!;
    if (!deferral.met) { expect(budgets.proved).toBe(false); }
  });
  it('waits on no person: a condition cold-verified and proved asks nothing more, and a play recorded is evidence', () => {
    const none: Condition = { ...cs[6]!, human: null, cold: true, proved: true };
    expect(MissionExit.level(none)).not.toContain('human');
    expect(MissionExit.level({ ...none, human: 'the owner, 7 Dec' })).toContain('played by a person (the owner, 7 Dec)');
    expect(MissionExit.markdown(cs)).toContain('evidence, never a requirement');
  });
  it('tells a direction the owner asked for apart from a defect, never counting it and never hiding it', () => {
    const owner = (id: string, kind: 'defect' | 'direction') => ({ id, pri: 'P1', state: 'open', kind,
      what: 'the owner\'s play, 8 December', status: 'open' }) as unknown as Parameters<typeof MissionExit.played>[1][number];
    const played = MissionExit.played('2026-11-29', [owner('OR-1', 'defect'), owner('OR-2', 'direction')]);
    const said = played.evidence.join('\n');
    expect(said).toContain('1 of them P0/P1 defects or requirements: OR-1');
    expect(said).toContain('directions among them, told apart and not counted: OR-2');
    expect(played.criteria.find(c => c.name.startsWith('the owner'))!.blockers).toEqual(['OR-1']);
  });
});
