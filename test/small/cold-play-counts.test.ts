import { describe, expect, it } from 'bun:test';
import { ColdCounts, type Press, type Turn } from '../../scripts/cold-play/counts';

// A cold round counted from its own log (OR-14173): what each press came to, by its number, the round's first being 1.
const page = (at: string, lines: string[], more: Partial<Turn> = {}): Turn => ({ moment: 'explore', at,
  scene: { lines: [...lines, 'Talk to Odo'] }, offer: { primary: [{ label: 'Talk to Odo' }], rest: [] }, ...more });
const green = 'The green slopes to a pond, and geese stand about in it.';
describe('the counts of a cold round', () => {
  it('finds the outcomes, each the first time alone, and the presses that came to nothing', () => {
    const played: [Press, Turn][] = [
      [{ act: 'exit:mill' }, page('the mill', ['The wheel stands still.'])],
      [{ act: 'odo#talk' }, page('the mill', ['‘Mind the step,’ says Odo.'], { moment: 'talk' })],
      [{ act: 'talk:back' }, page('the mill', ['The wheel stands still.'])],
      [{ look: true }, page('the mill', ['The wheel stands still.'])],
      [{ act: 'search' }, page('the mill', ['The wheel stands still.'])],
      [{ act: 'search' }, page('the mill', ['The wheel stands still.'])],
      [{ act: 'exit:attic' }, { error: 'No row exit:attic' }],
      [{ act: 'rat/0:Attack' }, page('the mill', ['A rat stands against you.'], { moment: 'combat' })],
      [{ act: 'fight:through' }, page('the mill', ['You each gain 5 experience', 'In the Book: The mill had a rat'])],
      [{ act: 'exit:green' }, page('the green', [green], { by: 'fallback' })],
    ];
    const c = ColdCounts.of([page('the green', [green]), ...played.map(p => p[1])], played.map(p => p[0]));
    expect(c.outcomes).toEqual({ place: 1, person: 1, fight: 1, gain: 1, learned: 1 });
    expect([c.presses, c.withOutcome, c.pressesPerOutcome]).toEqual([9, 3, 3]);
    expect(c.wasted).toEqual({ paging: [], back: [3], refused: [6], again: [5] });
    expect([c.untold, c.fallback, c.repeated]).toEqual([[4], [9], { times: 1, most: [{ said: green, times: 2 }] }]);
    expect(c.pacing).toEqual({ talkOrFight: { press: 2, by: 5 }, fight: { press: 7, by: 10 },
      explored: { press: 1, by: 20 } });
  });
});
