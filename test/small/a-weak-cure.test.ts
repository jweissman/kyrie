import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';

const content = new Content('a-weak-cure');
const gnoll = content.createCreature(ItemCatalog.canon, 'gnoll', { raceId: 'gnoll', level: 2 });
describe('a cure by one of little Wisdom', () => {
  // A die of three and a modifier of -2 had come out below nothing, and thrown in the middle of the fight (OR-10530).
  it('mends a point at the least, and never stops the fight', () => {
    const healer = content.createCreature(ItemCatalog.canon, 'healer', { raceId: 'human', classId: 'cleric', level: 3 });
    healer.base.wisdom = 5;
    healer.base.abilities.push('kindle');
    healer.state.hp = 1;
    const cured = Array.from({ length: 24 }, (_, i) => {
      const battle = Battle.encounter(new CreatureStore(ItemCatalog.canon, [healer, gnoll]), [{ creatureId: 'healer',
        team: 'fighters' }, { creatureId: 'gnoll', team: 'goblins' }], { seed: `cure:${i}`, rehearsed: true, moment: 'seen' });
      return battle.step({ actor: 'healer', ability: 'kindle', target: 'healer' }).find(e => e.type === 'heal');
    });
    expect(cured.every(e => e?.type === 'heal' && e.amount >= 1)).toBe(true);
  });
});
