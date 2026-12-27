import { describe, expect, it } from 'bun:test';
import { QuantityLeads } from '../../scripts/quantity/leads';
import type { Offered, Said } from '../../src/cli/runner';
import type { Glance } from '../../src/presentation/glance-types';

// The world gate's curious wanderer (QuantityLeads.wander) goes on wandering whatever a row loses its mark, and what
// the page leads for without a mark is worth going to as it was when it bore one (OR-10724).
const row = (id: string, aspects: string[] = []): Offered => ({ id, label: id, aspects, type: 'act', marks: [] });
const said = (...primary: Offered[]): Said => ({ offer: { primary, rest: [] } }) as unknown as Said;
const next = (at: Said, tried: string[] = [], walked: [string, number][] = []) =>
  QuantityLeads.wander(at, 'taproom', new Map(walked), new Set(tried.map(t => `taproom|${t}`)));
const talk = row('oswy#talk', ['companionship']), leave = row('take_leave(oswy)');

describe('the world gate\'s wanderer', () => {
  it('takes its leave of a talk with nothing left to press, though the leave is unmarked', () => {
    expect(next(said(talk, leave))).toBe('oswy#talk');
    expect(next(said(talk, leave), ['oswy#talk'])).toBe('take_leave(oswy)');
    expect(next(said(talk, leave), ['oswy#talk', 'take_leave(oswy)'])).toBe('take_leave(oswy)');
  });
  it('leaves no talk while there is a way to take, and walks nowhere where nothing is offered', () => {
    const way = row('exit:green');
    expect(next(said(leave, way))).toBe('exit:green');
    expect(next(said(leave, way), [], [['exit:green', 3]])).toBe('exit:green');
    expect(next(said(row('wait')))).toBeUndefined();
  });
  // On the page a press on a row that asks does nothing but ask; the runner does it at once. Twelve of the gate's
  // twenty lives had died at their eighth act of a yes nobody gave (OR-12232).
  it('says yes to no question the page puts while a way that asks nothing is open, and to one where none is', () => {
    const asks = (id: string, aspects?: string[]): Offered => ({ ...row(id, aspects), aside: 'more than you can take' });
    const back = row('exit:green');
    expect(next(said(asks('exit:mint'), back), [], [['exit:green', 3]])).toBe('exit:green');
    expect(next(said(asks('fight(ferrets)', ['danger']), leave))).toBe('take_leave(oswy)');
    // Nothing else goes anywhere: the way that asks is taken, never a life ended for want of one.
    expect(next(said(asks('exit:mint'), row('wait')))).toBe('exit:mint');
    // One that asks nothing is taken as before, marked for a danger or not.
    expect(next(said(row('exit:mint', ['danger']), back), [], [['exit:green', 3]])).toBe('exit:mint');
  });
  it('counts what the page leads for without a mark as worth going to, and a plain row as nothing', () => {
    const glance = { acts: [{ choice: 'cart', command: 'tip(cart)', weighs: true }, { choice: 'wait' }],
      lenses: {} } as unknown as Glance;
    const weighed = QuantityLeads.weighed(glance);
    expect(QuantityLeads.besides(said(row('tip(cart)')), false, weighed)).toBe(true);
    expect(QuantityLeads.besides(said(row('wait')), false, weighed)).toBe(false);
    expect(QuantityLeads.besides(said(row('step', ['undertaking'])), true, weighed)).toBe(false);
  });
});
