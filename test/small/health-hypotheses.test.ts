import { describe, expect, it } from 'bun:test';
import { Hypotheses, type Bet, type World } from '../../scripts/health/hypotheses';
import type { ColdRound } from '../../scripts/health/cold-play';

// The hypotheses ledger (doc/architecture/hypotheses.json): each bet waits to land, waits on its rounds, then is held,
// missed or unclear, with a running hit rate.
const round = (date: string, agency: number, beginning = 4): ColdRound => ({ date, session: `${date}-${agency}`,
  kind: 'reader', sha: 'a'.repeat(40), rubric: { id: 'first-hour', version: '1' }, total: 0, evidence: ['x'],
  criteria: { agency: { score: agency, max: 4 }, beginning: { score: beginning, max: 4 } } });
const world = (over: Partial<World> = {}): World => ({ states: new Map([['OR-1', 'closed'], ['OR-2', 'open']]),
  rounds: [round('2026-11-28', 2)], quality: { leg: 53 }, quantity: {}, ...over });
const bet = (over: Partial<Bet> = {}): Bet => ({ id: 'H', made: '2026-11-28', work: { rows: ['OR-1'] },
  measure: { kind: 'cold-play', criterion: 'agency' }, predicted: 1, ...over });

describe('the hypotheses ledger', () => {
  it('waits to land, then on two rounds after it, then judges the change against the prediction', () => {
    expect(Hypotheses.judge(bet({ work: { rows: ['OR-1', 'OR-2'] } }), world()).standing).toBe('waiting to land');
    expect(Hypotheses.judge(bet(), world({ rounds: [round('2026-11-28', 2), round('2026-11-29', 3)] })).said)
      .toBe('1 of 2');
    const two = (a: number, b: number): World => world({ rounds: [round('2026-11-28', 2), round('2026-11-29', a),
      round('2026-11-30', b)] });
    expect([Hypotheses.judge(bet(), two(3, 3)).standing, Hypotheses.judge(bet(), two(3, 2)).standing,
      Hypotheses.judge(bet(), two(2, 1)).standing]).toEqual(['held', 'unclear', 'missed']);
    expect(Hypotheses.judge(bet(), two(3, 3)).said).toBe('agency 2 → 3');
  });
  it('calls a bet unclear from the start where its criterion has no room for it', () => {
    const j = Hypotheses.judge(bet({ measure: { kind: 'cold-play', criterion: 'beginning' } }), world());
    expect([j.standing, j.said]).toEqual(['unclear', 'beginning already 4 of 4: no room for +1']);
  });
  it('reads a gate\'s measure once a night has moved it, and the owner\'s play as written in', () => {
    const leg = bet({ measure: { kind: 'quality', measure: 'leg' }, predicted: -0.2, from: 53 });
    expect(Hypotheses.judge(leg, world()).standing).toBe('waiting on rounds');
    expect(Hypotheses.judge(leg, world({ quality: { leg: 40 } })).standing).toBe('held');
    expect(Hypotheses.judge(leg, world({ quality: { leg: 50 } })).standing).toBe('unclear');
    expect(Hypotheses.judge(leg, world({ quality: { leg: 60 } })).standing).toBe('missed');
    const owner = bet({ measure: { kind: 'owner-play', said: 'wandering' }, predicted: 0 });
    expect(Hypotheses.judge(owner, world()).standing).toBe('waiting on rounds');
    expect(Hypotheses.judge({ ...owner, outcome: { date: '2026-11-30', value: 2, note: 'twice' } }, world()).standing)
      .toBe('missed');
  });
  it('keeps a running hit rate, and the ledger as kept reads', () => {
    const held = Hypotheses.judge(bet(), world({ rounds: [round('2026-11-28', 2), round('2026-11-29', 3),
      round('2026-11-30', 3)] }));
    expect(Hypotheses.rate([held, { ...held, standing: 'missed' }, { ...held, standing: 'unclear' }]))
      .toBe('1 of 2 held (50%)');
    expect(Hypotheses.rate([])).toBe('none judged yet');
    const bets = Hypotheses.read(process.cwd());
    expect(bets.map(b => b.id)).toEqual(['H-01', 'H-02', 'H-03', 'H-04', 'H-05']);
  });
});
