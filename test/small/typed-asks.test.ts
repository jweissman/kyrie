import { describe, expect, it } from 'bun:test';
import { WorldConstructs, type Operator } from 'kyr-lang';
import { ChoiceIds } from '../../src/presentation/choice-ids';
import { Lessons } from '../../src/ui/lessons';

// What a row is, said by the engine as a field of it, never read back out of its id or its words (OR-5201): a
// question asked once more is the copy the language makes of it (Operator.recalls), not a command that ends
// "_again"; a lesson is what its act binds to teach (Lessons), not the words of its label.
const asked = { id: 'ask_wat_graves', name: 'Ask {wat} about the opened graves', description: '', topic: true,
  parameters: [], requires: { kind: 'boolean', value: true }, success: [{ kind: 'assert',
    call: { kind: 'call', name: 'knows', args: ['party', 'graves'] } }], failure: [] } as unknown as Operator;
describe('a question asked again, and a lesson', () => {
  it('is asked again by the copy the language makes of it, which says what it asks again', () => {
    const [again] = WorldConstructs.recall('graves', asked as never);
    expect(again).toMatchObject({ id: 'ask_wat_graves_again', recalls: 'ask_wat_graves' });
    expect(ChoiceIds.again(again!)).toEqual({ again: true });
    expect(ChoiceIds.again(asked)).toEqual({});
  });
  it('is never known by its id\'s suffix: an act named so that is no copy is no question asked again', () => {
    expect(ChoiceIds.again({ id: 'riddle_again', schema: 'riddle_again', topic: true } as never)).toEqual({});
    expect(ChoiceIds.again({ id: 'ask_wat_graves_once_more', recalls: 'ask_wat_graves' } as never))
      .toEqual({ again: true });
  });
  it('teaches what its act binds, by name, whatever its label says', () => {
    const names = new Map([['cleave', 'Cleave'], ['fireball', 'Fireball']]);
    const train = { id: 'train_member(a,b,c,cleave,d)', schema: 'train_member', name: 'Have a go at it',
      bindings: { actor: 'a', mentor: 'b', student: 'c', lesson: 'cleave', site: 'd' } } as unknown as Operator;
    const learn = { id: 'learn_spell(a,c,fireball)', schema: 'learn_spell', name: 'Have Wenna learn Fireball',
      bindings: { actor: 'a', member: 'c', spell: 'fireball' } } as unknown as Operator;
    expect([Lessons.of(train, names), Lessons.of(learn, names)])
      .toEqual([{ lesson: 'Cleave' }, { lesson: 'Fireball' }]);
    expect(Lessons.of({ id: 'buy_item(a,b)', schema: 'buy_item', bindings: {} } as unknown as Operator, names)).toEqual({});
  });
});
