import { describe, expect, it } from 'bun:test';
import type { Change, Operator } from 'kyr-lang';
import { PlayRuling, type RulingPlace } from '../src/cli/service/play-ruling';
import { RulingVet } from '../src/cli/service/play-ruling-vet';

const place: RulingPlace = { host: 'longman', hostName: 'The Long Man', here: 'green', entities: [
  { id: 'longman__hob', name: 'Hob', type: 'person' }, { id: 'longman__green', name: 'the green', type: 'place' },
] as never, check: { skill: 'performance', toBeat: 15 } as RulingPlace['check'] };
const attempt = { sessionId: 's', expectedRevision: 0, actor: 'party' as const, label: 'Sing on the green',
  intent: 'I sing for coins', reason: 'a busker', minutes: 30, skill: 'performance' as const,
  difficulty: 'dc_fair' as const, success: ['Increase quantity(party, gold) by 1.'], result: 'A coin.',
  otherwise: 'No one stops.' };

class Ruled {
  static change(kind: Change['kind'], name: string, args: string[], value?: number): Change {
    return { kind, call: { name, args }, ...value === undefined ? {} : { value: { kind: 'number', value } } } as never;
  }
  static vet(success: Change[], failure: Change[] = [], checked = true) {
    const action = { id: 'longman__ruling_k', success, failure } as unknown as Operator;
    return RulingVet.vet(action, { host: 'longman', latch: '_k', checked, goals: new Set(['longman__freed']),
      findable: new Set(['longman__hob_lies']) });
  }
}

describe('what a ruling may compile to', () => {
  it('passes a checked purse, refuses the engine\'s own, a goal, an unchecked gain, a failure\'s reward, too much', () => {
    expect(Ruled.vet([Ruled.change('increase', 'quantity', ['actor', 'gold'], 2)]).success)
      .toEqual(['increase quantity(party, gold) by 2']);
    expect(() => Ruled.vet([Ruled.change('assert', 'at', ['actor', 'longman__green'])])).toThrow('engine\'s own');
    expect(() => Ruled.vet([Ruled.change('assert', 'longman__freed', ['actor'])])).toThrow();
    expect(() => Ruled.vet([Ruled.change('increase', 'quantity', ['actor', 'gold'], 2)], [], false))
      .toThrow('A gain needs a check');
    expect(() => Ruled.vet([], [Ruled.change('increase', 'quantity', ['actor', 'gold'], 1)]))
      .toThrow('A failure cannot reward');
    expect(() => Ruled.vet([Ruled.change('increase', 'quantity', ['actor', 'gold'], 50)])).toThrow();
  });

  it('can feed a hungry company through the same meal rule with a checked gain', () => {
    const { kyr } = PlayRuling.write({ ...attempt, success: ['the company shares a feast'] }, place, PlayRuling.library());
    expect(kyr).toContain('hungry(actor)');
    expect(kyr).toContain('Assert sharedTable(actor).');
    const change = Ruled.change('assert', 'sharedTable', ['actor']);
    expect(Ruled.vet([change]).success).toEqual(['assert sharedTable(party)']);
    expect(() => Ruled.vet([change], [], false)).toThrow('A gain needs a check');
  });
  it('requires a check to win the same welcome as a petition', () => {
    const { kyr } = PlayRuling.write({ ...attempt, with: 'Hob', success: ['Hob welcomes you again'] }, place, PlayRuling.library());
    expect(kyr).toContain('coldHouse(actor, hob, green)');
    expect(kyr).toContain('Assert sweetened(hob, actor).');
    const change = Ruled.change('assert', 'sweetened', ['longman__hob', 'actor']);
    expect(Ruled.vet([change]).success).toEqual(['assert sweetened(hob, party)']);
    expect(() => Ruled.vet([change], [], false)).toThrow('A gain needs a check');
  });
  it('writes one latched action of the place\'s own names, and refuses a death and another world\'s names', () => {
    const library = PlayRuling.library(), { terms, kyr } = PlayRuling.write(attempt, place, library);
    expect(terms.actionId).toBe(`longman__ruling_${terms.key}(party,longman__green)`);
    expect(kyr).toContain(`not ruled_${terms.key}(actor)`);
    expect(kyr).toContain('Increase quantity(actor, gold) by 1.');
    expect(PlayRuling.write({ ...attempt, standing: true }, place, library).kyr).toContain(`ruledNext_${terms.key}`);
    expect(() => PlayRuling.write({ ...attempt, success: ['Hob dies'] }, place, library)).toThrow('dice');
    expect(() => PlayRuling.write({ ...attempt, success: ['Assert owes(rivals__vane, party).'] }, place, library))
      .toThrow('not of this place\'s world');
  });
});
