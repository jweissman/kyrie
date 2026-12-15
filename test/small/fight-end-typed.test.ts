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
      { text: 'Victory at the ford. Wenna is down.', kind: 'event', concluded: true, down: ['Wenna'] }])).toEqual(['Victory at the ford.', 'Wenna is down.']);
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
  // Of several fights in one command, each fight's end is its own (bout), though their words are alike (OR-8701).
  it('keeps each of several fights\' ends, by its end, and says each once', () => {
    const won = (bout: number) => ({ text: 'The fight is won.', kind: 'fight', concluded: true as const, bout });
    const lines = [won(0), { text: 'The thane comes at you.', kind: 'fight' }, won(1), won(1)];
    expect(Narration.once(lines).map(l => l.text)).toEqual(['The fight is won.', 'The thane comes at you.',
      'The fight is won.']);
    expect(Narration.tidy([won(0), { text: 'The thane falls.', kind: 'fight' }, won(1),
      { ...won(1), text: 'The fight is won. Wenna is down.', down: ['Wenna'] }])).toEqual(['The fight is won.',
      'The thane falls.', 'The fight is won.', 'Wenna is down.']);
  });
});
// Someone said down after their fall says it twice (OR-5203's second family): known by the fall's event (fell) and the
// company's state after the fight (ActionFeedback.downed, a line's down), never by "falls." and "is down." matched.
describe('a fall told once (OR-5203)', () => {
  const wenna = { combatants: [{ id: 'w', name: 'Wenna' }], turn: 1, actor: '', outcome: null } as unknown as BattleState;
  it('is the line its death event made', () => {
    expect(LineMoments.moment({ type: 'death', actor: 'w', turn: 2 } as unknown as CombatEvent, wenna).fell).toBe('Wenna');
  });
  it('drops who is down after the fight where their fall is told, by who fell, whatever the words', () => {
    expect(Narration.tidy([{ text: 'Wenna crumples.', kind: 'fight', fell: 'Wenna' },
      { text: 'The fight is won.', kind: 'fight', concluded: true },
      { text: 'The fight is won. Wenna is senseless.', kind: 'fight', concluded: true, down: ['Wenna'] }]))
      .toEqual(['Wenna crumples.', 'The fight is won.']);
    // Down, but not told falling: still said.
    expect(Narration.tidy([{ text: 'The fight is won.', kind: 'fight', concluded: true },
      { text: 'The fight is won. Bran is down.', kind: 'fight', concluded: true, down: ['Bran'] }]))
      .toEqual(['The fight is won.', 'Bran is down.']);
    // The words alone, no event of either: nothing is taken for a fall said twice.
    expect(Narration.tidy([{ text: 'Wenna falls.', kind: 'event' }, { text: 'Wenna is down.', kind: 'event' }]))
      .toEqual(['Wenna falls.', 'Wenna is down.']);
  });
});
// A thing got said already (OR-5203's third family): the gain's line carries who got what, in its words, from its event
// (LineMoments: got), never parsed out of "gains 1" or "takes"; said already in another line that names the thing (the
// act's own words: names), it is not said again, never by either's words (test/small/narration-typed).
describe('a thing got told once (OR-5203)', () => {
  const elen = { combatants: [{ id: 'e', name: 'Elen' }], turn: 1, actor: '', outcome: null } as unknown as BattleState;
  const gain = (detail: string, amount = 1) => ({ type: 'gain', target: 'e', detail, amount, turn: 1 }) as unknown as
    CombatEvent;
  it('is the line its gain event made, the thing in the line\'s words', () => {
    expect([gain('the silver'), gain('Torch'), gain('gold', 12), gain('level 3')].map(e => LineMoments.moment(e, elen).got))
      .toEqual([{ who: 'Elen', what: 'the silver' }, { who: 'Elen', what: 'a torch' }, undefined, undefined]);
  });
  it('is not said again after a line that says it, and a line in the same words but no gain is kept', () => {
    expect(Narration.tidy([{ text: 'Elen lifts the silver out of the chest.', kind: 'telling', names: ['e', 'silver'] },
      { text: 'Elen takes the silver.', kind: 'event', got: { who: 'Elen', what: 'the silver' }, item: 'silver' }]))
      .toEqual(['Elen lifts the silver out of the chest.']);
    expect(Narration.tidy([{ text: 'Elen lifts the silver out of the chest.', kind: 'event' },
      { text: 'Elen takes the silver.', kind: 'event' }]))
      .toEqual(['Elen lifts the silver out of the chest.', 'Elen takes the silver.']);
  });
});

// A blow's dice and hit points, and a save told as resisted (OR-5203's last family): the telling's words made from the
// event (CombatPresenter.retold, LineMoments' retold), never rewritten from the chronicle's by its words.
describe('a blow and a save, told from their events (OR-5203)', () => {
  const both = { combatants: [{ id: 'w', name: 'Wenna', team: 'fighters' }, { id: 'r', name: 'the rat', team: 'goblins' }],
    turn: 1, actor: '', outcome: null } as unknown as BattleState;
  const told = (e: object) => {
    const event = { turn: 1, ...e } as unknown as CombatEvent, moment = LineMoments.moment(event, both);
    return Narration.tidy([{ text: moment.retold?.made ?? 'unchanged', kind: 'fight', ...moment }]);
  };
  it('says what one of the company has left of a blow, a foe\'s with nothing counted, and a save resisted', () => {
    expect(told({ type: 'damage', actor: 'r', target: 'w', amount: 3, rolled: 3, hp: 8, damageType: 'piercing' }))
      .toEqual(['Wenna takes 3 piercing damage (8 HP left).']);
    expect(told({ type: 'damage', actor: 'w', target: 'r', amount: 5, rolled: 5, hp: 2, damageType: 'slashing' }))
      .toEqual(['The rat takes 5 slashing damage.']);
    expect(told({ type: 'save', actor: 'r', target: 'w', success: true, kind: 'wisdom', rolled: 14, difficulty: 12 }))
      .toEqual(['Wenna resists (wisdom).']);
  });
  it('keeps a line whose words were changed after it was made, rather than reading them', () => {
    const event = { type: 'damage', turn: 1, actor: 'r', target: 'w', amount: 3, rolled: 3, hp: 8, damageType: 'piercing' };
    const moment = LineMoments.moment(event as unknown as CombatEvent, both);
    expect(Narration.tidy([{ text: 'You take 3 piercing damage (8 HP; roll 3).', kind: 'fight', ...moment }]))
      .toEqual(['You take 3 piercing damage (8 HP; roll 3).']);
  });
});
