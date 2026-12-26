import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { Amounts } from '../src/rules/amounts';
import { Positions } from '../src/rules/positions';
import { Creation } from '../src/rules/creation';
import { ItemCatalog } from '../src/item-catalog';
import { CombatProjection } from '../src/combat-projection';
import { SpellLines } from '../src/presentation/spell-lines';
import { Effects } from '../src/effects';
import { Targeting } from '../src/rules/targeting';
import { HitDicePool } from '../src/rules/hit-dice-pool';
import { Lasting } from '../src/rules/lasting';
import type { CombatEvent, Fighter } from '../src/model';
import type { ArenaAbility } from 'kyr-lang';

// Sleep, the SRD's (doc/architecture/mission-22/srd-proving-cases.md (archived: docs-prune-2026-12-28), case 14): first
// level, a burst falling on friend
// and foe, four Hit Dice of them, fewest first, none of five or more (HitDicePool), a Will save to negate at the SRD's
// difficulty and half the casting level; the undead are proof against it and take nothing from the four; a blow that
// wounds a sleeper wakes them. This spec is its play-identity test.
const c = new Content('sleep');
const sleep = Content.abilities.find(a => a.id === 'sleep')!;
const effect = sleep.effects[0]!;
if (effect.kind !== 'apply') { throw new Error('Sleep must apply its asleep condition'); }
const hardy = (f: Fighter, level: number): Fighter => ({ ...f, level, hp: 500, maxHp: 500 });
const mage = (): Fighter => ({ ...hardy(c.character('mage', 'mage', 'fighters'), 5), intelligence: 16, abilities: ['sleep'],
  maxSlots: [1], slots: [1], prepared: [['sleep']], ready: [['sleep']] });
// The company's warrior and the mage; three foes in the press of the levels given (the third a zombie if asked).
const fight = (levels: { warrior: number; foes: number[]; zombie?: boolean }, seed = 'press') => {
  const foes = levels.foes.map((l, i) => hardy(levels.zombie && i === 1 ? c.creature('zombie', `g${i + 1}`, 'goblins')
    : c.character('warrior', `g${i + 1}`, 'goblins'), l));
  const b = new Battle({ id: 'sleep', combatants: [hardy(c.character('warrior', 'warrior', 'fighters'), levels.warrior),
    mage(), ...foes], abilities: Content.abilities }, seed, 200);
  for (let i = 0; i < 40 && b.state.actor !== 'mage'; i++) {
    b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
  }
  return b;
};
const cast = (b: Battle) => b.step(b.legalCommands().find(x => x.ability === 'sleep' && x.target === 'g1')!);
const saves = (events: CombatEvent[]) => events.flatMap(e => e.type === 'save' && !e.against ? [e] : []);
const asleep = (b: Battle) => b.state.combatants.filter(f => f.statuses.some(s => s.id === 'asleep')).map(f => f.id);
describe('Color Spray', () => {
  it('Color Spray gives each Hit Dice tier its staged effect after a single save', () => {
    expect(Creation.spellbook('arcane', 1, 'illusion')).toContain('color_spray');
    const spell = Content.abilities.find(ability => ability.id === 'color_spray')!;
    expect(SpellLines.of(spell)).toContain('at most 2 Hit Dice');
    expect(SpellLines.of(spell)).toContain('3 to 4 Hit Dice');
    expect(SpellLines.of(spell)).toContain('at least 5 Hit Dice');
    expect(SpellLines.of(spell)).toContain('unless blinded');
    expect(SpellLines.rules(spell).join(' ')).toContain('save');
    const caster = { ...mage(), intelligence: 30, abilities: ['color_spray'],
      prepared: [['color_spray']], ready: [['color_spray']] };
    const foes = [1, 3, 5].map((level, index) => {
      const fighter = hardy(c.character('warrior', `tier-${index}`, 'goblins'), level);
      fighter.wisdom = 1; fighter.traits = ['humanoid']; fighter.abilities = ['wait'];
      fighter.equipment = { ...fighter.equipment, modifiers: {} };
      return fighter;
    });
    const ally = hardy(c.character('warrior', 'ally', 'fighters'), 3);
    ally.wisdom = 1; ally.traits = ['humanoid']; ally.abilities = ['wait'];
    ally.equipment = { ...ally.equipment, modifiers: {} };
    const blinded = hardy(c.character('warrior', 'blinded', 'goblins'), 3);
    blinded.statuses = [{ id: 'blinded', remaining: 50 }]; blinded.abilities = ['wait'];
    const b = new Battle({ id: 'color-spray', combatants: [caster, ally, ...foes, blinded], abilities: Content.abilities },
      'color-spray', 200);
    for (let turn = 0; turn < 30 && b.state.actor !== 'mage'; turn++) {
      b.step(b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
    }
    const command = b.legalCommands().find(choice => choice.ability === 'color_spray')!;
    const events = b.step(command);
    expect(saves(events).filter(event => event.type === 'save' && !event.success).map(event => event.target).sort())
      .toEqual(['ally', 'tier-0', 'tier-1', 'tier-2']);
    const initial = events.flatMap(event => event.type === 'status' ? [[event.target, event.detail]] : []);
    expect(initial).toEqual(expect.arrayContaining([
      ['ally', 'color_blinded'], ['tier-0', 'color_unconscious'], ['tier-1', 'color_blinded'], ['tier-2', 'stun']
    ]));
    expect(saves(events).some(event => event.type === 'save' && event.target === 'blinded')).toBe(false);
    for (let turn = 0; turn < 100 && b.state.combatants.some(fighter => fighter.statuses.some(status =>
      ['color_unconscious', 'color_blinded', 'stun'].includes(status.id))); turn++) {
      b.step(b.legalCommands().find(choice => choice.ability === 'wait') ?? b.chosen());
    }
    const stages = (id: string) => b.record.flatMap(event => event.type === 'status' && event.target === id
      ? [event.detail] : []);
    expect(stages('tier-0')).toEqual(['color_unconscious', 'color_blinded', 'stun']);
    expect(stages('tier-1')).toEqual(['color_blinded', 'stun']);
    expect(stages('tier-2')).toEqual(['stun']);
  });
  it('Color Spray is negated by a successful save, and checks spell resistance first', () => {
    for (const resistant of [false, true]) {
      const caster = { ...mage(), level: 1, intelligence: 1, abilities: ['color_spray'],
        prepared: [['color_spray']], ready: [['color_spray']] };
      const target = resistant ? c.creature('balor', 'target', 'goblins')
        : hardy(c.character('warrior', 'target', 'goblins'), 3);
      target.hp = target.maxHp = 400; target.wisdom = 30; target.abilities = ['wait'];
      if (!resistant) { target.traits = ['humanoid']; target.equipment = { ...target.equipment, modifiers: {} }; }
      const b = new Battle({ id: 'color-resistance', combatants: [caster, target], abilities: Content.abilities },
        'color-resistance', 100);
      for (let turn = 0; turn < 30 && b.state.actor !== 'mage'; turn++) {
        b.step(b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
      }
      const events = b.step(b.legalCommands().find(command => command.ability === 'color_spray')!);
      const savesMade = events.filter(event => event.type === 'save' && event.target === 'target');
      if (resistant) {
        expect(events.some(event => event.type === 'resist' && event.target === 'target' && !event.success)).toBe(true);
        expect(savesMade).toEqual([]);
      } else {
        expect(savesMade).toHaveLength(1);
        expect(savesMade[0]).toMatchObject({ success: true });
      }
      expect(events.some(event => event.type === 'status' && event.target === 'target')).toBe(false);
    }
  });
  it('does not offer Color Spray when the cone has no living target', () => {
    const caster = { ...mage(), abilities: ['color_spray'], prepared: [['color_spray']], ready: [['color_spray']] };
    const undead = hardy(c.creature('zombie', 'undead', 'goblins'), 1);
    const construct = hardy(c.creature('iron_golem', 'construct', 'goblins'), 1);
    undead.abilities = ['wait']; construct.abilities = ['wait'];
    const b = new Battle({ id: 'color-no-living', combatants: [caster, undead, construct], abilities: Content.abilities },
      'color-no-living', 100);
    for (let turn = 0; turn < 30 && b.state.actor !== 'mage'; turn++) {
      b.step(b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
    }
    expect(b.legalCommands().some(command => command.ability === 'color_spray')).toBe(false);
  });
  it('does not offer Color Spray against an already blinded foe alone', () => {
    const caster = { ...mage(), abilities: ['color_spray'], prepared: [['color_spray']], ready: [['color_spray']] };
    const blinded = hardy(c.character('warrior', 'blinded', 'goblins'), 3);
    blinded.statuses = [{ id: 'blinded', remaining: 50 }]; blinded.abilities = ['wait'];
    const b = new Battle({ id: 'color-blinded', combatants: [caster, blinded], abilities: Content.abilities },
      'color-blinded', 100);
    for (let turn = 0; turn < 30 && b.state.actor !== 'mage'; turn++) {
      b.step(b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
    }
    expect(b.legalCommands().some(command => command.ability === 'color_spray')).toBe(false);
  });
  it('applies independent per-target Hit Dice tiers even when an earlier tier has no targets', () => {
    const tiered: ArenaAbility = { id: 'hit_dice_tiers', name: 'Hit Dice Tiers', area: 'cone', effects: [
      { kind: 'apply', status: 'dazed', duration: 1, target: 'all', targetHitDice: { max: 2 } },
      { kind: 'apply', status: 'dazed', duration: 1, target: 'all', targetHitDice: { min: 3, max: 4 } },
      { kind: 'apply', status: 'dazed', duration: 1, target: 'all', targetHitDice: { min: 5 } }
    ] };
    expect(() => Effects.validate({ ...tiered.effects[0]!, targetHitDice: { min: 5, max: 2 } }, []))
      .toThrow('Invalid target Hit Dice range');
    expect(() => Effects.validate({ ...tiered.effects[0]!, targetHitDice: {} }, []))
      .toThrow('Invalid target Hit Dice range');
    expect(Targeting.withinHitDice(tiered.effects[0]!, c.creature('dog/drove', 'dog', 'goblins', 7))).toBe(true);
    expect(Targeting.withinHitDice(tiered.effects[0]!, c.creature('owlbear/fell', 'owl', 'goblins', 1))).toBe(false);
    const caster = { ...mage(), abilities: ['hit_dice_tiers'] };
    const middle = hardy(c.character('warrior', 'middle', 'goblins'), 3);
    const high = hardy(c.character('warrior', 'high', 'goblins'), 5);
    const b = new Battle({ id: 'hit-dice-tiers', combatants: [caster, middle, high],
      abilities: [...Content.abilities, tiered] }, 'hit-dice-tiers', 100);
    for (let turn = 0; turn < 30 && b.state.actor !== 'mage'; turn++) {
      b.step(b.legalCommands().find(command => command.ability === 'wait') ?? b.chosen());
    }
    const command = b.legalCommands().find(choice => choice.ability === 'hit_dice_tiers')!;
    const events = b.step(command);
    expect(events.flatMap(event => event.type === 'status' && event.detail === 'dazed' ? [event.target] : []).sort())
      .toEqual(['high', 'middle']);
  });
});
describe('Sleep, by the SRD\'s numbers', () => {
  it('gives an enchanter Deep Slumber and casts its ten-Hit-Dice burst', () => {
    const spell = Content.abilities.find(ability => ability.id === 'deep_slumber')!;
    const deep = spell.effects[0]!;
    if (deep.kind !== 'apply') { throw new Error('Deep Slumber must apply sleep'); }
    expect([spell.spell?.level, Positions.area(spell), deep.hitDice]).toEqual([3, 'burst', 10]);
    expect(Creation.spellbook('arcane', 3, 'enchantment')).toContain('deep_slumber');
    const enchanter = c.createCreature(ItemCatalog.canon, 'apprentice', {
      raceId: 'human', classId: 'mage', traits: ['enchanter'], level: 5,
      spells: ['sleep', 'magic_missile', 'armor', 'psionic_blast', 'invisibility', 'deep_slumber']
    });
    expect(enchanter.base.abilities).toContain('deep_slumber');
    const caster = { ...CombatProjection.fighter(ItemCatalog.canon, enchanter, 'fighters'),
      intelligence: 20, hp: 500, maxHp: 500 };
    const foes = [3, 4, 4].map((level, index) => hardy(c.character('warrior', `g${index + 1}`, 'goblins'), level));
    const battle = new Battle({ id: 'deep-slumber', combatants: [caster, ...foes], abilities: Content.abilities },
      'deep-slumber', 200);
    for (let turn = 0; turn < 40 && battle.state.actor !== 'apprentice'; turn++) {
      battle.step(battle.legalCommands().find(command => command.ability === 'wait') ?? battle.chosen());
    }
    const command = battle.legalCommands().find(choice => choice.ability === 'deep_slumber')!;
    const slots = battle.state.combatants.find(fighter => fighter.id === 'apprentice')!.slots![2]!;
    const events = battle.step(command);
    expect(saves(events).map(event => event.type === 'save' && event.target)).toEqual(['g1', 'g2']);
    expect(battle.state.combatants.find(fighter => fighter.id === 'apprentice')!.slots![2]).toBe(slots - 1);
    expect(Lasting.at(deep.duration, 5)).toBe(50);
  });
  it('is a first-level burst, saved against at the SRD\'s difficulty and half the casting level', () => {
    expect([sleep.spell!.level, Positions.area(sleep), effect.hitDice]).toEqual([1, 'burst', 4]);
    expect(Creation.spellbook('arcane', 1, 'enchantment')).toContain('sleep');
    const dc = (castingLevel: number, castingScore: number) => Amounts.mean(effect.save!.difficulty.kind === 'deem'
      ? effect.save!.difficulty.expression : '', { castingLevel, castingScore, bonusSpellDC: 0 });
    expect([dc(1, 16), dc(5, 16), dc(10, 10)]).toEqual([14, 16, 16]);
    expect([1, 5, 10, 20].map(level => Lasting.at(effect.duration, level))).toEqual([10, 50, 100, 200]);
  });
  it('falls on four Hit Dice of those in the place, the fewest first, the company\'s own among them', () => {
    // The press: the warrior of the third level, foes of the first, first and second: the foes' four are held.
    const held = saves(cast(fight({ warrior: 3, foes: [1, 1, 2] }))).map(e => e.type === 'save' && [e.target, e.kind]);
    expect(held).toEqual([['g1', 'sleep'], ['g2', 'sleep'], ['g3', 'sleep']]);
    // A first-level warrior is held before the foe of the second, in the fight's order among equals.
    expect(saves(cast(fight({ warrior: 1, foes: [1, 1, 2] }))).map(e => e.type === 'save' && e.target))
      .toEqual(['warrior', 'g1', 'g2']);
  });
  it('touches none of five Hit Dice or more, and is not offered against them', () => {
    const b = fight({ warrior: 5, foes: [5, 6, 5] });
    expect(b.legalCommands().filter(x => x.ability === 'sleep')).toEqual([]);
  });
  it('takes nothing from the four for one proof against it: the zombie saves, immune, and the rest are held', () => {
    const events = cast(fight({ warrior: 3, foes: [1, 1, 2], zombie: true }));
    expect(saves(events).map(e => e.type === 'save' && [e.target, !!e.immune]))
      .toEqual([['g1', false], ['g2', true], ['g3', false]]);
  });
  it('lays whoever fails asleep and not whoever saves, and a blow that wounds a sleeper wakes them', () => {
    const seen = new Set<boolean>();
    let woken = false;
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const b = fight({ warrior: 3, foes: [1, 1, 2] }, seed), events = cast(b), slept = asleep(b);
      for (const s of saves(events)) {
        expect(slept.includes(s.type === 'save' ? s.target : '')).toBe(!(s.type === 'save' && s.success));
        seen.add(s.type === 'save' && s.success);
      }
      for (let i = 0; i < 12 && !woken; i++) {
        const before = asleep(b), step = b.step(b.chosen());
        const hurt = step.flatMap(e => e.type === 'damage' && e.amount > 0 && before.includes(e.target) ? [e.target] : []);
        if (hurt.length) {
          const standing = hurt.filter(id => b.state.combatants.find(f => f.id === id)!.hp > 0);
          expect(standing.filter(id => asleep(b).includes(id))).toEqual([]);
          woken = standing.length > 0;
        }
      }
    }
    expect([[...seen].sort(), woken]).toEqual([[false, true], true]);
  });
  it('is aimed at a place, and its aim names only those it would hold (CombatModel reads the same pool)', () => {
    const b = fight({ warrior: 3, foes: [1, 1, 2] }), mage = b.state.combatants.find(f => f.id === 'mage')!;
    const caught = Positions.caught(mage, 'g1', 'burst', b.state.combatants);
    expect(caught.map(f => f.id)).toEqual(['warrior', 'g1', 'g2', 'g3']);
    expect(HitDicePool.held(effect, caught).map(f => f.id)).toEqual(['g1', 'g2', 'g3']);
  });
  it('counts fixed bodies by their own Hit Dice, not by the level the encounter assigns them', () => {
    const bodies = [c.creature('boar/wild', 'boar', 'goblins', 1),
      c.creature('dog/drove', 'dog', 'goblins', 7), c.creature('owlbear/fell', 'owlbear', 'goblins', 1),
      c.creature('rat/cellar', 'rat', 'goblins', 5)];
    expect(HitDicePool.held(effect, bodies).map(f => f.id)).toEqual(['dog', 'rat']);
    expect(HitDicePool.held(effect, [bodies[0]!]).map(f => f.id)).toEqual(['boar']);
    expect(HitDicePool.held(effect, [bodies[2]!])).toEqual([]);
  });
  it('offers and resolves Sleep on a high-level one-Hit-Die dog, not a low-level five-Hit-Die owlbear', () => {
    const dog = hardy(c.creature('dog/drove', 'dog', 'goblins', 7), 7);
    const owl = hardy(c.creature('owlbear/fell', 'owl', 'goblins', 1), 1);
    const b = new Battle({ id: 'fixed-hd', combatants: [mage(), dog, owl], abilities: Content.abilities }, 'fixed-hd', 200);
    for (let i = 0; i < 40 && b.state.actor !== 'mage'; i++) {
      b.step(b.legalCommands().find(x => x.ability === 'wait') ?? b.chosen());
    }
    const choices = b.legalCommands().filter(x => x.ability === 'sleep');
    expect(choices.some(x => x.target === 'dog')).toBe(true);
    const events = b.step(choices.find(x => x.target === 'dog')!);
    expect(saves(events).map(e => e.type === 'save' && e.target)).toEqual(['dog']);
  });
});
