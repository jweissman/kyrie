import { Effects } from '../src/effects';
import { describe, expect, it } from 'bun:test';
import { adept, foe, trial } from './support/spell-trial';
import { AbilityUse } from '../src/ability-use';
import { Expressions } from '../src/rules/expressions';
import table from '../data/catalog/implements.json';
import { Content } from '../src/content';
import { CreatureStore } from '../src/creature-store';
import { Battle } from '../src/battle';
import { CombatModel } from '../src/ui/combat-model';
import { ChoiceList } from '../src/presentation/choice-list';
import { ItemCatalog } from '../src/item-catalog';
import { ItemUses } from '../src/presentation/item-uses';

// What the company carries to use up can be used in a fight (the play-structure investigation's PT-07: a fight offered
// no use of a carried thing, though the foe was vulnerable to fire and the pack held alchemist's fire): a flask of fire
// thrown at a foe, a draught drunk. Each is used up as it is used, and gone from the pack after; and what the fight
// chooses for anyone (a companion's turn, "auto") uses up nothing: that is the company's own call.
class Carried {
  static fight(seed: string) {
    const content = new Content(seed);
    const hero = content.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior' });
    hero.state.inventory = [{ id: 'fire1', definition: 'alchemist_fire' }, { id: 'fire2', definition: 'alchemist_fire' },
      { id: 'draught', definition: 'minor_healing_potion' }];
    const foe = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'goblin', classId: 'thief' });
    const store = new CreatureStore(ItemCatalog.canon, [hero, foe]);
    const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed });
    return { store, battle };
  }
  static toHero(battle: Battle, hero = 'hero') {
    while (!battle.state.outcome && battle.state.actor !== hero) { battle.step(battle.chosen()); }
  }
}

describe('what the company carries, in a fight', () => {
  it('is the catalog\'s own: alchemist\'s fire is thrown at a foe, and is no use on one of the company', () => {
    expect(ItemCatalog.canon.get('alchemist_fire').use).toBe('Deal (1d6) fire damage to enemy.');
    expect(ItemCatalog.canon.use('alchemist_fire')!.effects).toEqual([expect.objectContaining({ kind: 'damage',
      damageType: 'fire', target: 'enemy' })]);
  });
  it('is offered, used up as it is used, and gone from the pack after; never used unasked', () => {
    const { store, battle } = Carried.fight('flask');
    Carried.toHero(battle);
    expect(battle.legalCommands()).toEqual(expect.arrayContaining([
      { actor: 'hero', ability: 'item-alchemist_fire', target: 'foe' },
      { actor: 'hero', ability: 'item-minor_healing_potion', target: 'hero' }]));
    const screen = CombatModel.build(battle);
    expect(screen.abilities.find(a => a.id === 'item-alchemist_fire')).toMatchObject({ name: 'Use alchemist\'s fire',
      carried: 2 });
    expect(ChoiceList.combat(screen).find(s => s.id === 'carried')?.title).toBe('What you carry');
    const thrown = battle.step({ actor: 'hero', ability: 'item-alchemist_fire', target: 'foe' });
    expect(thrown.some(e => e.type === 'damage' && e.target === 'foe' && e.damageType === 'fire')).toBe(true);
    Carried.toHero(battle);
    if (!battle.state.outcome) {
      expect(CombatModel.build(battle).abilities.find(a => a.id === 'item-alchemist_fire')?.carried).toBe(1);
    }
    while (!battle.state.outcome) { battle.step(battle.chosen()); }
    expect(store.get('hero').state.inventory!.map(i => i.id).sort()).toEqual(['draught', 'fire2']);
  });
});

// A scroll or a wand casts its spell, as its caster would and at no cost (Orsino's cast effect from an item, which
// Kyr had held as gear it could not use): a scroll of fireball read at the foes burns them, and is spent.
describe('a thing that casts a spell', () => {
  it('uses the scroll’s caster level and save difficulty and spends the scroll', () => {
    expect(ItemCatalog.canon.get('scroll_of_fireball').use).toBe('Cast fireball on enemy.');
    expect(ItemCatalog.canon.use('wand_of_magic_missile')!.effects).toEqual([{ kind: 'cast', ability: 'magic_missile',
      target: 'enemy', castingLevel: 1 }]);
    expect(ItemCatalog.canon.use('scroll_of_fireball')!.effects[0]).toMatchObject({ castingLevel: 5 });
    const content = new Content('scroll');
    const hero = content.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior' });
    hero.state.inventory = [{ id: 'scroll', definition: 'scroll_of_fireball' }];
    const foe = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'goblin', classId: 'thief' });
    const store = new CreatureStore(ItemCatalog.canon, [hero, foe]);
    const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed: 'scroll' });
    Carried.toHero(battle);
    expect(battle.legalCommands()).toContainEqual({ actor: 'hero', ability: 'item-scroll_of_fireball', target: 'foe' });
    const read = battle.step({ actor: 'hero', ability: 'item-scroll_of_fireball', target: 'foe' });
    expect(read).toContainEqual(expect.objectContaining({ type: 'save', target: 'foe', kind: 'reflex', difficulty: 14 }));
    expect(read.some(e => e.type === 'damage' && e.target === 'foe' && e.damageType === 'fire')).toBe(true);
    expect(store.get('hero').state.inventory).toEqual([]);
  });
  it('applies the boots and ring as the fight opens only while worn', () => {
    for (const [definition, status] of Object.entries({ ring_of_invisibility: 'invisible',
      boots_of_levitation: 'high_ground', boots_of_speed: 'srd_hastened' })) {
      const content = new Content(definition);
      const hero = content.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior' });
      const enemy = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'human', classId: 'warrior' });
      hero.state.inventory = [{ id: 'worn', definition, equipped: true }];
      enemy.state.inventory = [{ id: 'packed', definition }];
      const store = new CreatureStore(ItemCatalog.canon, [hero, enemy]);
      const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
        { creatureId: 'foe', team: 'goblins' }], { seed: 'entry' });
      expect(battle.state.combatants.filter(c => c.statuses.some(s => s.id === status)).map(c => c.id)).toEqual(['hero']);
      battle.close();
    }
  });
  it('draws the wand’s nine wonders across seeds, up to five per charge', () => {
    const wand = ItemCatalog.canon.use('wand_of_wonder')!, seen = new Set<string>();
    for (let n = 0; n < 16; n++) {
      const mage = adept([wand.id], 5), enemies = Array.from({ length: 6 }, (_, i) => foe('foe' + i));
      mage.hp = 100;
      const { context } = trial(mage, enemies);
      context.source = { kind: 'item', id: 'rod' };
      const slots = [...mage.slots!];
      AbilityUse.perform(wand, mage.id, new Expressions('wonder' + n), context);
      const actions = context.events.flatMap(e => e.type === 'action' ? [e.command] : []).slice(2);
      expect(actions.length).toBeGreaterThan(0);
      expect(actions.length).toBeLessThanOrEqual(5);
      for (const action of actions) {
        seen.add(action.ability);
        if (['heal', 'flight', 'invisibility'].includes(action.ability)) { expect(action.target).toBe('mage'); }
      }
      expect(mage.slots).toEqual(slots);
    }
    expect([...seen].sort()).toEqual(['cone_of_cold', 'fireball', 'flight', 'heal', 'invisibility',
      'lightning_bolt', 'magic_missile', 'summon_elemental', 'summon_monster']);
  });
  it('spends one of ten charges in battle for a whole draw', () => {
    const definition = 'wand_of_wonder', content = new Content('wonder');
    const hero = content.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior' });
    hero.state.inventory = [{ id: 'wand', definition }];
    const enemy = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'goblin', classId: 'thief' });
    const store = new CreatureStore(ItemCatalog.canon, [hero, enemy]);
    const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed: 'scroll' });
    Carried.toHero(battle);
    const command = battle.legalCommands().find(c => c.ability === 'item-wand_of_wonder')!;
    const events = battle.step(command);
    expect(events.filter(e => e.type === 'action')).toHaveLength(3);
    battle.close();
    expect(store.get('hero').state.inventory).toEqual([{ id: 'wand', definition, charges: 9 }]);
  });
  it('turns the whole spell on a natural twenty with the original save DC and one slot', () => {
    const mage = adept(['pain']), enemy = foe();
    enemy.equipment.modifiers = { ...ItemCatalog.canon.get('ring_of_spell_turning').modifiers };
    const { context, cast } = trial(mage, [enemy], 'mirror2');
    cast('pain', enemy.id);
    expect(enemy.hp).toBe(300);
    expect(mage.hp).toBeLessThan(200);
    expect(context.events.filter(e => e.type === 'save').slice(0, 2)).toMatchObject([
      { target: 'foe', die: 20, difficulty: 19 }, { target: 'mage', difficulty: 19 }]);
    expect(context.events.filter(e => e.type === 'intercept' && e.turned)).toHaveLength(1);
    expect(mage.slots!.reduce((a, b) => a + b)).toBe(17);
  });
  it('keeps the better die even above seventh level and never turns an eighth-level slot', () => {
    for (const id of ['domination', 'hold_person']) {
      const mage = adept([id]), enemy = foe();
      mage.ready!.fill([], 0, 7);
      enemy.equipment.modifiers = { turnOnSave: true };
      const { context, cast } = trial(mage, [enemy], 'mirror2');
      const rolls = new Expressions('mirror2');
      const dice = [rolls.number('1d20'), rolls.number('1d20')];
      cast(id, enemy.id);
      expect(context.events.filter(e => e.type === 'save')).toMatchObject([{ die: Math.max(...dice) }]);
      expect(context.events.some(e => e.type === 'intercept' && e.turned)).toBeFalse();
      expect(mage.slots![id === 'hold_person' ? 7 : 8]).toBe(1);
    }
  });
  it('leaves blasts and spells without saves alone', () => {
    for (const id of ['fireball', 'magic_missile']) {
      const run = (worn: boolean) => {
        const mage = adept([id]), enemy = foe();
        if (worn) { enemy.equipment.modifiers = { turnOnSave: true }; }
        const { context, cast } = trial(mage, [enemy], 'mirror2');
        cast(id, enemy.id);
        return context.events;
      };
      expect(run(true)).toEqual(run(false));
    }
  });
  it('turns a direct spell once even when both sides wear a ring', () => {
    const turns = new Set<boolean>();
    for (let n = 0; n < 16; n++) {
      const mage = adept(['magic_missile'], 1), enemy = foe();
      for (const f of [mage, enemy]) {
        f.equipment.modifiers = { ...ItemCatalog.canon.get('ring_of_reprisal').modifiers };
      }
      const { cast, context } = trial(mage, [enemy], 'ring' + n);
      cast('magic_missile', enemy.id);
      const turned = context.events.filter(e => e.type === 'intercept' && e.turned);
      expect(turned.length).toBeLessThanOrEqual(1);
      turns.add(!!turned.length);
      expect(mage.hp < 200).toBe(!!turned.length);
      expect(enemy.hp < 300).toBe(!turned.length);
      expect(mage.slots![0]).toBe(1);
    }
    expect(turns.size).toBe(2);
  });
  it('answers a successful save against an area spell without turning the blast', () => {
    const mage = adept(['fireball'], 5), enemy = foe();
    enemy.dexterity = 90;
    enemy.equipment.modifiers = { ...ItemCatalog.canon.get('ring_of_reprisal').modifiers };
    const { cast, context } = trial(mage, [enemy]);
    cast('fireball', enemy.id);
    expect(context.events.some(e => e.type === 'intercept' && e.turned)).toBeFalse();
    expect(context.events).toContainEqual(expect.objectContaining({ type: 'save', target: 'foe', success: true }));
    expect(context.events).toContainEqual(expect.objectContaining({ type: 'damage', target: 'mage', damageType: 'true' }));
    expect(200 - mage.hp).toBeWithin(1, 7);
  });
  it('spends one charge to cast Lightning Bolt at the wand’s level and difficulty', () => {
    const definition = 'wand_of_lightning', content = new Content('lightning');
    expect(ItemCatalog.canon.use(definition)!.effects[0]).toMatchObject({ castingLevel: 5 });
    const hero = content.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior' });
    hero.state.inventory = [{ id: 'wand', definition }];
    const enemy = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'goblin', classId: 'thief' });
    const store = new CreatureStore(ItemCatalog.canon, [hero, enemy]);
    const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed: 'scroll' });
    Carried.toHero(battle);
    const events = battle.step({ actor: 'hero', ability: 'item-wand_of_lightning', target: 'foe' });
    expect(events).toContainEqual(expect.objectContaining({ type: 'save', target: 'foe', kind: 'reflex', difficulty: 14 }));
    battle.close();
    expect(store.get('hero').state.inventory).toEqual([{ id: 'wand', definition, charges: 9 }]);
  });
});

describe('personal and stored spell power', () => {
  it('keeps a wand’s volley and the scrolls’ power independent of the reader', () => {
    for (const [id, castingLevel] of Object.entries({ scroll_of_burning_hands: 1, wand_of_magic_missile: 1,
      scroll_of_dispel_magic: 5, scroll_of_disintegrate: 11, scroll_of_cure_critical_wounds: 7 })) {
      const item = ItemCatalog.canon.use(id)!;
      expect(item.effects[0]).toMatchObject({ kind: 'cast', castingLevel });
      if (id === 'scroll_of_dispel_magic' || id === 'scroll_of_disintegrate') { continue; }
      const results = [1, 17].map(level => {
        const reader = adept([item.id], level), { context } = trial(reader, [foe()]);
        reader.hp = 1;
        reader.equipment.modifiers.bonusHealing = 10 * level;
        context.source = { kind: 'item', id };
        const heal = id === 'scroll_of_cure_critical_wounds';
        AbilityUse.perform(item, heal ? reader.id : 'foe', new Expressions('stored'), context);
        if (heal) { expect(reader.hp).toBeGreaterThan(1); return reader.hp; }
        const hits = context.events.flatMap(e => e.type === 'damage' && e.target === 'foe' ? [e.rolled] : []);
        expect(hits, id).toHaveLength(1);
        if (id === 'scroll_of_burning_hands') {
          expect(context.events.filter(e => e.type === 'save')).toMatchObject([{ difficulty: 11 }]);
        }
        return hits[0];
      });
      expect(results[0]).toEqual(results[1]);
    }
  });
  it('checks dispelling at five and disintegration at eleven even for a powerful reader', () => {
    const id = 'scroll_of_dispel_magic', scroll = ItemCatalog.canon.use(id)!;
    for (const level of [1, 17]) {
      const reader = adept([scroll.id], level), enemy = foe();
      enemy.statuses.push({ id: 'blessed', remaining: 10, dispellable: true, casterLevel: 15 });
      const { context } = trial(reader, [enemy]);
      context.source = { kind: 'item', id };
      AbilityUse.perform(scroll, enemy.id, new Expressions('too strong'), context);
      expect(enemy.statuses.map(s => s.id)).toContain('blessed');
    }
    const ray = ItemCatalog.canon.use('scroll_of_disintegrate')!;
    const caster = adept([ray.id]), { context } = trial(caster, [foe()]);
    context.source = { kind: 'item', id: 'scroll_of_disintegrate' };
    AbilityUse.perform(ray, 'foe', new Expressions('dust'), context);
    expect(context.events.filter(e => e.type === 'save')).toMatchObject([{ difficulty: 19 }]);
  });
  it('casts an ifrit’s innate Fireball against resistance from its daily pool', () => {
    const content = new Content('innate');
    const actor = content.creature('ifrit', 'ifrit', 'fighters', 17);
    const pixie = content.creature('pixie', 'foe', 'goblins', 1);
    const { cast, context } = trial(actor, [pixie]);
    expect(actor.innate).toContain('fireball');
    cast('fireball', pixie.id);
    expect(context.events.filter(e => e.type === 'resist')).toMatchObject([{ level: 17, success: true }]);
    // Caster level governs penetration. The saving throw uses spell level and Charisma.
    const dc = 13 + Math.floor((actor.charisma - 10) / 2);
    expect(context.events.filter(e => e.type === 'save')).toMatchObject([{ difficulty: dc }]);
    expect(actor.daily?.cast).toBe(1);
    expect(actor.slots?.length ?? 0).toBe(0);
  });
  it('raises the save against a mage’s Fireball with Fox’s Cunning and leaves the scroll alone', () => {
    const scroll = ItemCatalog.canon.use('scroll_of_fireball')!;
    const mage = adept(['foxs_cunning', 'fireball', scroll.id, 'dispel_magic'], 7);
    const { context, cast } = trial(mage, [foe()]);
    cast('fireball', 'foe');
    cast('foxs_cunning', mage.id);
    AbilityUse.perform(scroll, 'foe', new Expressions('stored'), { ...context, source: { kind: 'item', id: 'page' } });
    cast('fireball', 'foe');
    expect(context.events.filter(e => e.type === 'save').map(e => e.difficulty)).toEqual([19, 14, 21]);
    expect(mage.intelligence).toBe(22);
    cast('dispel_magic', mage.id);
    expect(Effects.context(mage).castingScore).toBe(22);
  });
  it('keeps Spell Penetration on personal spells and off stored spells', () => {
    const content = new Content('resist');
    for (const item of ['scroll_of_fireball', 'wand_of_lightning', undefined]) {
      const ability = item ? ItemCatalog.canon.use(item)! : Content.ability('fireball')!;
      const mage = adept([ability.id]);
      mage.traits = ['spell_penetration'];
      const target = content.creature('pixie', 'foe', 'goblins', 1);
      const { context } = trial(mage, [target]);
      if (item) { context.source = { kind: 'item', id: item }; }
      AbilityUse.perform(ability, target.id, new Expressions('reader'), context);
      const checks = context.events.filter(e => e.type === 'resist');
      expect(checks).toHaveLength(1);
      expect(checks[0]!.level).toBe(item ? 5 : 17);
      expect(checks[0]!.rolled - checks[0]!.die).toBe(item ? 5 : 19);
      expect(mage.slots![2]).toBe(item ? 2 : 1);
    }
  });
  it('keeps the scroll independent of the reader and leaves the prepared spell alone', () => {
    const scroll = ItemCatalog.canon.use('scroll_of_fireball')!;
    for (const level of [1, 17]) {
      const mage = adept([scroll.id], level);
      const { context } = trial(mage, [foe()]);
      context.source = { kind: 'item', id: 'scroll' };
      AbilityUse.perform(scroll, 'foe', new Expressions('reader'), context);
      expect(context.events.filter(e => e.type === 'save').map(e => e.difficulty)).toEqual([14]);
      expect(mage.slots![2]).toBe(2);
    }
    const { context, cast } = trial(adept(['fireball']), [foe()]);
    cast('fireball', 'foe');
    expect(context.events.filter(e => e.type === 'save').map(e => e.difficulty)).toEqual([19]);
  });
});

describe('charges in a fight', () => {
  it('lets a warrior cast each worked wand on its intended side and spends one charge', () => {
    for (const [spell, wand] of Object.entries(table.wands)) {
      const content = new Content('worked'), definition = `wand_of_${spell}`;
      const hero = content.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior' });
      hero.state.inventory = [{ id: 'rod', definition }];
      hero.state.hp = hero.base.maxHp = 100;
      const foe = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'human', classId: 'warrior' });
      const store = new CreatureStore(ItemCatalog.canon, [hero, foe]);
      const b = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
        { creatureId: 'foe', team: 'goblins' }], { seed: 'worked' });
      Carried.toHero(b);
      const cast = b.legalCommands().find(c => c.ability === `item-${definition}`)!;
      expect(cast?.target, spell).toBe(wand.target === 'enemy' ? 'foe' : 'hero');
      const events = b.step(cast);
      expect(events.some(e => (e.type === 'damage' || e.type === 'status' || e.type === 'attack')
        && e.actor === 'hero' && e.target === cast.target), spell).toBe(true);
      if (spell.startsWith('magic_circle_')) {
        const status = 'warded_from_' + spell.slice('magic_circle_'.length);
        expect(b.state.combatants.find(f => f.id === 'hero')!.statuses.some(s => s.id === status)).toBeTrue();
        expect(b.state.combatants.find(f => f.id === 'foe')!.statuses.some(s => s.id === status)).toBeFalse();
      }
      b.close();
      expect(store.get('hero').state.inventory!.find(i => i.id === 'rod')?.charges, spell).toBe(wand.charges - 1);
    }
  });
  it('a wand is a charge spent at each use, and comes out of the fight with what it has left', () => {
    expect(ItemCatalog.canon.get('wand_of_magic_missile').charges).toBe(20);
    const content = new Content('wand');
    const hero = content.createCreature(ItemCatalog.canon, 'hero', { raceId: 'human', classId: 'warrior' });
    hero.state.inventory = [{ id: 'wand', definition: 'wand_of_magic_missile', charges: 2 }];
    const foe = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'goblin', classId: 'thief' });
    const store = new CreatureStore(ItemCatalog.canon, [hero, foe]);
    const battle = Battle.encounter(store, [{ creatureId: 'hero', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed: 'wand' });
    Carried.toHero(battle);
    battle.step({ actor: 'hero', ability: 'item-wand_of_magic_missile', target: 'foe' });
    Carried.toHero(battle);
    if (!battle.state.outcome) {
      expect(CombatModel.build(battle).abilities.find(a => a.id === 'item-wand_of_magic_missile')?.carried).toBe(1);
    }
    while (!battle.state.outcome) { battle.step(battle.chosen()); }
    expect(store.get('hero').state.inventory).toEqual([{ id: 'wand', definition: 'wand_of_magic_missile', charges: 1 }]);
  });
});

// What a remedy is kept for, when its use is not offered now (PT-18: moss that "binds a wound better than linen" could
// not be used on anyone, and nothing said why): none of the company needs it.
describe('a thing whose use is not offered now', () => {
  it('says what it is kept for', () => {
    expect(ItemUses.kept(ItemCatalog.canon, 'herbs', [])).toBe('for one who is hurt · none of you is now');
    expect(ItemUses.kept(ItemCatalog.canon, 'yarrow_poultice', [])).toBe('for one who is bleeding or hurt · none of you is now');
    expect(ItemUses.kept(ItemCatalog.canon, 'alchemist_fire', [])).toBe('for a fight · thrown at a foe');
    expect(ItemUses.kept(ItemCatalog.canon, 'herbs', [{ key: 'use', label: 'Use herbs on Aud', command: 'use_item(herbs1,herbs,aud,aud)' }]))
      .toBeUndefined();
    expect(ItemUses.kept(ItemCatalog.canon, 'rope', [])).toBeUndefined();
  });
});

// What a thing worn adds to a caster's spells (Orsino's bonusSpellDamage): a singing stone adds one to the harm of
// every spell its bearer casts.
describe('a thing that strengthens spells', () => {
  it('adds to the harm of a spell its bearer casts', () => {
    const content = new Content('stone');
    const mage = content.createCreature(ItemCatalog.canon, 'mage', { raceId: 'human', classId: 'mage', level: 3 });
    mage.state.inventory = [...mage.state.inventory ?? [], { id: 'stone', definition: 'singing_stone', equipped: true }];
    const foe = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'goblin', classId: 'thief', level: 6 });
    const battle = Battle.encounter(new CreatureStore(ItemCatalog.canon, [mage, foe]), [{ creatureId: 'mage', team: 'fighters' },
      { creatureId: 'foe', team: 'goblins' }], { seed: 'stone' });
    Carried.toHero(battle, 'mage');
    const spell = battle.legalCommands().find(c => Content.abilities.find(a => a.id === c.ability)?.spell
      && Content.abilities.find(a => a.id === c.ability)!.effects.some(e => e.kind === 'damage' && !e.touch)
      && c.target === 'foe');
    expect(spell).toBeDefined();
    const cast = battle.step(spell!).filter(e => e.type === 'damage' && e.target === 'foe');
    expect(cast.length).toBeGreaterThan(0);
    expect(cast.every(e => e.type === 'damage' && e.modifiers?.bonus === 1)).toBe(true);
  });
});
