import { AttackRoutine } from '../src/attack-routine';
import { AbilityUse } from '../src/ability-use';
import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { CombatProjection } from '../src/combat-projection';
import { Canon } from '../src/canon/canon';
import { Advancement } from '../src/rules/advancement';
import type { Fighter } from '../src/model';
import type { EffectContext } from '../src/effects';
import { Expressions } from '../src/rules/expressions';
import { SpellModes } from '../src/rules/spell-modes';
import { CreatureFidelity } from '../src/handbook/srd-creature-fidelity';
import { Summoning } from '../src/summoning';
import { CanonRuntime } from '../src/canon/canon-runtime';
import orsino from '../data/catalog/orsino/abilities.json';
import type { Ability } from '../src/rules/catalog-schema';

// Orsino's Lightning Bolt as it was, kept here as a fixture of the random draw: two foes drawn once for its harm and
// its paralysis alike.
const drawn = { ...CanonRuntime.ability('drawn_bolt', (orsino.abilities as unknown as Record<string, Ability>).lightning_bolt!),
  id: 'drawn_bolt' };
// Orsino's summons, random targets and many-handed monsters as general semantics: a summoner owns what it calls and
// holds only so many; a random spell draws its targets once; an owlbear acts twice a turn.
class Field {
  // A caster of a level with the spell known and prepared in a slot of its level.
  static caster(spell: string, level: number, raceId = 'human', classId = 'mage'): Fighter {
    const f = CombatProjection.fighter(ItemCatalog.canon, new Content(`field-${spell}`).createCreature(ItemCatalog.canon, 'caster', { raceId, classId, level }), 'fighters');
    const tier = (Canon.abilities[spell] ?? drawn).spell?.level ?? 0;
    if (!f.abilities.includes(spell)) { f.abilities.push(spell); }
    if (tier) { f.prepared![tier - 1]![0] = spell; f.ready![tier - 1]![0] = spell; }
    return f;
  }
  static foes(n: number): Fighter[] {
    return Array.from({ length: n }, (_, i) => ({ ...new Content('foes').creature('wolf', `wolf-${i}`, 'goblins'), hp: 60, maxHp: 60 }));
  }
  static battle(fighters: Fighter[], seed: string) {
    return new Battle({ id: 'field', combatants: fighters, abilities: [...Content.abilities, drawn] }, seed);
  }
  // Steps until the caster acts, letting everyone else do what they would.
  static until(battle: Battle, id: string) {
    for (let i = 0; i < 40 && battle.state.actor !== id && !battle.state.outcome; i++) { battle.step(battle.chosen()); }
    expect(battle.state.actor).toBe(id);
  }
  static cast(battle: Battle, ability: string, target = 'caster') {
    const command = battle.legalCommands().find(c => c.ability === ability && (c.target === target || target === 'any'));
    expect(command).toBeDefined();
    return battle.step(command!);
  }
}

describe('summoning', () => {
  it('keeps the two summons of elementals distinct and calls a living ally from each', () => {
    for (const [id, calling, tradition, level] of [['summon_elemental_arcane', 'mage', 'arcane', 4],
      ['summon_elemental', 'cleric', 'divine', 6]] as const) {
      const spell = Canon.abilities[id]!;
      expect(spell.spell).toMatchObject({ tradition, level });
      const effect = spell.effects![0]!;
      if (effect.kind !== 'summon') { throw new Error(id); }
      const pool = effect.from!;
      expect(pool.includes('elemental/ice_element')).toBe(tradition === 'arcane');
      expect(pool).toContain('elemental/air_element');
      const b = Field.battle([Field.caster(id, 13, 'human', calling), ...Field.foes(1)], id);
      Field.until(b, 'caster');
      Field.cast(b, id);
      const ally = b.state.combatants.find(f => f.summoner === 'caster')!;
      expect(ally.team).toBe('fighters');
      expect(pool).toContain(ally.raceId);
    }
  });
  it('calls vermin that fight for their summoner, as many as the dice say', () => {
    const battle = Field.battle([Field.caster('summon_vermin', 3), ...Field.foes(1)], 'vermin');
    Field.until(battle, 'caster');
    const events = Field.cast(battle, 'summon_vermin');
    const called = events.filter(e => e.type === 'summon').map(e => 'target' in e ? e.target : '');
    expect(called.length).toBeGreaterThanOrEqual(2);
    const summoned = battle.state.combatants.filter(f => called.includes(f.id));
    expect(summoned.every(f => f.team === 'fighters' && f.summoner === 'caster')).toBe(true);
    expect(summoned.every(f => ['rat', 'spider', 'spider/great/cave', 'bat'].includes(f.raceId))).toBe(true);
    expect(summoned.every(f => f.summonedRounds === 2)).toBe(true);
  });
  it('holds at most three and a third of the level, sending the oldest back', () => {
    const owner = Field.caster('summon_monster', 1);
    const context: EffectContext = { actor: owner, fighters: [owner], turn: 1, events: [], content: new Content('limit'),
      abilities: [], retreat: false, location: null, expressions: new Expressions('limit') };
    Summoning.call({ kind: 'summon', creature: 'rat', target: 'self', amount: { kind: 'literal', value: 5 } }, owner, context);
    const called = context.events.filter(e => e.type === 'summon').map(e => 'target' in e ? e.target : '');
    const sent = context.events.filter(e => e.type === 'dismiss').map(e => 'target' in e ? e.target : '');
    expect(Summoning.limit(owner)).toBe(3);
    expect(sent).toEqual(called.slice(0, 2));
    expect(context.fighters.filter(f => f.summoner === owner.id).map(f => f.id)).toEqual(called.slice(2));
  });
  it('makes a summoned monster at the level the spell names, grown as Orsino\'s template grows it', () => {
    const battle = Field.battle([Field.caster('summon_monster_ii', 5), ...Field.foes(1)], 'monster');
    Field.until(battle, 'caster');
    Field.cast(battle, 'summon_monster_ii');
    const called = battle.state.combatants.find(f => f.summoner === 'caster')!;
    expect(called.level).toBe(3);
    const s = Canon.creature(called.raceId);
    expect(['wolf', 'boar', 'crocodile', 'centipede/large_centipede', 'spider/medium_spider', 'snake/medium_viper'])
      .toContain(called.raceId);
    if (s.statistics!.growth?.hitPoints) {
      const g = s.statistics!.growth.hitPoints;
      expect(called.maxHp).toBe(Math.max(1, g.base + Math.round((called.constitution - 10) / 2) + g.perLevel * 3));
    }
  });
  it('calls a dretch and both cloud-bearing mephits from either book', () => {
    for (const divine of [false, true]) {
      for (const [tier, id, level] of [['_iii', 'fiend/dretch', 2], ['_iv', 'mephit/ooze_mephit', 6],
        ['_iv', 'mephit/water_mephit', 6]] as const) {
        const spell = 'summon_monster' + tier + (divine ? '_divine' : '');
        const owner = Field.caster(spell, 7, 'human', divine ? 'cleric' : 'mage');
        const effect = Content.ability(spell)!.effects[0]!;
        if (effect.kind !== 'summon') { throw new Error(spell); }
        const context: EffectContext = { actor: owner, fighters: [owner], turn: 1, events: [],
          content: new Content(id), abilities: [], retreat: false, location: null, expressions: new Expressions(id) };
        for (let i = 0; i < 50 && !context.fighters.some(f => f.raceId === id); i++) {
          Summoning.call(effect, owner, context);
        }
        const called = context.fighters.find(f => f.raceId === id);
        expect(called?.innateSpells?.stinking_cloud).toEqual({ castingLevel: level, uses: 1 });
        expect(called?.summonedRounds).toBe(7);
      }
    }
  });
  it('calls baboons, apes and monitor lizards with their own attacks from both books', () => {
    for (const divine of [false, true]) {
      for (const [tier, habitat, id, blows] of [
        ['', 'wood', 'monkey/baboon', 1], ['_iii', 'wood', 'monkey/ape', 3],
        ['_iii', 'desert', 'lizard/monitor', 1]
      ] as const) {
        const spell = 'summon_monster' + tier + (divine ? '_divine' : '');
        const owner = Field.caster(spell, 7, 'human', divine ? 'cleric' : 'mage');
        owner.environment = habitat;
        const effect = Content.ability(spell)!.effects[0]!;
        if (effect.kind !== 'summon') { throw new Error(spell); }
        const context: EffectContext = { actor: owner, fighters: [owner], turn: 1, events: [],
          content: new Content(id), abilities: [], retreat: false, location: null, expressions: new Expressions(id) };
        for (let i = 0; i < 50 && !context.fighters.some(f => f.raceId === id); i++) {
          Summoning.call(effect, owner, context);
        }
        const called = context.fighters.find(f => f.raceId === id)!;
        expect(called, spell + ' ' + id).toBeDefined();
        expect(called.summonedRounds).toBe(7);
        expect(called.equipment.routine ?? [called.equipment.weapon]).toHaveLength(blows);
        const victim = Field.foes(1)[0]!;
        context.fighters.push(victim);
        context.actor = called;
        AttackRoutine.strike(called, 'melee', context, () => {
          AbilityUse.perform(Content.ability('melee')!, victim.id, context.expressions!, context);
          return false;
        });
        expect(context.events.filter(e => e.type === 'attack')).toHaveLength(blows);
        expect(context.events.filter(e => e.type === 'action')).toHaveLength(1);
      }
    }
  });
  it('calls venomous allies with their own bite and a finite service in a cave', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 40 && seen.size < 3; i++) {
      const mage = Field.caster('summon_monster_ii', 5);
      mage.environment = 'cave';
      const battle = Field.battle([mage, ...Field.foes(1)], 'cavern-' + i);
      Field.until(battle, 'caster');
      Field.cast(battle, 'summon_monster_ii');
      const called = battle.state.combatants.find(f => f.summoner === 'caster')!;
      if (!called.raceId.includes('/')) { continue; }
      expect(called.team).toBe('fighters');
      expect(called.summonedRounds).toBeGreaterThan(0);
      expect(called.equipment.weapon.onHit?.[0]?.save?.kind).toBe('poison');
      seen.add(called.raceId);
    }
    expect([...seen].sort()).toEqual(['centipede/large_centipede', 'snake/medium_viper', 'spider/medium_spider']);
  });
  it('gives a ranger the companion beast of its people', () => {
    const elf = Field.caster('summon_animal', 2, 'elf', 'ranger');
    const battle = Field.battle([elf, ...Field.foes(1)], 'companion');
    Field.until(battle, 'caster');
    Field.cast(battle, 'summon_animal');
    const called = battle.state.combatants.find(f => f.summoner === 'caster')!;
    expect(['deer', 'owl', 'fox', 'hawk']).toContain(called.raceId);
  });
});

describe('random targets and many actions', () => {
  it('draws a random spell\'s targets once, for its saves and its damage alike', () => {
    // Lightning Bolt, Orsino's (the catalogue's is the SRD's line now): two foes drawn at random, harmed and then
    // saving against paralysis.
    const battle = Field.battle([Field.caster(drawn.id, 9), ...Field.foes(7)], 'missiles');
    Field.until(battle, 'caster');
    const events = Field.cast(battle, drawn.id, 'any');
    const missiles = events.filter(e => e.type === 'damage' && 'actor' in e && e.actor === 'caster');
    const hit = new Set(missiles.map(e => 'target' in e ? e.target : ''));
    const saved = new Set(events.filter(e => e.type === 'save').map(e => 'target' in e ? e.target : ''));
    expect(hit.size).toBe(2);
    expect([...saved].every(id => hit.has(id) || !id.startsWith('wolf'))).toBe(true);
    expect(saved.size).toBeGreaterThan(0);
  });
  it('lets an owlbear act twice in its turn, and values it as Orsino does', () => {
    const owlbear = new Content('owl').createCreature(ItemCatalog.canon, 'owlbear', { raceId: 'owlbear', level: 3 });
    expect(Advancement.worth(ItemCatalog.canon, owlbear)).toBe(150 + 50 * 3);
    const battle = Field.battle([CombatProjection.fighter(ItemCatalog.canon, owlbear, 'goblins'),
      ...Array.from({ length: 2 }, (_, i) => ({ ...new Content('c').character('warrior', `w-${i}`, 'fighters'), hp: 90, maxHp: 90 }))], 'owlbear');
    Field.until(battle, 'owlbear');
    // A plain blow (its maul is wound up, and takes the turn).
    battle.step({ actor: 'owlbear', ability: 'melee', target: 'w-0' });
    expect(battle.state.actor).toBe('owlbear');
  });
});

describe('choosing a summoned kind', () => {
  it('calls undead in fixed groups from their own lists and pays the selected slot', () => {
    for (const [tier, kind, count] of [[1, 'kobold_zombie', 4], [2, 'owlbear/owlbear_skeleton', 4],
      [3, 'ghoul', 4], [3, 'ogre_zombie', 4], [4, 'wyvern/wyvern_zombie', 2], [5, 'mummy', 1]] as const) {
      const id = 'summon_undead_v', f = Field.caster(id, 11);
      const b = Field.battle([f, ...Field.foes(1)], id);
      Field.until(b, f.id);
      const slots = () => b.state.combatants.find(c => c.id === f.id)!.slots![4]!;
      const left = slots();
      Field.cast(b, id + '__call_' + tier + '_' + kind.replaceAll('/', '__'));
      expect(slots()).toBe(left - 1);
      const called = b.state.combatants.filter(c => c.summoner === f.id);
      expect(called.map(c => c.raceId)).toEqual(Array(count).fill(kind));
      expect(called.every(c => c.summonedRounds! > 0 && c.team === f.team)).toBeTrue();
    }
    expect(Content.ability('summon_undead_v__call_3_lion')).toBeUndefined();
    expect(Content.ability('summon_undead_i__call_5_mummy')).toBeUndefined();
  });
  it('resolves each roster on both lists with the original slot and every lower tier', () => {
    const spells = Content.abilities.filter(a => a.id.startsWith('summon_monster'));
    expect(spells).toHaveLength(18);
    for (const a of spells) {
      const tiers = new Set<number>(), choices = SpellModes.choices([a.id]);
      expect(new Set(choices.map(id => Content.ability(id)?.name)).size).toBe(choices.length);
      if (a.spell!.level === 9) { expect(choices.length).toBeGreaterThanOrEqual(94); }
      for (const id of choices) {
        const mode = Content.ability(id);
        expect(mode?.spell, id).toEqual(a.spell);
        expect(SpellModes.base(id)).toBe(a.id);
        const e = mode!.effects[0]!;
        if (e.kind !== 'summon') { throw new Error(id); }
        expect(e.from).toBeUndefined();
        const level = (e.level! + 1) / 2;
        tiers.add(level);
        const gap = a.spell!.level - level;
        expect(e.amount).toEqual(gap ? { kind: 'deem', expression: gap === 1 ? '1d3' : '1d4+1' }
          : { kind: 'literal', value: 1 });
      }
      expect(tiers.size, a.id).toBe(a.spell!.level);
    }
    expect(Content.ability('summon_monster__call_9_eagle__roc')).toBeUndefined();
    expect(Content.ability('summon_monster_iii__call_2_balor')).toBeUndefined();
  });
  it('calls one chosen kind in a group and spends one higher slot', () => {
    for (const divine of [false, true]) {
      const spell = 'summon_monster_v' + (divine ? '_divine' : '');
      const f = Field.caster(spell, 9, 'human', divine ? 'cleric' : 'mage');
      const b = Field.battle([f, ...Field.foes(1)], spell);
      Field.until(b, f.id);
      const caster = b.state.combatants.find(c => c.id === f.id)!;
      const left = caster.slots![4]!;
      Field.cast(b, spell + '__call_3_pegasus__hippogriff');
      expect(b.state.combatants.find(c => c.id === f.id)!.slots![4]).toBe(left - 1);
      const allies = b.state.combatants.filter(c => c.summoner === f.id);
      expect(allies.length).toBeGreaterThanOrEqual(2);
      expect(allies.length).toBeLessThanOrEqual(5);
      for (const ally of allies) {
        expect(ally).toMatchObject({ raceId: 'pegasus/hippogriff', team: f.team, level: 5 });
        expect(ally.summonedRounds).toBeGreaterThan(0);
      }
    }
  });
  it('keeps eight full routines, saves, attack bonuses and defences at the called rank', () => {
    for (const [level, species] of [[3, 'pegasus/hippogriff'], [3, 'rhino/bison'], [5, 'pegasus/griffon'],
      [5, 'tyrant/deinonychus'], [5, 'monkey/dire_ape'], [7, 'tyrant/megaraptor'], [7, 'monkey/girallon'],
      [9, 'eagle/roc']] as const) {
      const base = 'summon_monster_' + ['', '', '', 'iii', '', 'v', '', 'vii', '', 'ix'][level];
      const caster = Field.caster(base, 2 * level - 1);
      const b = Field.battle([caster, ...Field.foes(1)], species);
      Field.until(b, caster.id);
      Field.cast(b, base + '__call_' + level + '_' + species.replace('/', '__'));
      const called = b.state.combatants.find(f => f.summoner === caster.id)!;
      expect(called.raceId).toBe(species);
      const row = CreatureFidelity.row(species, called);
      expect(CreatureFidelity.faithful(row), JSON.stringify(row)).toBeTrue();
    }
  });
  it('rends once after two claw hits and never carries a hit into another routine', () => {
    for (const species of ['monkey/girallon', 'monkey/dire_ape']) {
      const content = new Content('rend'), actor = content.creature(species, 'ape', 'fighters', 7);
      const target = { ...Field.foes(1)[0]!, hp: 900, maxHp: 900 };
      for (const successes of [1, 1, 2, 4]) {
        const dice = new Expressions('claws'), rolls: string[] = [];
        const events: EffectContext['events'] = [];
        dice.number = text => {
          if (text === '1d20') { return events.filter(e => e.type === 'attack').length < successes ? 19 : 1; }
          rolls.push(text);
          return 2;
        };
        const context: EffectContext = { actor, fighters: [actor, target], turn: 1, expressions: dice,
          events, content, abilities: [], retreat: false, location: null };
        AttackRoutine.strike(actor, 'melee', context, () => {
          AbilityUse.attack(actor, target, context);
          return false;
        });
        expect(rolls.filter(s => s === (species === 'monkey/girallon' ? '2d4+9' : '2d6+9')))
          .toHaveLength(successes >= 2 ? 1 : 0);
      }
    }
  });
});
