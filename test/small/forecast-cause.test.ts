import { describe, expect, it } from 'bun:test';
import { ForecastCause, type ForecastFacts, type Memo } from '../../src/presentation/forecast-cause';
import type { Creature } from '../../src/creature';
import { FightChange } from '../../src/fight-change';
import { Hurt } from '../../src/presentation/hurt';

// A forecast that changes says why, from what it stands on (OR-10211; impatient-presser-v3-2, P46/P78/P121, P76/P77),
// and a fight's cost adds up (careful-reader-v3-6, P76). The goblins' and the charge's own cases are walked in
// test/features/conflict/fights-foretold.pin; here, the cause's own reading, by values alone.
const facts = (over: Partial<ForecastFacts> = {}): ForecastFacts => ({ dark: false, ours: [['tam', 16, []],
  ['wenna', 13, []]], foes: [['g1', 7], ['g2', 7]], level: 2, kit: '[]', terms: '{}', down: [], ...over });
const names = (id: string) => ({ name: id === 'wenna' ? 'Wenna Hale' : id === 'laucian' ? 'Laucian' : id, you: id === 'tam' });
describe('why a forecast changed', () => {
  it('names what changed, in the world\'s terms', () => {
    expect(ForecastCause.said(facts(), facts({ ours: [['tam', 4, []]], down: ['wenna'] }), names))
      .toBe('Wenna Hale is down and you are hurt');
    expect(ForecastCause.said(facts({ dark: true }), facts(), names)).toBe('you have a light');
    expect(ForecastCause.said(facts(), facts({ ours: [['tam', 16, ['candlelit']], ['wenna', 13, []]] }), names))
      .toBe('you go by candlelight');
    expect(ForecastCause.said(facts(), facts({ ours: [['tam', 16, []], ['wenna', 13, []], ['laucian', 12, []]] }),
      names)).toBe('Laucian is beside you');
    expect(ForecastCause.said(facts(), facts({ foes: [['g1', 7]] }), names)).toBe('fewer of them stand');
    expect(ForecastCause.said(facts(), facts(), names)).toBeUndefined();
  });
  it('says who is under a spell by the spell\'s name, and who is in a state by the state\'s', () => {
    const under = (id: string) => ForecastCause.said(facts(), facts({ ours: [['tam', 16, []], ['wenna', 13, [id]]] }), names);
    expect(['Owl\'s Wisdom', 'shield_of_faith', 'poisoned'].map(under)).toEqual(['Wenna Hale is under Owl\'s Wisdom',
      'Wenna Hale is under Shield of Faith', 'Wenna Hale is poisoned']);
  });
  it('tells it only where the danger changed, again while what changed it stands, and none at the first reckoning', () => {
    const game = new Map<string, Memo>();
    expect(ForecastCause.of(game, 'g', { danger: 'hard', facts: facts() }, names)).toBeUndefined();
    const hurt = facts({ ours: [['tam', 4, []]], down: ['wenna'] });
    expect(ForecastCause.of(game, 'g', { danger: 'deadly', facts: hurt }, names)).toBe('Wenna Hale is down and you are hurt');
    expect(ForecastCause.of(game, 'g', { danger: 'deadly', facts: hurt }, names)).toBe('Wenna Hale is down and you are hurt');
    // Read again, a little more hurt, by the page after a look ahead: still said, for no page may have shown it yet.
    expect(ForecastCause.of(game, 'g', { danger: 'deadly', facts: facts({ ours: [['tam', 3, []]], down: ['wenna'] }) },
      names)).toBe('Wenna Hale is down and you are hurt');
    expect(ForecastCause.of(game, 'g', { danger: 'hard', facts: facts({ kit: '["x"]' }) }, names)).toBe('Wenna Hale is up again and you are mended');
    // As it was before the change, though no better: nothing that changed it stands, and nothing is said.
    expect(ForecastCause.of(game, 'g', { danger: 'hard', facts: facts({ ours: [['tam', 3, []]], down: ['wenna'] }) },
      names)).toBeUndefined();
  });
  it('never gives for a fight that looks better what would have made it look worse', () => {
    const game = new Map<string, Memo>(), at = (over: Partial<ForecastFacts>, danger: string) =>
      ForecastCause.of(game, 'g', { danger, facts: facts(over) }, names);
    at({}, 'hard');
    expect(at({ ours: [['tam', 16, []], ['wenna', 4, []], ['laucian', 12, []]] }, 'slight')).toBe('Laucian is beside you');
    expect(at({ ours: [['tam', 16, []], ['wenna', 2, []], ['laucian', 12, []]] }, 'fair')).toBe('Wenna Hale is hurt');
    expect(at({ ours: [['tam', 16, []], ['wenna', 1, []], ['laucian', 12, []]] }, 'slight')).toBe(ForecastCause.otherwise);
  });
  // "Now that region__s1_ud_waiting_person is gone …", the page had said to s4's thief of Carric, who had left her.
  it('names one who has left the company since', () => {
    const one = (id: string, name: string) => ({ id, name, base: { level: 1 },
      state: { hp: 8, conditions: [], inventory: [] } }) as unknown as Creature;
    const game = new Map<string, Memo>(), ulf = one('ulf', 'Ulf Hale'), carric = one('waiting_person', 'Carric Amakiir');
    const told = (party: Creature[], danger: string) => ForecastCause.on(game, 'g', { ours: party, foes: [], place: {} },
      { reckoning: { danger, text: 'They are more than you can take.' }, party }).text;
    told([ulf, carric], 'hard');
    expect(told([ulf], 'deadly')).toBe('Now that Carric Amakiir is gone, they are more than you can take.');
  });
  it('says it before what the reckoning says', () => {
    expect(ForecastCause.told('They are more than you can take.', 'you are hurt'))
      .toBe('Now that you are hurt, they are more than you can take.');
    expect(ForecastCause.told('Tam reckons you should beat them.', 'you have a light'))
      .toBe('Now that you have a light, Tam reckons you should beat them.');
    expect(ForecastCause.told('A fight you should win.', 'you are mended'))
      .toBe('Now that you are mended, a fight you should win.');
  });
});
describe('what a fight cost', () => {
  it('adds up where one felled came round', () => {
    const changed = FightChange.of([
      { type: 'damage', target: 'sibyl', amount: 5, hp: 7 }, { type: 'damage', target: 'sibyl', amount: 7, hp: 0 },
    ] as never, [{ id: 'sibyl', hp: 1 }]);
    expect(Hurt.cost(changed.get('sibyl')!, { name: 'Sibyl', hp: 1, maxHp: 12 }))
      .toBe('Sibyl near death, 12 taken, felled, and came round');
  });
});
