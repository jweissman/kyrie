import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/battle';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Unusable } from '../../src/ui/unusable';
import type { CombatEvent } from '../../src/model';

// The SRD's sneak attack lands on whoever is denied their Dexterity: a thief's Backstab had asked only that the thief
// be hidden, so that blinding a foe (Dirty Trick) opened nothing, and a thief alone won one duel in six (OR-10606).
const duel = (seed: string) => {
  const content = new Content(seed);
  const [thief, foe] = [content.createCreature(ItemCatalog.canon, 'thief', { raceId: 'human', classId: 'thief', level: 3 }),
    content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'human', classId: 'warrior', level: 3, dexterity: 18 })];
  // Without First blood, whose hiding as a fight begins is an opening of its own.
  thief.traits = (thief.traits ?? []).filter(t => t !== 'first_blood');
  foe.base.maxHp = foe.state.hp = 200; thief.base.maxHp = thief.state.hp = 200;
  const battle = Battle.encounter(new CreatureStore(ItemCatalog.canon, [thief, foe]),
    [{ creatureId: 'thief', team: 'fighters' }, { creatureId: 'foe', team: 'goblins' }], { seed });
  const turn = () => { while (!battle.state.outcome && battle.state.actor !== 'thief') { battle.step(battle.chosen()); } };
  turn();
  return { battle, turn, could: () => battle.legalCommands().some(c => c.ability === 'backstab'),
    use: (ability: string) => {
      const events = battle.step(battle.legalCommands().find(c => c.ability === ability)!);
      turn();
      return events;
    } };
};
const blinded = (b: Battle) => b.state.combatants.find(f => f.id === 'foe')!.statuses.some(s => s.id === 'blinded');
const armour = (events: CombatEvent[]) => events.flatMap(e => e.type === 'attack' ? [e.armorClass] : [])[0]!;

describe('a thief\'s Backstab', () => {
  it('is had at a foe the thief has blinded, turn after turn while it lasts, and not at one who sees it coming', () => {
    let opened = 0;
    for (let i = 0; i < 8; i++) {
      const d = duel(`open${i}`);
      expect(d.could()).toBe(false);
      expect(Unusable.of(d.battle, d.battle.state.combatants.find(f => f.id === 'thief')!)
        .find(u => u.id === 'backstab')?.why).toBe('only while Hidden, or at an enemy who is blind or helpless');
      d.use('dirty_trick');
      expect(d.could()).toBe(blinded(d.battle));
      if (!d.could()) { continue; }
      opened++;
      d.use('backstab');
      // Nothing rests: it is had again for as long as the foe is blind.
      expect(d.could()).toBe(blinded(d.battle));
    }
    expect(opened).toBeGreaterThan(1);
  });
  it('meets no Dexterity in the one it is struck at, where a plain blow does', () => {
    const d = duel('open-armour'), plain = armour(d.use('melee'));
    d.use('hide');
    // Westernesse's armour class falls as it betters: a Dexterity of 18 is worth four of it.
    expect(armour(d.use('backstab')) - plain).toBe(4);
  });
  it('is set up by the game\'s own tactics, and struck', () => {
    const d = duel('open-tactics'), used: string[] = [];
    for (let i = 0; i < 12 && !d.battle.state.outcome; i++) {
      const chosen = d.battle.chosen();
      used.push(chosen.ability);
      d.battle.step(chosen); d.turn();
    }
    expect(used).toContain('dirty_trick');
    expect(used.filter(a => a === 'backstab').length).toBeGreaterThan(2);
  });
});
