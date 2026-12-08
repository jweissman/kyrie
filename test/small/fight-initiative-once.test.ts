import { describe, expect, it } from 'bun:test';
import { ItemCatalog } from '../../src/item-catalog';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { CombatProjection } from '../../src/combat-projection';
import { Battle } from '../../src/battle';
import type { Fighter } from '../../src/model';

// Initiative rolled once a fight, as SRD 5.1 rolls it (the design of 8 December, its Decided §1,
// doc/design/proposal-2026-12-08-combat.md; src/battle.ts had rolled it again every round, so the order the page
// drew changed under the player, and a foe last in one round and first in the next struck twice before they could
// answer). Setting-independent: one warrior against three wolves, a mage who calls up vermin, no world.
const wolves = (seed: string) => {
  const content = new Content(seed);
  const store = new CreatureStore(ItemCatalog.canon, [
    content.createCreature(ItemCatalog.canon, 'ama', { raceId: 'human', classId: 'warrior', level: 3 }),
    ...['w1', 'w2', 'w3'].map(id => content.createCreature(ItemCatalog.canon, id, { raceId: 'wolf' }))]);
  return Battle.encounter(store, [{ creatureId: 'ama', team: 'fighters' as const },
    ...['w1', 'w2', 'w3'].map(id => ({ creatureId: id, team: 'goblins' as const }))], { seed });
};
const orders = (battle: Battle) => battle.events.flatMap(e => e.type === 'initiative' ? [e.order] : []);

describe('a fight\'s initiative, rolled once', () => {
  it('keeps one order every round, each roll the same, and no foe acts twice between the company\'s turns', () => {
    for (const seed of ['order-a', 'order-b', 'order-c']) {
      const battle = wolves(seed), acted: string[][] = [[]];
      for (let n = 0; n < 60 && !battle.state.outcome; n++) {
        const actor = battle.state.actor;
        if (actor === 'ama') { acted.push([]); } else { acted.at(-1)!.push(actor); }
        battle.step(battle.chosen());
      }
      const rounds = orders(battle), first = rounds[0]!;
      expect(rounds.length).toBeGreaterThan(2);
      // Each round's order is the first's, less whoever has fallen, each with the roll it first made.
      for (const order of rounds) {
        expect(order).toEqual(first.filter(r => order.some(o => o.id === r.id)));
      }
      // Highest first, as rolled.
      expect(first.map(r => r.roll)).toEqual([...first.map(r => r.roll)].sort((a, b) => b - a));
      for (const between of acted) { expect(new Set(between).size).toBe(between.length); }
    }
  });
  it('is drawn the same from the same seed, and from another seed may differ', () => {
    const a = orders(wolves('same')), b = orders(wolves('same'));
    expect(a[0]).toEqual(b[0]!);
    const many = new Set(['s1', 's2', 's3', 's4', 's5', 's6'].map(s => orders(wolves(s))[0]!.map(o => o.id).join()));
    expect(many.size).toBeGreaterThan(1);
  });
  it('says who acts next, each once, the one acting first, as the turns then come', () => {
    const battle = wolves('ribbon');
    for (let n = 0; n < 20 && !battle.state.outcome; n++) {
      const next = battle.sequence, standing = battle.state.combatants.filter(f => f.hp > 0).map(f => f.id);
      expect(next[0]).toBe(battle.state.actor);
      expect([...next].sort()).toEqual([...standing].sort());
      // The turns that follow, while no one falls, come in the order said.
      const seen: string[] = [];
      for (let k = 0; k < next.length && !battle.state.outcome; k++) {
        if (battle.state.combatants.some(f => f.hp <= 0)) { break; }
        seen.push(battle.state.actor); battle.step(battle.chosen());
      }
      if (battle.state.combatants.every(f => f.hp > 0)) { expect(seen).toEqual(next.slice(0, seen.length)); }
    }
  });
  it('places one that joins by its own roll, from the next round on, the others\' order unchanged', () => {
    const content = new Content('joins');
    const caster = CombatProjection.fighter(ItemCatalog.canon,
      content.createCreature(ItemCatalog.canon, 'caster', { raceId: 'human', classId: 'mage', level: 3 }), 'fighters');
    if (!caster.abilities.includes('summon_vermin')) { caster.abilities.push('summon_vermin'); }
    caster.prepared![0]![0] = 'summon_vermin'; caster.ready![0]![0] = 'summon_vermin';
    const foes: Fighter[] = [0, 1].map(i => ({ ...content.creature('wolf', `wolf-${i}`, 'goblins'), hp: 60, maxHp: 60 }));
    const battle = new Battle({ id: 'joins', combatants: [caster, ...foes], abilities: Content.abilities }, 'joins');
    for (let i = 0; i < 40 && battle.state.actor !== 'caster'; i++) { battle.step(battle.chosen()); }
    const before = orders(battle).at(-1)!.map(o => o.id);
    const cast = battle.legalCommands().find(c => c.ability === 'summon_vermin')!;
    const called = battle.step(cast).flatMap(e => e.type === 'summon' && 'target' in e ? [e.target as string] : []);
    expect(called.length).toBeGreaterThan(0);
    // Said at once, among those whose turns come next round, at its roll's place.
    expect(battle.sequence).toEqual(expect.arrayContaining(called));
    const rounds = orders(battle).length;
    for (let i = 0; i < 40 && orders(battle).length === rounds && !battle.state.outcome; i++) {
      battle.step(battle.chosen());
    }
    const next = orders(battle).at(-1)!;
    expect(next.map(o => o.id)).toEqual(expect.arrayContaining(called));
    expect(next.map(o => o.roll)).toEqual([...next.map(o => o.roll)].sort((a, b) => b - a));
    const kept = next.map(o => o.id).filter(id => before.includes(id));
    expect(kept).toEqual(before.filter(id => next.some(o => o.id === id)));
  });
});
