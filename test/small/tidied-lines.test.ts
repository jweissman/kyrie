import { describe, expect, it } from 'bun:test';
import { Narration, type Tidied } from '../../src/presentation/narration';
import { LineMoments } from '../../src/presentation/line-moments';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import type { BattleState, CombatEvent } from '../../src/model';

// An act's lines are tidied as they were made, each with what it is and what it gained from its event (OR-5203): two
// who each gain the same are said once by what they gained, never by the words; what a line is (a level, something
// seen through, a roll) goes with it as tidied, its who set in its sentence's case; and the words are as they were.
const state = { combatants: [{ id: 'w', name: 'Wenna' }, { id: 'r', name: 'the rat' }, { id: 'h', name: 'Hild' }],
  turn: 0, actor: '', outcome: null } as unknown as BattleState;
const made = (e: CombatEvent): Tidied & { kind: string } => {
  const text = CombatPresenter.format(e, state);
  return { text, kind: 'event', ...LineMoments.moment(e, state), ...Narration.gain(e, state, text) };
};
const seen = (id: string): CombatEvent => ({ type: 'gain', turn: 0, actor: id, target: id, amount: 300,
  seen: 'the fever', detail: 'experience: the fever, seen through' });
describe('an act\'s lines, tidied', () => {
  it('say several who each gained the same once, by what each gained, and what they saw through together', () => {
    const [one] = Narration.tidied([made(seen('w')), made(seen('r')), made(seen('h'))], false);
    expect(one!.text).toBe('Wenna, the rat and Hild each gain 300 experience: the fever, seen through.');
    expect(one!.ended).toEqual({ who: 'Wenna, the rat and Hild', gain: 'each gain', amount: '300', what: 'the fever' });
  });
  it('keep what a line is as it is set in its sentence\'s case, its who so too', () => {
    const [rat] = Narration.tidied([made(seen('r'))], false);
    expect([rat!.text, rat!.ended?.who]).toEqual(['The rat gains 300 experience: the fever, seen through.', 'The rat']);
  });
  // The words no longer decide: lines worded as gains that the engine did not make so are not said as one, and lines
  // made so are, whatever words the narration first gave them.
  it('merge by what was gained, never by the words', () => {
    const worded = ['Wenna gains 10 experience.', 'Hild gains 10 experience.'].map(text => ({ text, kind: 'event' }));
    expect(Narration.tidied(worded, false).map(l => l.text)).toEqual(worded.map(l => l.text));
    const gained = { amount: '10', what: '' };
    const said = [{ text: 'Wenna is rewarded.', kind: 'event', gained: { who: 'Wenna', ...gained } },
      { text: 'Hild is rewarded.', kind: 'event', gained: { who: 'Hild', ...gained } }];
    expect(Narration.tidied(said, false).map(l => l.text)).toEqual(['Wenna and Hild each gain 10 experience.']);
  });
  // A check made in a talk (a topic that asks a skill, the shrine's insight) told in the very words it always was,
  // with the roll it was (test/deep-argument read it in the words of the act's lines).
  it('tell a talk\'s check in its own words, with its roll', () => {
    const check = { type: 'check', turn: 0, actor: 'w', skill: 'insight', rolled: 15, difficulty: 13, success: true,
      die: 12, stat: 'wisdom', modifier: 3 } as CombatEvent;
    const [roll] = Narration.tidied([{ ...made(check), kind: 'roll' }], false);
    expect(roll!.text).toBe('Wenna makes the insight check (d20 12 + wisdom 3 = 15 against 13).');
    expect(roll!.roll).toMatchObject({ who: 'Wenna', what: 'insight', die: 12, need: 10, made: true });
  });
  it('tell nothing of what a line gained, and nothing of what it was once turned into other words', () => {
    const said = Narration.said({ ...made(seen('w')), kind: 'event' }), turned = Narration.said(made(seen('w')), 'You gain it.');
    expect(['gained' in said, !!said.ended, 'gained' in turned, !!turned.ended]).toEqual([false, true, false, false]);
  });
});
