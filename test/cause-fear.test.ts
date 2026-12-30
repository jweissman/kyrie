import { describe, expect, it } from 'bun:test';
import { adept, foe, trial } from './support/spell-trial';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { Effects } from '../src/effects';
import { Creation } from '../src/rules/creation';
import type { CombatEvent, Fighter } from '../src/model';

// Cause Fear, the SRD's (doc/architecture/mission-22/srd-proving-cases.md (archived: docs-prune-2026-12-28), case 20),
// and the partial save it runs by
// (a save's lesser hold): one foe of five Hit Dice or fewer afraid 1d4 rounds, or shaken one round if it saves.
const c = new Content('dread');
const fear = Content.abilities.find(a => a.id === 'terror')!;
const at = (f: Fighter, level: number): Fighter => ({ ...f, level, hp: 400, maxHp: 400 });
const cleric = (): Fighter => ({ ...at(c.character('cleric', 'cleric', 'fighters'), 1), wisdom: 16,
  abilities: ['terror'], maxSlots: [1], slots: [1], prepared: [['terror']], ready: [['terror']] });
const battle = (seed: string) => {
  const b = new Battle({ id: 'dread', combatants: [cleric(), at(c.character('warrior', 'g5', 'goblins'), 5),
    at(c.character('warrior', 'g6', 'goblins'), 6)], abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 20 && b.state.actor !== 'cleric'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  return b;
};
const save = (events: CombatEvent[]) => events.find(e => e.type === 'save' && e.target === 'g5');
const afraid = (b: Battle) => b.state.combatants.find(f => f.id === 'g5')!.statuses.find(s => s.id === 'fear')?.remaining;
describe('Cause Fear, by the SRD\'s numbers', () => {
  it('keeps Will saves against fear spells independent and honours immunity', () => {
    for (const id of ['cause_fear_arcane', 'fear_cone']) {
      const brave = { ...foe('brave', 90), saved: { fear: 3 } }, immune = foe('immune');
      immune.equipment = { ...immune.equipment, modifiers: { immune: ['fear'] } };
      const { cast, context } = trial(adept([id]), [brave, immune]);
      cast(id, brave.id);
      if (id === 'cause_fear_arcane') { cast(id, immune.id); }
      expect(brave.statuses, id).toMatchObject([{ id: 'srd_shaken', remaining: 1 }]);
      expect(brave.saved.fear).toBe(3);
      expect(immune.statuses).toHaveLength(0);
      expect(context.events.filter(e => e.type === 'save')).toMatchObject([
        { target: 'brave', success: true, difficulty: id === 'fear_cone' ? 20 : 17 }]);
      expect(context.events.filter(e => e.type === 'intercept')).toMatchObject([
        { actor: 'immune', ward: 'Fear immunity' }]);
    }
  });
  it('Doom affects living foes of any Hit Dice only when they fail their fear save', () => {
    expect(Creation.spellbook('divine', 1)).toContain('doom');
    const removal = Content.abilities.find(ability => ability.id === 'remove_fear')!.effects
      .find(effect => effect.kind === 'remove');
    if (!removal || removal.kind !== 'remove') { throw new Error('Remove Fear must remove fear'); }
    expect(Effects.removes(removal, 'srd_shaken')).toBe(true);
    const seen = new Set<boolean>();
    for (const seed of ['doom-a', 'doom-b', 'doom-c', 'doom-d', 'doom-e', 'doom-f', 'doom-g', 'doom-h', 'doom-i', 'doom-j']) {
      const caster = { ...cleric(), level: 5, wisdom: 22, abilities: ['doom'], prepared: [['doom']], ready: [['doom']] };
      const human = at(c.character('warrior', 'living', 'goblins'), 8);
      human.wisdom = 1;
      const wolf = at(c.creature('wolf', 'wolf', 'goblins'), 1);
      const undead = at(c.creature('zombie', 'undead', 'goblins'), 1);
      const construct = at(c.creature('iron_golem', 'construct', 'goblins'), 1);
      const b = new Battle({ id: 'doom', combatants: [caster, human, wolf, undead, construct],
        abilities: Content.abilities }, seed, 200);
      for (let turn = 0; turn < 30 && b.state.actor !== 'cleric'; turn++) {
        b.step(b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
      }
      expect(b.legalCommands().filter(command => command.ability === 'doom').map(command => command.target).sort())
        .toEqual(['living', 'wolf']);
      const before = b.state.combatants.find(fighter => fighter.id === 'living')!;
      const hit = Effects.modifiers(before).toHit ?? 0, saveBefore = Effects.saveModifier(before, 'will');
      const events = b.step({ actor: 'cleric', ability: 'doom', target: 'living' });
      const saved = events.find(event => event.type === 'save' && event.target === 'living');
      expect(saved?.type).toBe('save');
      if (saved?.type !== 'save') { throw new Error('Doom must allow a save'); }
      expect(saved.difficulty).toBe(17);
      seen.add(saved.success);
      const after = b.state.combatants.find(fighter => fighter.id === 'living')!;
      expect(after.statuses.some(status => status.id === 'srd_shaken')).toBe(!saved.success);
      expect(Effects.modifiers(after).toHit ?? 0).toBe(hit - (saved.success ? 0 : 2));
      expect(Effects.saveModifier(after, 'will')).toBe(saveBefore - (saved.success ? 0 : 2));
    }
    expect(seen).toEqual(new Set([false, true]));
  });
  it('is a first-level necromancy of Death, aimed only at a foe of five Hit Dice or fewer', () => {
    const e = fear.effects[0]!;
    expect([fear.spell!.level, fear.spell!.school, fear.spell!.domain, e.target, e.hitDice, e.save?.kind,
      e.save?.lesser]).toEqual([1, 'necromancy', 'death', 'enemy', 5, 'fear', 1]);
    expect(battle('a').legalCommands().filter(x => x.ability === 'terror').map(x => x.target)).toEqual(['g5']);
  });
  it('frightens on failure and shakes for one round on a save, at the SRD\'s difficulty', () => {
    const seen = { failed: 0, saved: 0 };
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']) {
      const b = battle(seed), roll = save(b.step({ actor: 'cleric', ability: 'terror', target: 'g5' }));
      expect(roll?.type === 'save' && [roll.kind, roll.difficulty]).toEqual(['fear', 14]);
      const saved = roll?.type === 'save' && roll.success;
      const shaken = b.state.combatants.find(f => f.id === 'g5')!.statuses.find(s => s.id === 'srd_shaken');
      expect(shaken?.remaining).toBe(saved ? 1 : undefined);
      if (saved) { expect(afraid(b)).toBeUndefined(); }
      else {
        expect(afraid(b)).toBeGreaterThanOrEqual(1);
        expect(afraid(b)).toBeLessThanOrEqual(4);
      }
      seen[saved ? 'saved' : 'failed']++;
    }
    expect(seen.failed * seen.saved).toBeGreaterThan(0);
  });
});
