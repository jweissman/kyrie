import { describe, expect, it } from 'bun:test';
import { Battle, createArena } from '../src/arena';
import { AbilityUse } from '../src/ability-use';
import { Content } from '../src/content';
import { parseAbility } from 'kyr-lang';
import { FantasyVerbs } from '../src/canon/fantasy-verbs';
import { Effects } from '../src/effects';
import { Expressions } from '../src/rules/expressions';
import { Targeting } from '../src/rules/targeting';
import type { EffectContext } from '../src/effect-context';
import type { Fighter, Scenario } from '../src/model';

// Turn order is Orsino's initiative (d20 + DEX modifier + initiative bonus, rolled each round); the fixture fixes it
// with initiative bonuses large enough that the dice cannot reorder anyone.
class Fixture {
  static order(fighters: Fighter[], bonuses: number[]) {
    fighters.forEach((f, i) => { f.equipment = { ...f.equipment, modifiers: { initiative: bonuses[i] ?? 0 } }; });
  }
  static scenario(text: string, options: { cost?: number; cooldown?: number } = {}): Scenario {
    const scenario = createArena('effects');
    Fixture.order(scenario.combatants, [100, 50, 20, 10]);
    for (const f of scenario.combatants) {
      f.hp = f.maxHp = 30;
      f.mana = f.maxMana = 10;
      f.abilities = ['wait'];
      f.traits = [];
    }
    scenario.combatants[0]!.abilities.push('test');
    scenario.abilities = [...Content.abilities, { ...parseAbility('test', 'Test', text, FantasyVerbs.resolve), ...options }];
    return scenario;
  }
  static battle(text: string, options: { cost?: number; cooldown?: number; seed?: string } = {}) {
    return new Battle(Fixture.scenario(text, options), options.seed ?? 'effects');
  }
  static use(battle: Battle, target = 'fighters-1') {
    return battle.step({ actor: 'fighters-1', ability: 'test', target });
  }
  static hp(battle: Battle, team: Fighter['team']) {
    return battle.state.combatants.filter(f => f.team === team).map(f => f.hp);
  }
  static nextHero(battle: Battle) {
    while (!battle.state.outcome && battle.state.actor !== 'fighters-1') {
      battle.step(battle.legalCommands().find(c => c.ability === 'wait')!);
    }
  }
}

describe('controlled English effect resolution', () => {
  it('handles group effects and independently resolves self in a mixed-target ability', () => {
    const battle = Fixture.battle('Deal 4 physical damage to enemies. Apply blessed to self for 3 turns.');
    Fixture.use(battle);
    expect(Fixture.hp(battle, 'goblins')).toEqual([26, 26]);
    expect(battle.state.combatants[0]!.statuses[0]!.id).toBe('blessed');
  });
  it('skips the turns of a creature without actions, and its turn-end effects with them', () => {
    const battle = Fixture.battle('Apply poisoned to enemies for 2 turns. Apply stun to enemies for 1 turns.');
    Fixture.use(battle);
    Fixture.nextHero(battle);
    // Stunned through the first round: no turn, so no turn-end poison (Orsino's turn returns before onTurnEnd).
    expect(battle.events.filter(e => e.type === 'skip')).toHaveLength(2);
    expect(Fixture.hp(battle, 'goblins')).toEqual([30, 30]);
    battle.step({ actor: 'fighters-1', ability: 'wait', target: 'fighters-1' });
    Fixture.nextHero(battle);
    expect(Fixture.hp(battle, 'goblins').every(hp => hp <= 28)).toBe(true);
    expect(battle.events.some(e => e.type === 'expire' && e.detail === 'stun')).toBe(true);
  });
  it('applies status modifiers and purifies a condition', () => {
    const battle = Fixture.battle('Apply poisoned to self for 3 turns. Remove poisoned from self.');
    Fixture.use(battle);
    expect(battle.state.combatants[0]!.statuses).toEqual([]);
    expect(battle.events.some(e => e.type === 'remove')).toBe(true);
    // Orsino's blessed: +1 to hit and +1 damage on every hit the holder deals.
    const damage = Fixture.battle('Apply blessed to self for 3 turns. Deal 4 physical damage to enemy.');
    Fixture.use(damage, 'goblins-1');
    expect(damage.state.combatants.find(f => f.id === 'goblins-1')!.hp).toBe(25);
  });
  it('tracks dispellable spell effects at their cast level without dispelling ordinary conditions', () => {
    const fighters = createArena('dispel').combatants;
    const [caster, target] = fighters as [Fighter, Fighter];
    expect(Targeting.candidates('creature', caster, fighters).map(f => f.id)).toEqual(fighters.map(f => f.id));
    expect(parseAbility('test', 'Test', 'Dispel spells from creature.', FantasyVerbs.resolve).effects)
      .toEqual([{ kind: 'remove', status: '', target: 'creature', pattern: '.*', dispel: true }]);
    const context: EffectContext = {
      actor: caster, source: { id: 'test_spell', kind: 'ability' }, castingLevel: 7, spell: true,
      fighters, turn: 0, events: [], content: new Content('dispel'), abilities: Content.abilities.map(a => a.id),
      retreat: false, location: null, expressions: new Expressions('dispel')
    };
    Effects.apply({ kind: 'apply', status: 'blessed', duration: 3, target: 'enemy' }, target, 0, context);
    Effects.apply({ kind: 'apply', status: 'poisoned', duration: 3, target: 'enemy' }, target, 0,
      { ...context, source: { id: 'ordinary', kind: 'ability' }, spell: false });

    expect(target.statuses.find(s => s.id === 'blessed')).toMatchObject({ dispellable: true, casterLevel: 7 });
    Effects.apply({ kind: 'remove', status: '', pattern: '.*', target: 'enemy', dispel: true }, target, 0, context);
    expect(target.statuses.map(s => s.id)).toEqual(['poisoned']);
    Effects.apply({ kind: 'apply', status: 'blessed', duration: 3, target: 'enemy' }, target, 0,
      { ...context, castingLevel: 20 });
    Effects.apply({ kind: 'remove', status: '', pattern: '.*', target: 'creature', dispel: true }, target, 0,
      { ...context, actor: target, castingLevel: 1, expressions: new Expressions('failed-dispel') });
    expect(target.statuses.map(s => s.id)).toEqual(['poisoned', 'blessed']);
    expect(Content.abilities.find(a => a.id === 'dispel_magic')?.spell).toEqual({ subschool: 'dispelling',
      instantaneous: true, tradition: 'arcane', level: 3, range: 'medium', school: 'abjuration'
    });
  });
  it('casts Dispel Magic at a selected ally or foe and spends a spell slot', () => {
    const scenario = Fixture.scenario('Defend.');
    const caster = scenario.combatants[0]!;
    caster.level = 10;
    caster.abilities.push('dispel_magic');
    caster.maxSlots = [0, 0, 1]; caster.slots = [0, 0, 1];
    caster.prepared = [[], [], ['dispel_magic']]; caster.ready = [[], [], ['dispel_magic']];
    const ally = scenario.combatants[1]!;
    ally.statuses.push({ id: 'blessed', remaining: 3, by: caster.id, dispellable: true, casterLevel: 10 });
    ally.statuses.push({ id: 'poisoned', remaining: 3 });
    const battle = new Battle(scenario, 'dispel-magic');
    const targets = battle.legalCommands().filter(c => c.ability === 'dispel_magic').map(c => c.target).sort();
    expect(targets).toEqual(scenario.combatants.filter(f => f.hp > 0).map(f => f.id).sort());

    battle.step({ actor: caster.id, ability: 'dispel_magic', target: ally.id });
    expect(battle.state.combatants.find(f => f.id === ally.id)!.statuses.map(s => s.id)).toEqual(['poisoned']);
    expect(battle.state.combatants.find(f => f.id === caster.id)!.slots).toEqual([0, 0, 0]);
  });
  it('casts Bull\'s Strength, raises the ally\'s score by four, and spends a spell slot', () => {
    const scenario = Fixture.scenario('Defend.');
    const caster = scenario.combatants[0]!;
    caster.level = 7;
    caster.abilities.push('bulls_strength');
    caster.maxSlots = [0, 1]; caster.slots = [0, 1];
    caster.prepared = [[], ['bulls_strength']]; caster.ready = [[], ['bulls_strength']];
    const ally = scenario.combatants[1]!;
    const strength = Effects.scores(ally).strength;
    const battle = new Battle(scenario, 'bulls-strength');

    battle.step({ actor: caster.id, ability: 'bulls_strength', target: ally.id });

    const affected = battle.state.combatants.find(f => f.id === ally.id)!;
    expect(Effects.scores(affected).strength).toBe(strength + 4);
    expect(affected.statuses.find(s => s.id === 'strengthened')).toMatchObject({
      amount: 4, remaining: 70, dispellable: true, casterLevel: 7
    });
    expect(battle.state.combatants.find(f => f.id === caster.id)!.slots).toEqual([0, 0]);
  });
  it('drains only the actual HP lost and never overheals', () => {
    const battle = Fixture.battle('Deal 5 true damage to self. Drain 99 health from enemy.');
    Fixture.use(battle, 'goblins-1');
    expect(battle.state.combatants[0]!.hp).toBe(30);
    expect(battle.state.combatants.find(f => f.id === 'goblins-1')!.hp).toBe(0);
    const healing = battle.events.find(e => e.type === 'heal');
    expect(healing && 'amount' in healing ? healing.amount : undefined).toBe(5);
  });
  it('grants resources, learns abilities, summons a real actor, and uses travel as an encounter exit', () => {
    const battle = Fixture.battle('Grant 8 gold to self. Grant 20 experience to self. Teach firebolt to ally. Summon wisp for self.');
    Fixture.use(battle, 'fighters-2');
    expect(battle.state.combatants[0]!.gold).toBe(8);
    expect(battle.state.combatants[0]!.experience).toBe(20);
    expect(battle.state.combatants.find(f => f.id === 'fighters-2')!.abilities).toContain('firebolt');
    expect(battle.state.combatants.some(f => f.raceId === 'wisp' && f.team === 'fighters' && !f.classId)).toBe(true);
    const exit = Fixture.battle('Travel to village.');
    Fixture.use(exit);
    expect(exit.state.outcome).toBe('escaped');
    expect(exit.events.some(e => e.type === 'travel' && e.detail === 'village')).toBe(true);
  });
  it('revives only dead allies and validates cooldown and mana costs', () => {
    const scenario = Fixture.scenario('Revive dead ally with 3 health.', { cost: 2, cooldown: 2 });
    const [hero, ally] = scenario.combatants;
    hero!.mana = hero!.maxMana = 5;
    ally!.hp = 0;
    const battle = new Battle(scenario, 'revive');
    expect(battle.legalCommands().filter(c => c.ability === 'test').map(c => c.target)).toEqual([ally!.id]);
    Fixture.use(battle, ally!.id);
    expect(battle.state.combatants.find(f => f.id === ally!.id)!.hp).toBe(3);
    expect(battle.state.combatants.find(f => f.id === hero!.id)!.mana).toBe(3);
    Fixture.nextHero(battle);
    expect(battle.legalCommands().some(c => c.ability === 'test')).toBe(false);
  });
  it('makes saving throws per target and evaluates Deem conditions', () => {
    const save = Fixture.battle('Deal 6 physical damage to enemies unless wisdom save against 0.');
    Fixture.use(save);
    expect(Fixture.hp(save, 'goblins')).toEqual([30, 30]);
    expect(save.events.filter(e => e.type === 'save')).toHaveLength(2);
    const failed = Fixture.battle('Deal 6 physical damage to enemies unless wisdom save against 100.');
    Fixture.use(failed);
    expect(Fixture.hp(failed, 'goblins')).toEqual([24, 24]);
    const condition = Fixture.battle('If (#hp < #maxHp), Grant 5 gold to self.');
    Fixture.use(condition);
    expect(condition.state.combatants[0]!.gold).toBe(0);
  });
  it('kills, randomly selects enemies reproducibly, and rejects unknown status references', () => {
    const battle = Fixture.battle('Kill random enemy.');
    const replay = Fixture.battle('Kill random enemy.');
    Fixture.use(battle); Fixture.use(replay);
    expect(battle.events).toEqual(replay.events);
    expect(battle.state.combatants.filter(f => f.hp === 0)).toHaveLength(1);
    expect(() => Fixture.battle('Apply nonsense to self for 2 turns.')).toThrow();
    expect(() => Fixture.battle('Deal 3 nonsense damage to enemy.')).toThrow();
    expect(() => Fixture.battle('Grant 3 nonexistent_resource to self.')).toThrow();
  });
});

describe('Orsino spell effects', () => {
  it('spares inanimate targets both on the menu for Maze and when an effect falls on a group', () => {
    const scenario = Fixture.scenario('Deal 4 physical damage to enemies; not on inanimate.');
    const [caster, , foe, device] = scenario.combatants as [Fighter, Fighter, Fighter, Fighter];
    device.traits = ['inanimate'];
    caster.level = 17;
    caster.abilities.push('maze');
    caster.slots = caster.maxSlots = [0, 0, 0, 0, 0, 0, 0, 1];
    caster.ready = caster.prepared = [[], [], [], [], [], [], [], ['maze']];
    const battle = new Battle(scenario, 'maze');
    expect(battle.legalCommands().filter(c => c.ability === 'maze').map(c => c.target)).toEqual([foe.id]);
    const events = battle.step({ actor: caster.id, ability: 'maze', target: foe.id });
    expect(events.some(e => e.type === 'status' && e.detail === 'mazed' && e.amount === 100)).toBe(true);
    const group = new Battle(scenario, 'spared');
    Fixture.use(group);
    expect(Fixture.hp(group, 'goblins')).toEqual([26, 30]);
  });
  it('adds poison to each hit for ten turns, subject to poison resistance', () => {
    for (const [id, level, ward, dice] of [['toxicity', 4, 3, '1d6'], ['greater_toxicity', 8, 5, '2d8']] as const) {
      for (const trial of ['hit', 'miss', 'immune']) {
        const s = Fixture.scenario('Defend.'), hero = s.combatants[0]!, foe = s.combatants[2]!;
        hero.level = 16;
        hero.abilities.push(id, 'melee');
        hero.maxSlots = hero.slots = Array.from({ length: level }, () => 1);
        hero.prepared = hero.ready = Array.from({ length: level }, () => [id]);
        hero.equipment.modifiers.toHit = trial === 'miss' ? -100 : 100;
        foe.hp = foe.maxHp = 300;
        if (trial === 'immune') { foe.equipment.modifiers.resistances = { poison: 1 }; }
        const b = new Battle(s, 'venom');
        b.step({ actor: hero.id, ability: id, target: hero.id });
        const bearer = b.state.combatants.find(f => f.id === hero.id)!;
        expect(Effects.modifiers(bearer).resistances?.poison).toBe(ward);
        expect(Effects.hooks(bearer, 'onAttackHit')).toContainEqual(expect.objectContaining({
          kind: 'damage', damageType: 'poison', amount: { kind: 'deem', expression: dice } }));
        expect(Content.abilities.find(a => a.id === id)!.effects[0]).toMatchObject({ duration: 10 });
        for (let n = 0; n < 2; n++) {
          Fixture.nextHero(b);
          const events = b.step({ actor: hero.id, ability: 'melee', target: foe.id });
          const poison = events.filter(e => e.type === 'damage' && e.damageType === 'poison');
          expect(poison.length, trial).toBe(trial === 'miss' ? 0 : 1);
          for (const hit of poison) {
            if (hit.type !== 'damage') { throw new Error('Expected poison damage'); }
            expect([hit.actor, hit.target]).toEqual([hero.id, foe.id]);
            if (trial === 'immune') { expect(hit.amount).toBe(0); } else { expect(hit.amount).toBeGreaterThan(0); }
          }
        }
      }
    }
  });
});

describe('SRD ability-score enhancement spells', () => {
  it('casts the ability-score enhancement family at SRD values and durations', () => {
    const family = [
      { id: 'bulls_strength', status: 'strengthened', attribute: 'strength', level: 2, mass: false },
      { id: 'bulls_strength_mass', status: 'strengthened', attribute: 'strength', level: 6, mass: true },
      { id: 'cats_grace', status: 'srd_agile', attribute: 'dexterity', level: 2, mass: false },
      { id: 'cats_grace_mass', status: 'srd_agile', attribute: 'dexterity', level: 6, mass: true },
      { id: 'eagles_splendor', status: 'srd_splendid', attribute: 'charisma', level: 2, mass: false },
      { id: 'eagles_splendor_mass', status: 'srd_splendid', attribute: 'charisma', level: 6, mass: true },
      { id: 'foxs_cunning', status: 'srd_cunning', attribute: 'intelligence', level: 2, mass: false },
      { id: 'foxs_cunning_mass', status: 'srd_cunning', attribute: 'intelligence', level: 6, mass: true },
      { id: 'owls_wisdom', status: 'srd_wise', attribute: 'wisdom', level: 2, mass: false },
      { id: 'owls_wisdom_mass', status: 'srd_wise', attribute: 'wisdom', level: 6, mass: true },
    ] as const;
    for (const spell of family) {
      const scenario = Fixture.scenario('Defend.'), caster = scenario.combatants[0]!;
      caster.level = 12;
      caster.abilities.push(spell.id);
      const slots = Array.from({ length: spell.level }, (_, i) => Number(i === spell.level - 1));
      caster.maxSlots = [...slots]; caster.slots = [...slots];
      caster.prepared = Array.from({ length: spell.level }, (_, i) => i === spell.level - 1 ? [spell.id] : []);
      caster.ready = caster.prepared.map(row => [...row]);
      const company = scenario.combatants.filter(f => f.team === caster.team);
      const recipients = spell.mass ? company : [company[1]!];
      const scores = new Map(recipients.map(f => [f.id, Effects.scores(f)[spell.attribute]]));
      const battle = new Battle(scenario, spell.id);
      const command = battle.legalCommands().find(c => c.ability === spell.id
        && (spell.mass || c.target === recipients[0]!.id));
      expect(command).toBeDefined();
      battle.step(command!);

      for (const recipient of recipients) {
        const affected = battle.state.combatants.find(f => f.id === recipient.id)!;
        expect(Effects.scores(affected)[spell.attribute]).toBe(scores.get(recipient.id)! + 4);
        expect(affected.statuses.find(s => s.id === spell.status)).toMatchObject({
          amount: 4, remaining: 120, dispellable: true, casterLevel: 12
        });
      }
      expect(battle.state.combatants.find(f => f.id === caster.id)!.slots?.[spell.level - 1]).toBe(0);
    }
  });
});

describe('SRD dispel casting identity', () => {
  it('rolls once for a multi-effect spell and removes the whole casting together', () => {
    const stream = new Expressions('dispel-stream'), comparison = new Expressions('dispel-stream');
    stream.numberAt('dispel:one', '1d20');
    expect(stream.number('1d20')).toBe(comparison.number('1d20'));
    const fighters = createArena('paired-dispel').combatants;
    const [caster, dispeller, target] = fighters as [Fighter, Fighter, Fighter];
    const paired = {
      id: 'paired_spell', name: 'Paired Spell',
      effects: [
        { kind: 'apply' as const, status: 'blessed', duration: 3, target: 'enemy' as const },
        { kind: 'apply' as const, status: 'srd_splendid', duration: 3, target: 'enemy' as const }
      ],
      spell: { tradition: 'arcane' as const, level: 1 }
    };
    caster.abilities.push(paired.id);
    caster.maxSlots = [1]; caster.slots = [1]; caster.prepared = [[paired.id]]; caster.ready = [[paired.id]];
    const context: EffectContext = {
      actor: caster, fighters, turn: 0, events: [], content: new Content('paired-dispel'),
      abilities: [...Content.abilities.map(a => a.id), paired.id], retreat: false, location: null
    };
    AbilityUse.perform(paired, target.id, new Expressions('paired-dispel'), context);
    expect(target.statuses.map(s => s.dispelGroup)).toEqual([expect.any(String), expect.any(String)]);
    expect(target.statuses[0]!.dispelGroup).toBe(target.statuses[1]!.dispelGroup);

    let checks = 0;
    const expressions = { numberAt: () => { checks++; return 20; } } as unknown as Expressions;
    Effects.apply({ kind: 'remove', status: '', pattern: '.*', target: 'enemy', dispel: true }, target, 0, {
      ...context, actor: dispeller, events: [], expressions
    });
    expect(checks).toBe(1);
    expect(target.statuses).toEqual([]);
  });
});

describe('SRD mass cure spells', () => {
  it('casts each mass cure on every ally and spends its correct slot', () => {
    const family = [
      { id: 'cure_light_mass', level: 5 },
      { id: 'cure_moderate_mass', level: 6 },
      { id: 'cure_serious_mass', level: 7 },
      { id: 'cure_critical_mass', level: 8 },
    ] as const;
    for (const spell of family) {
      const scenario = Fixture.scenario('Defend.'), caster = scenario.combatants[0]!;
      caster.level = 16;
      caster.abilities.push(spell.id);
      const slots = Array.from({ length: spell.level }, (_, i) => Number(i === spell.level - 1));
      caster.maxSlots = [...slots]; caster.slots = [...slots];
      caster.prepared = Array.from({ length: spell.level }, (_, i) => i === spell.level - 1 ? [spell.id] : []);
      caster.ready = caster.prepared.map(row => [...row]);
      for (const fighter of scenario.combatants) { fighter.hp = 1; fighter.maxHp = 100; }
      const company = scenario.combatants.filter(f => f.team === caster.team);
      const battle = new Battle(scenario, spell.id);
      const command = battle.legalCommands().find(c => c.ability === spell.id);
      expect(command).toBeDefined();
      battle.step(command!);

      const healing = battle.events.filter(e => e.type === 'heal');
      expect(healing).toHaveLength(company.length);
      expect(healing.every(e => e.type === 'heal' && company.some(f => f.id === e.target))).toBe(true);
      expect(battle.state.combatants.filter(f => f.team === caster.team).every(f => f.hp > 1)).toBe(true);
      expect(battle.state.combatants.filter(f => f.team !== caster.team).every(f => f.hp === 1)).toBe(true);
      expect(battle.state.combatants.find(f => f.id === caster.id)!.slots?.[spell.level - 1]).toBe(0);
    }
  });
});

describe('SRD Mass Heal', () => {
  it('heals each ally by caster level up to 250, clears represented afflictions, and spends a ninth-level slot', () => {
    for (const [level, amount] of [[20, 200], [30, 250]] as const) {
      const scenario = Fixture.scenario('Defend.'), caster = scenario.combatants[0]!;
      caster.level = level;
      caster.abilities.push('mass_heal');
      const slots = Array.from({ length: 9 }, (_, i) => Number(i === 8));
      caster.maxSlots = [...slots]; caster.slots = [...slots];
      caster.prepared = Array.from({ length: 9 }, (_, i) => i === 8 ? ['mass_heal'] : []);
      caster.ready = caster.prepared.map(row => [...row]);
      for (const fighter of scenario.combatants) { fighter.hp = 1; fighter.maxHp = 300; }
      const company = scenario.combatants.filter(f => f.team === caster.team);
      const ally = company.find(f => f.id !== caster.id)!;
      ally.statuses.push({ id: 'poisoned', remaining: 5 }, { id: 'blessed', remaining: 5 });
      const battle = new Battle(scenario, `mass-heal-${level}`);
      const command = battle.legalCommands().find(c => c.ability === 'mass_heal');
      expect(command).toBeDefined();
      battle.step(command!);

      const heals = battle.events.filter(e => e.type === 'heal');
      expect(heals).toHaveLength(company.length);
      expect(heals.every(e => e.type === 'heal' && e.amount === amount && company.some(f => f.id === e.target))).toBe(true);
      expect(battle.state.combatants.find(f => f.id === ally.id)!.statuses.map(s => s.id)).toEqual(['blessed']);
      expect(battle.state.combatants.find(f => f.id === caster.id)!.slots?.[8]).toBe(0);
    }
  });
});
describe('a broad save and its kinds', () => {
  it('counts what one source gives to will and to fear once in a save against fear', () => {
    const plain = new Content('sturdy').character('warrior', 'w', 'fighters');
    const sturdy = { ...plain, traits: [...plain.traits ?? [], 'sturdy'] };
    const calm = { ...plain, statuses: [{ id: 'calm', remaining: 3 }] };
    const more = (f: typeof plain, kind: string) => Effects.saveModifier(f, kind) - Effects.saveModifier(plain, kind);
    expect(['will', 'fear', 'charm', 'poison'].map(kind => more(sturdy, kind))).toEqual([1, 1, 1, 1]);
    expect(['will', 'fear', 'poison'].map(kind => more(calm, kind))).toEqual([2, 2, 0]);
  });
});
