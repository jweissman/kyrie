import { describe, expect, it } from 'bun:test';
import { Laboratory } from '../../scripts/balance/laboratory';
import { AbilityUse } from '../../src/ability-use';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import type { Command, Fighter } from '../../src/model';
import { Installed } from '../../src/ports/installed';
import type { Condition, Leaning } from '../../src/rules/catalog-schema';

// What a condition inclines its holder to (Condition.leans, Leanings): the tactics' own choice, moved by an authored
// weight on a kind of act, by whom it is aimed at and how the two of them stand. The conditions here are the spec's
// own (Laboratory); no content of the game leans anyone.
const held = (id: string, more: Partial<Condition>): Record<string, Condition> => ({ [id]: { name: id, description: id,
  lifetime: 'encounter', modifiers: {}, source: { kyr: true }, ...more } });
const within = <T>(leans: Leaning[], run: () => T, more: Partial<Condition> = {}): T => Installed.within(
  Laboratory.with('leanings', { ...held('spec_leaning', { leans, ...more }), ...held('spec_marked', {}) }), run);
// A warrior to act, a mage beside him, and two raiders, the second of them the nearer falling.
type Change = (f: Record<'who' | 'mage' | 'far' | 'near', Fighter>) => void;
const field = (change: Change = () => undefined): Battle => {
  const c = new Content('leanings'), who = c.character('warrior', 'who', 'fighters');
  const mage = c.character('mage', 'mage', 'fighters'), far = c.character('warrior', 'far', 'goblins');
  const near = c.character('warrior', 'near', 'goblins');
  Object.assign(who.equipment.modifiers, { initiative: 100 });
  who.abilities = ['guard', 'defend', 'second_wind'];
  near.hp = 3;
  change({ who, mage, far, near });
  return new Battle({ id: 'field', combatants: [who, mage, far, near], abilities: Content.abilities, rehearsed: true },
    'leanings');
};
const lean = { id: 'spec_leaning', remaining: 99 };
const told = (b: Battle): string => { const { ability, target } = b.chosen(); return `${ability} ${target}`; };
const leaning = (leans: Leaning[], change: Change = () => undefined) =>
  within(leans, () => told(field(f => { f.who.statuses.push({ ...lean }); change(f); })));

describe('what a condition inclines its holder to', () => {
  it('is nothing where it says nothing: the choice is the tactics\' own', () => {
    expect(told(field())).toBe('melee near');
    expect(leaning([])).toBe('melee near');
  });
  it('moves an act of its kind, whichever act that is: a guard, a brace, a mending', () => {
    expect(leaning([{ to: 'shield', by: 100 }])).toBe('guard mage');
    expect(leaning([{ to: 'brace', by: 100 }])).toBe('defend who');
    expect(leaning([{ to: 'mend', by: 100 }])).toBe('second_wind who');
  });
  it('is weighed by the one an act is aimed at: its life, its trade, and what it is under', () => {
    expect(leaning([{ to: 'harm', by: 100, when: '#theirLife == 100' }])).toBe('melee far');
    expect(leaning([{ to: 'harm', by: 100, when: '#theyMend > 0' }], ({ far }) => { far.abilities.push('cure'); }))
      .toBe('melee far');
    expect(leaning([{ to: 'harm', by: 100, under: 'spec_marked' }], ({ far }) => {
      far.statuses.push({ id: 'spec_marked', remaining: 9 });
    })).toBe('melee far');
    expect(leaning([{ to: 'shield', by: 100, when: '#theyArePressed > 0 && #theirLife < #life' }], ({ mage }) => {
      mage.struck = 'far'; mage.hp--;
    })).toBe('guard mage');
  });
  it('may be against an act as well as for it', () => {
    expect(leaning([{ to: 'harm', by: -100 }])).not.toMatch(/^melee/);
  });
  it('is said by no content of the game', () => {
    expect(Object.entries(Content.statuses).filter(([, s]) => s.leans).map(([id]) => id)).toEqual([]);
  });
});
describe('harm done with no blow', () => {
  it('has its moment, as a blow that lands has (Hooks.onHarm)', () => {
    const marks: Partial<Condition> = { hooks: { onHarm: [
      { kind: 'apply', status: 'spec_marked', duration: 3, target: 'enemy' }] } };
    within([], () => {
      const b = field(({ who, far }) => {
        who.statuses.push({ ...lean });
        who.abilities.push('scald');
        far.hp = far.maxHp = 90;
        who.slots = who.maxSlots = [9, 9];
      });
      const act = b.legalCommands().find(c => c.ability === 'scald' && c.target === 'far');
      expect(act).toBeDefined();
      b.step(act!);
      expect(b.record.some(e => e.type === 'damage' && e.target === 'far' && e.actor === 'who')).toBe(true);
      expect(b.record.some(e => e.type === 'status' && e.detail === 'spec_marked' && e.target === 'far')).toBe(true);
    }, marks);
  });
});
describe('a guard who cannot be seen', () => {
  it('stands in no blow\'s way: it goes on to the one it is aimed at, and is not refused', () => {
    const b = field(({ who, mage }) => {
      who.statuses.push({ id: 'invisible', remaining: 9 });
      mage.statuses.push({ id: 'guarded', remaining: 9, by: 'who' });
      Object.assign(mage.equipment.modifiers, { initiative: 200 });
    });
    const { combatants } = b.view, far = combatants.find(f => f.id === 'far')!;
    expect(AbilityUse.guard(Content.ability('melee')!, far, 'mage', combatants)).toBeUndefined();
    b.step({ actor: 'mage', ability: 'wait', target: 'mage' });
    b.step({ actor: 'who', ability: 'wait', target: 'who' });
    const blow: Command = { actor: b.acting, ability: 'melee', target: 'mage' };
    expect(() => { b.step(blow); }).not.toThrow();
    expect(b.record.some(e => e.type === 'attack' && e.target === 'mage')).toBe(true);
  });
});
