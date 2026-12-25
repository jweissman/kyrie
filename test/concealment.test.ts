import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { Effects } from '../src/effects';
import { Fighting } from '../src/rules/fighting';
import { ModifierSet } from '../src/rules/modifiers';
import { CombatTelling } from '../src/ui/combat-telling';
import { Creation } from '../src/rules/creation';
import { ItemCatalog } from '../src/item-catalog';
import { Conditions } from '../src/ports/conditions';
import type { CombatEvent, Fighter } from '../src/model';

// Concealment as a fight rule (doc/architecture/mission-22/srd-proving-cases.md (archived: docs-prune-2026-12-28), case
// 57): a blow that lands at one
// concealed is thrown for again on d100, and misses at or under the concealment's chance (Blur's 20); the forecast
// says as much; of two sources the better holds, never summed; and the page tells the miss as the blur's.
const c = new Content('concealment');
const warrior = Effects.combatant(c.character('warrior', 'w', 'fighters'));
const wolf = (concealment?: number) => {
  const f = Effects.combatant(c.creature('wolf', 'g', 'goblins', 1));
  return { ...f, modifiers: { ...f.modifiers, ...concealment ? { concealment } : {} } };
};
describe('concealment', () => {
  it('Entropic Shield protects against ranged attacks and ranged touches, not melee', () => {
    expect(Creation.spellbook('divine', 1)).toContain('entropic_shield');
    const ranged = { ...warrior, weapon: { ...warrior.weapon, missile: true } };
    const target = { ...wolf(), modifiers: { ...wolf().modifiers, rangedConcealment: 20 } };
    expect(Fighting.attack(ranged, target, () => 19, () => 20)).toMatchObject({ success: false,
      concealment: { chance: 20, missed: true } });
    expect(Fighting.attack(ranged, target, () => 19, () => 21).success).toBe(true);
    expect(Fighting.attack(warrior, target, () => 19, () => 1).success).toBe(true);
    expect(Fighting.chance(ranged, target)).toBeCloseTo(Fighting.chance(ranged, wolf()) * 0.8, 5);
    expect(Fighting.chance(warrior, target)).toBeCloseTo(Fighting.chance(warrior, wolf()), 5);
    const roll = (sides: number) => sides === 20 ? 19 : 20;
    expect(Fighting.touch(warrior, target, roll, true).concealment?.missed).toBe(true);
    expect(Fighting.touch(warrior, target, roll, true).concealment?.rangedWard).toBe(true);
    expect(Fighting.touch(warrior, target, roll, false).concealment).toBeUndefined();
    expect(ModifierSet.sum([{ rangedConcealment: 20 }, { rangedConcealment: 40 }]).rangedConcealment).toBe(40);
    expect(Fighting.concealment(ranged, { ...target, modifiers: { ...target.modifiers, concealment: 50 } })).toBe(50);
    const caster = { ...c.character('cleric', 'caster', 'fighters'), level: 3, hp: 300, maxHp: 300,
      abilities: ['entropic_shield'], maxSlots: [1], slots: [1], prepared: [['entropic_shield']], ready: [['entropic_shield']] };
    // A boar gathers no blow (a wolf does, so that it acts first, and the ward had a turn gone as it was read).
    const enemy = { ...c.creature('boar', 'enemy', 'goblins'), hp: 300, maxHp: 300 };
    const battle = new Battle({ id: 'entropic-shield', combatants: [caster, enemy], abilities: Content.abilities },
      'entropic-shield', 100);
    for (let turn = 0; turn < 30 && battle.state.actor !== 'caster'; turn++) {
      battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
    }
    expect(battle.legalCommands().filter(command => command.ability === 'entropic_shield').map(command => command.target))
      .toEqual(['caster']);
    battle.step({ actor: 'caster', ability: 'entropic_shield', target: 'caster' });
    const warded = battle.state.combatants.find(fighter => fighter.id === 'caster')!;
    expect(warded.statuses.find(status => status.id === 'entropic_ward')?.remaining).toBe(30);
    expect(Effects.modifiers(warded).rangedConcealment).toBe(20);
    expect(Conditions.tone('entropic_ward')).toBe('help');
    expect(warded.slots).toEqual([0]);
  });
  it('tells a ranged attack turned by the ward without calling its target hard to see', () => {
    const attacker = c.character('warrior', 'w', 'fighters');
    attacker.equipment = { ...attacker.equipment, weapon: ItemCatalog.canon.weapon('shortbow') };
    let told = '';
    for (const seed of 'abcdefghijklmnop'.split('')) {
      const defender = { ...c.creature('wolf', 'g', 'goblins'), hp: 300, maxHp: 300,
        statuses: [{ id: 'entropic_ward', remaining: 30 }] };
      const b = new Battle({ id: 'entropic-telling', combatants: [attacker, defender], abilities: Content.abilities }, seed, 200);
      for (let turn = 0; turn < 30 && !b.state.outcome && !told; turn++) {
        const events = b.step(b.state.actor === 'w' ? { actor: 'w', ability: 'ranged', target: 'g' }
          : b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
        if (events.some(event => event.type === 'attack' && event.deflected)) {
          told = CombatTelling.exchanges(events, b.state).map(line => line.text).join(' ');
        }
      }
    }
    expect(told).toContain('turned aside');
    expect(told).not.toContain('hard to make out');
  });
  it('turns a landed blow at or under its chance on d100, and none above it, and none of a miss', () => {
    const hit = () => 19;
    expect(Fighting.attack(warrior, wolf(20), hit, () => 20)).toMatchObject({ success: false,
      concealment: { die: 20, chance: 20, missed: true } });
    expect(Fighting.attack(warrior, wolf(20), hit, () => 21)).toMatchObject({ success: true,
      concealment: { missed: false } });
    expect(Fighting.attack(warrior, wolf(20), () => 1, () => 1).concealment).toBeUndefined();
    expect(Fighting.attack(warrior, wolf(), hit, () => 1).success).toBe(true);
  });
  it('is shown in the odds, and of two the better holds', () => {
    expect(Fighting.chance(warrior, wolf(20))).toBeCloseTo(Fighting.chance(warrior, wolf()) * 0.8, 5);
    expect(ModifierSet.sum([{ concealment: 20 }, { concealment: 50 }, { concealment: 20 }]).concealment).toBe(50);
  });
  it('is thrown in a fight at one Blur lies on, and told as a blow gone wide', () => {
    const blurred = (f: Fighter): Fighter => ({ ...f, hp: 300, maxHp: 300,
      statuses: [{ id: 'concealed', remaining: 30, source: 'blur' } as Fighter['statuses'][number]] });
    let told = '';
    for (const seed of 'abcdefghijklmnop'.split('')) {
      const b = new Battle({ id: 'c', combatants: [c.character('warrior', 'w', 'fighters'),
        blurred(c.creature('wolf', 'g', 'goblins', 1))], abilities: Content.abilities }, seed, 200);
      for (let i = 0; i < 30 && !b.state.outcome && !told; i++) {
        const events: CombatEvent[] = b.step(b.state.actor === 'w' ? { actor: 'w', ability: 'melee', target: 'g' }
          : b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
        if (events.some(e => e.type === 'attack' && e.concealed)) {
          told = CombatTelling.exchanges(events, b.state).map(t => t.text).join(' ');
        }
      }
    }
    expect(told).toMatch(/goes wide of .*hard to make out/);
  });
});
