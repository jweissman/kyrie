import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { Checks } from '../../src/rules/checks';
import { Fighting } from '../../src/rules/fighting';
import { Effects } from '../../src/effects';
import { ItemCatalog } from '../../src/item-catalog';
import type { Fighter } from '../../src/model';

// A body's size as the rules read it (the SRD 3.5's, srd35-westernesse-v1; OR-2622): a Small people is harder to hit
// and surer of a blow, and the easier to miss in the dark; a Large one the other way, and its blow reaches over a
// side's front to its rear, the formation's own expression of reach; each fights with weapons of its own size. The
// lizardfolk are Medium, so size is proved on the goblin and the ogre.
const person = (id: string, ancestry: string, klass: string, team: 'fighters' | 'goblins') =>
  new Content(id).character(klass, id, team, ancestry);
const wielded = (f: Fighter): string => f.equipment.weapon.id;
const fighter = (battle: Battle, id: string): Fighter => battle.state.combatants.find(f => f.id === id) as Fighter;
// A fight's legal blows for one of its fighters, its turn come (the company waiting until it does).
const blows = (combatants: Fighter[], who: string): string[] => {
  const battle = new Battle({ id: 'sizes', combatants, abilities: Content.abilities }, 'sizes');
  for (let n = 0; battle.state.actor !== who && n < 20; n++) {
    const actor = battle.state.actor;
    battle.step(fighter(battle, actor).team === 'fighters' ? { actor, ability: 'wait', target: actor }
      : battle.legalCommands().find(c => c.ability === 'wait') ?? battle.legalCommands()[0]!);
  }
  return battle.legalCommands().filter(c => c.ability === 'melee').map(c => c.target).sort();
};

describe('size on the peoples', () => {
  it('makes a Small body harder to hit, surer of its blow, quieter, and armed with a small weapon', () => {
    const goblin = person('g', 'goblin', 'thief', 'goblins'), human = person('h', 'human', 'thief', 'goblins');
    expect(goblin.traits).toContain('small');
    expect(Checks.racial(goblin, 'stealth')).toBe(2);
    expect(Checks.racial(human, 'stealth')).toBe(0);
    expect(wielded(goblin)).toMatch(/\/small$/);
    expect(ItemCatalog.canon.get(wielded(goblin)).name).toMatch(/^small /);
    // Kyr's armour class descends: the goblin's is a point lower than the same body's would be, its blow a point surer.
    const g = Effects.combatant(goblin), h = Effects.combatant({ ...goblin, traits: human.traits ?? [] });
    expect(Fighting.armorClass(g)).toBe(Fighting.armorClass(h) - 1);
    expect(Fighting.toHit(g)).toBe(Fighting.toHit(h) + 1);
  });
  it('arms a Large body with a great weapon, a size up the table of damage', () => {
    const ogre = person('o', 'ogre', 'warrior', 'goblins');
    expect(ogre.traits).toContain('large');
    expect(wielded(ogre)).toMatch(/\/great$/);
    const base = ItemCatalog.canon.get(wielded(ogre).replace(/\/great$/, '')).weapon!.damage;
    expect(ItemCatalog.canon.get(wielded(ogre)).weapon!.damage).not.toBe(base);
  });
  it('keeps a foe behind its side\'s front out of a hand blow\'s reach, unless the striker is Large', () => {
    const company = () => [person('w', 'human', 'warrior', 'fighters'), person('m', 'human', 'mage', 'fighters')];
    // A human's blow reaches only the warrior in front; the mage stands behind.
    expect(blows([...company(), person('k', 'human', 'warrior', 'goblins')], 'k')).toEqual(['w']);
    // An ogre's reaches over the warrior to the mage.
    expect(blows([...company(), person('o', 'ogre', 'warrior', 'goblins')], 'o')).toEqual(['m', 'w']);
  });
  it('leaves the lizardfolk Medium: no size of their own, their weapons as they are', () => {
    const l = person('l', 'lizardfolk', 'warrior', 'fighters');
    expect(l.traits).not.toContain('small');
    expect(l.traits).not.toContain('large');
    expect(wielded(l)).not.toContain('/');
  });
});
