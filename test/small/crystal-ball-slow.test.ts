import { describe, expect, it } from 'bun:test';
import { Oracle, type OracleDecision, type OracleReport } from '../../src/presentation/oracle';

// The crystal ball says what a long session needs (OR-8553, the owner, 13 December: an act of 11 s in 214 decisions,
// the ball saying neither which nor why): the slowest acts with their parts, the p90, and the median over each quarter
// of the session, in the order the decisions were made.
const report: OracleReport = { build: { commit: 'c', stamp: 's' }, save: { checkpoint: 1, kept: 2 } };
const decisions: OracleDecision[] = Array.from({ length: 16 }, (_, i) => ({ ms: 100 + i * 10, act: `go(w${i})` }));
decisions[9] = { ms: 11198.4, act: 'go(wood_down,ud)', parts: { engine: 10900, screen: 120, narrative: 92, waited: 0 } };
describe('the crystal ball over a long session', () => {
  it('names the slowest acts with their parts, the p90 and the median by quarter', () => {
    const text = Oracle.text(Oracle.timings(report, { start: 107, decisions }));
    expect(text).toContain('16 decisions, median 180 ms, p90 250 ms, slowest 11198 ms');
    expect(text).toContain('slowest acts: 11198 ms go(wood_down,ud) (engine 10900, screen 120, narrative 92) | 250 ms');
    expect(text).toContain('median by quarter of the session: 120 ms → 160 ms → 210 ms → 240 ms');
  });
  // The owner's crystal ball, 21 December (talirawe, the oubliette): an act of 2,641 ms whose engine, screen, telling
  // and page came to 156; the rest was the request queued behind what the worker was taking up between frames, which
  // the ball had not said. It says each part now: the wait, and the request's crossing to the engine and back.
  it('says what an act waited on, and its crossing to the engine and back', () => {
    const last = Oracle.timed({ label: 'Turn your back to the draught', command: 'turn' },
      { engine: 74, screen: 26, narrative: 39, waited: 310 });
    const text = Oracle.text({ ...report, last }, { viewport: '1438×954 @1x', agent: 'a', draw: 17, total: 2641,
      crossing: { to: 2150, worker: 470, back: 4 } });
    expect(text).toContain('telling 39 ms · waited 310 ms on what was being taken up · page 17 ms · total 2641 ms');
    expect(text).toContain('to the engine 2150 ms, in it 470 ms, back 4 ms');
  });
});
