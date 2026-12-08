import { describe, expect, it } from 'bun:test';
import { LineMoments } from '../../src/presentation/line-moments';
import { Narration } from '../../src/presentation/narration';
import type { BattleState, CombatEvent } from '../../src/model';

// How a fight ended is said once, known by the event that ended it (OR-5203's first family; the critical-path
// review's chain): the line made of a fight's end event is concluded (LineMoments.moment), and the tidying keeps the
// one it says and strips it from a line that says it again, by that, never by matching its sentence against the
// words a fight's end is said in (Narration.ends, deleted).
const state = { combatants: [], turn: 1, actor: '', outcome: 'fighters' } as unknown as BattleState;
const end = (outcome: string, extra: object = {}) => ({ type: 'end', turn: 3, outcome, reason: 'elimination', ...extra }) as
  unknown as CombatEvent;
describe('a fight\'s end, told from its event (OR-5203)', () => {
  it('is the line its end event made: won, lost, even, the company clear; not a band yielding, nor a foe fleeing', () => {
    expect([end('fighters'), end('goblins'), end('draw'), end('escaped', { fled: { actor: 'p', team: 'fighters' } }),
      end('goblins', { reason: 'yielded' })].map(e => LineMoments.moment(e, state).concluded)).toEqual([true, true, true, true, true]);
    expect([end('fighters', { reason: 'yielded' }), end('escaped', { fled: { actor: 'w', team: 'goblins' } })]
      .map(e => LineMoments.moment(e, state).concluded)).toEqual([undefined, undefined]);
  });
  it('is said once, by what the line is, whatever its words', () => {
    // A fight's end worded otherwise is still the end: said again at the head of a line, it is said there no more.
    expect(Narration.tidy([{ text: 'Victory at the ford.', kind: 'fight', concluded: true },
      { text: 'Victory at the ford. Wenna is down.', kind: 'event' }])).toEqual(['Victory at the ford.', 'Wenna is down.']);
    // Words a fight's end is said in, but no end's line: nothing is taken for the end.
    expect(Narration.tidy([{ text: 'The fight is won.', kind: 'event' },
      { text: 'The fight is won. Wenna is down.', kind: 'event' }])).toEqual(['The fight is won.',
      'The fight is won. Wenna is down.']);
  });
  it('keeps a fight\'s blows told alike, and its end once', () => {
    const lines = [{ text: 'Wenna hits the wolf.', kind: 'fight' }, { text: 'Wenna hits the wolf.', kind: 'fight' },
      { text: 'The fight is won.', kind: 'fight', concluded: true as const },
      { text: 'The fight is won.', kind: 'fight', concluded: true as const }];
    expect(Narration.once(lines).map(l => l.text)).toEqual(['Wenna hits the wolf.', 'Wenna hits the wolf.',
      'The fight is won.']);
  });
});
