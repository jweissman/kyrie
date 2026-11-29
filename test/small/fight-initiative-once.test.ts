import { describe, expect, it } from 'bun:test';
import { ItemCatalog } from '../../src/item-catalog';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { Battle } from '../../src/battle';

// Initiative is rolled once a fight (SRD 5.1 and 3.5; the combat study of 29 November,
// doc/design/direction-2026-11-29-combat.md). Rolled again every round, the order had changed under the player, and a
// foe last in one round and first in the next struck twice before they could answer (a fifth of the company's turns
// in the reference dungeon). Setting-independent: one warrior against three wolves, no world.
describe('a fight\'s initiative', () => {
  const fight = () => {
    const content = new Content('rounds-told');
    const store = new CreatureStore(ItemCatalog.canon, [
      content.createCreature(ItemCatalog.canon, 'ama', { raceId: 'human', classId: 'warrior', level: 3 }),
      ...['w1', 'w2', 'w3'].map(id => content.createCreature(ItemCatalog.canon, id, { raceId: 'wolf' }))]);
    return Battle.encounter(store, [{ creatureId: 'ama', team: 'fighters' as const },
      ...['w1', 'w2', 'w3'].map(id => ({ creatureId: id, team: 'goblins' as const }))], { seed: 'rounds-told' });
  };
  it('keeps one order of initiative from round to round, and no foe acts twice between the company\'s turns', () => {
    const battle = fight(), acted: string[][] = [[]];
    for (let n = 0; n < 60 && !battle.state.outcome; n++) {
      const actor = battle.state.actor;
      if (actor === 'ama') { acted.push([]); } else { acted.at(-1)!.push(actor); }
      battle.step(battle.chosen());
    }
    const orders = battle.events.flatMap(e => e.type === 'initiative' ? [e.order.map(o => o.id)] : []);
    expect(orders.length).toBeGreaterThan(2);
    // Each round's order is the first's, less whoever has fallen.
    for (const order of orders) { expect(order).toEqual(orders[0]!.filter(id => order.includes(id))); }
    for (const between of acted) { expect(new Set(between).size).toBe(between.length); }
  });
});
