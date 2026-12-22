import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Canon } from '../src/canon/canon';
import { CombatProjection } from '../src/combat-projection';
import { Content } from '../src/content';
import { Effects, type EffectContext } from '../src/effects';
import { Targeting } from '../src/rules/targeting';
import { Advancement } from '../src/rules/advancement';
import { Battle } from '../src/arena';
import { Creation } from '../src/rules/creation';

// Orsino's reflect, executed (it had been only represented): a share of each blow its holder takes goes back on
// whoever dealt it, through that one's own defences, and the holder takes the rest; never true damage, nor a blow
// itself reflected. Its three strengths are Orsino's: a quarter, a half, three quarters.
describe('a reflection', () => {
  it('sends a share of each blow back on whoever dealt it, and the holder takes the rest', () => {
    expect(['minor_reflect', 'reflect', 'major_reflect'].map(id => Canon.conditions[id]!.modifiers.reflectDamagePercent))
      .toEqual([0.25, 0.5, 0.75]);
    expect(Canon.abilities.reflection!.unsupported).toBeUndefined();
    const content = new Content('mirror');
    const mage = CombatProjection.fighter(ItemCatalog.canon, content.createCreature(ItemCatalog.canon, 'mage', { raceId: 'human', classId: 'mage', level: 9 }),
      'fighters');
    const brute = CombatProjection.fighter(ItemCatalog.canon, content.createCreature(ItemCatalog.canon, 'brute', { raceId: 'human', classId: 'warrior', level: 9 }),
      'goblins');
    mage.statuses.push({ id: 'reflect', remaining: 3 });
    const context = (actor: typeof mage): EffectContext => ({ actor, fighters: [mage, brute], turn: 1, events: [],
      content, abilities: [], retreat: false, location: null });
    const [mageHp, bruteHp] = [mage.hp, brute.hp];
    Effects.damage(mage, { amount: 10, type: 'force' }, context(brute));
    // The mage takes half; half goes back on the brute, who takes it less what his own defences turn.
    const back = bruteHp - brute.hp;
    expect([mageHp - mage.hp, back > 0 && back <= 5]).toEqual([5, true]);
    // True damage is not reflected.
    Effects.damage(mage, { amount: 4, type: 'true' }, context(brute));
    expect([mageHp - mage.hp, bruteHp - brute.hp]).toEqual([9, back]);
  });
});

// Orsino's invisible, executed: no one picks an invisible creature out as the one foe they go for, unless they see
// the invisible (truesight); what falls on every foe falls on it too.
describe('the invisible', () => {
  it('lets an illusionist learn Greater Invisibility and remain unseen when attacking', () => {
    const content = new Content('greater-invisibility');
    const caster = content.createCreature(ItemCatalog.canon, 'mage', {
      raceId: 'human', classId: 'mage', traits: ['illusionist'], level: 5
    });
    caster.state.experience = Advancement.threshold(7);
    Advancement.train(caster, 'greater-invisibility');
    expect(Creation.spellbook('arcane', 4, 'illusion')).toContain('invisibility_greater');
    expect(Advancement.learnable(caster)).toContain('invisibility_greater');
    Advancement.learn(caster, 'invisibility_greater');
    const fighter = CombatProjection.fighter(ItemCatalog.canon, caster, 'fighters');
    fighter.hp = fighter.maxHp = 300;
    const ally = content.character('warrior', 'ally', 'fighters');
    ally.hp = ally.maxHp = 300;
    const enemy = content.character('warrior', 'enemy', 'goblins');
    enemy.hp = enemy.maxHp = 300;
    const battle = new Battle({ id: 'greater-invisibility', combatants: [fighter, ally, enemy],
      abilities: Content.abilities }, 'greater-invisibility', 100);
    for (let turn = 0; turn < 30 && battle.state.actor !== 'mage'; turn++) {
      battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
    }
    const before = [...battle.state.combatants.find(member => member.id === 'mage')!.slots!];
    battle.step({ actor: 'mage', ability: 'invisibility_greater', target: 'mage' });
    const mage = battle.state.combatants.find(member => member.id === 'mage')!;
    const foe = battle.state.combatants.find(member => member.id === 'enemy')!;
    expect(mage.statuses.find(status => status.id === 'greater_invisible')?.remaining).toBe(7);
    expect(mage.slots![3]).toBe(before[3]! - 1);
    expect(Targeting.candidates('enemy', foe, battle.state.combatants).map(target => target.id)).not.toContain('mage');
    for (let turn = 0; turn < 30 && battle.state.actor !== 'mage'; turn++) {
      battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
    }
    battle.step({ actor: 'mage', ability: 'melee', target: 'enemy' });
    expect(battle.state.combatants.find(member => member.id === 'mage')!.statuses
      .some(status => status.id === 'greater_invisible')).toBe(true);
  });
  it('are not gone for one by one, unless the invisible are seen', () => {
    const content = new Content('unseen');
    const thief = CombatProjection.fighter(ItemCatalog.canon, content.createCreature(ItemCatalog.canon, 'thief', { raceId: 'human', classId: 'thief', level: 3 }),
      'fighters');
    const guard = CombatProjection.fighter(ItemCatalog.canon, content.createCreature(ItemCatalog.canon, 'guard', { raceId: 'human', classId: 'warrior', level: 3 }),
      'goblins');
    thief.statuses.push({ id: 'invisible', remaining: 3 });
    const fighters = [thief, guard];
    expect(Targeting.candidates('enemy', guard, fighters).map(f => f.id)).toEqual([]);
    expect(Targeting.candidates('enemies', guard, fighters).map(f => f.id)).toEqual(['thief']);
    guard.statuses.push({ id: 'truesight', remaining: 3 });
    expect(Targeting.candidates('enemy', guard, fighters).map(f => f.id)).toEqual(['thief']);
  });
});
