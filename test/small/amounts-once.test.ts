import { describe, expect, it, spyOn } from 'bun:test';
import type { ArenaAbility } from 'kyr-lang';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { AbilityIndex } from '../../src/rules/ability-index';
import { Expressions } from '../../src/rules/expressions';
import { Tactics } from '../../src/tactics';

// What a fight reckons it reckons once, counted and not timed (OR-10492: a rehearsed fight had grown half as dear
// again with the SRD's spells, some of it by asking the same thing of every command weighed and walking the whole
// catalog for one spell).
const content = new Content('amounts-once');
const mage = content.createCreature(ItemCatalog.canon, 'mage', { raceId: 'elf', classId: 'mage', level: 3 });
const foes = (n: number) => Array.from({ length: n }, (_, i) =>
  content.createCreature(ItemCatalog.canon, `g${i}`, { raceId: 'gnoll', level: 2 }));
// How many amounts one choice of the mage's throws, before so many gnolls.
const thrown = (n: number): number => {
  const band = foes(n), battle = Battle.encounter(new CreatureStore(ItemCatalog.canon, [mage, ...band]),
    [{ creatureId: 'mage', team: 'fighters' }, ...band.map(c => ({ creatureId: c.id, team: 'goblins' as const }))],
    { seed: 'amounts-once', maxTurns: 50, rehearsed: true, moment: 'seen' });
  const legal = battle.legalCommands();
  expect(battle.view.actor).toBe('mage');
  const asked = spyOn(Expressions.prototype, 'integer');
  try { Tactics.choose(battle.view, legal); return asked.mock.calls.length; } finally { asked.mockRestore(); }
};
describe('what a fight reckons', () => {
  it('works out an amount once a choice, however many it is weighed against', () => {
    const one = thrown(1);
    expect(one).toBeGreaterThan(0);
    expect(thrown(4)).toBe(one);
  });
  it('walks the abilities once, for as many as are asked of them', () => {
    let read = 0;
    const list = Array.from({ length: 50 }, (_, i) => ({ get id() { read++; return `a${i}`; } }) as ArenaAbility);
    expect(AbilityIndex.find(list, 'a49')).toBe(list[49]!);
    const once = read;
    for (let i = 0; i < 50; i++) { expect(AbilityIndex.find(list, `a${i}`)).toBe(list[i]!); }
    expect(read).toBe(once);
    expect(AbilityIndex.find(list, 'none')).toBeUndefined();
  });
});
