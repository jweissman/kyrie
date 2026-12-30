import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { CombatModel } from '../src/ui/combat-model';
import { SpellAreas } from '../src/spell-areas';
import { BattleDraws } from '../src/battle-draws';
import { AbilityUse } from '../src/ability-use';
import { Expressions } from '../src/rules/expressions';
import { Targeting } from '../src/rules/targeting';
import { StrikeMagic } from '../src/rules/strike-magic';
import { describe, expect, it } from 'bun:test';
import { Effects } from '../src/effects';
import { Creation } from '../src/rules/creation';
import { Fighting } from '../src/rules/fighting';
import { Positions } from '../src/rules/positions';
import { SpellTurning } from '../src/spell-wards';
import { adept, content, foe, lookup, trial } from './support/spell-trial';
import concordance from '../data/sources/srd35/concordance.json';

const holds = (f: ReturnType<typeof foe>, id: string) => f.statuses.find(s => s.id === id);
const ally = () => ({ ...adept([]), id: 'ally' });
const dead = (id: string) => ({ ...foe(id), traits: ['undead'] });

describe('arcane migrations', () => {
  it('Darkvision lifts the penalty only for the subject until dispelled', () => {
    const mage = adept(['darkvision', 'dispel_magic'], 5), friend = ally();
    for (const f of [mage, friend]) { f.statuses.push({ id: 'in_the_dark', remaining: 1, clock: 'until-removed' }); }
    const { cast } = trial(mage, [friend]);
    const attack = () => Fighting.toHit(Effects.combatant(friend));
    const before = attack(), dodge = Effects.modifiers(friend).evasion ?? 0;
    cast('darkvision', friend.id);
    expect(holds(friend, 'dark_sighted')).toMatchObject({ clock: 'world-time', remaining: 30, casterLevel: 5 });
    expect(attack()).toBe(before + 2);
    expect(Effects.modifiers(friend).evasion ?? 0).toBe(dodge + 2);
    expect(Effects.modifiers(mage).darkvision).toBeFalsy();
    expect(Effects.modifiers(friend).seeInvisible).toBeFalsy();
    cast('dispel_magic', friend.id);
    expect(holds(friend, 'dark_sighted')).toBeUndefined();
    expect(attack()).toBe(before);
  });
  it('offers every conversion in its school at its wizard level', () => {
    const ids = Object.keys(concordance.identities).filter(id =>
      concordance.identities[id as keyof typeof concordance.identities] === 'test/arcane-migration.test.ts');
    expect(ids.length).toBeGreaterThan(40);
    for (const id of ids) {
      const spell = lookup(id).spell!;
      expect(spell.tradition).toBe('arcane');
      expect(Creation.spellbook('arcane', spell.level, spell.school!)).toContain(id);
    }
  });
  it('pays for a blocked volley and still lets an arrow through Shield', () => {
    const mage = adept(['force_shield']), foe1 = { ...adept(['magic_missile']), id: 'other', team: 'goblins' as const };
    trial(mage, [foe1]).cast('force_shield');
    expect(Effects.modifiers(mage).ac).toBe(-4);
    const { cast, context } = trial(foe1, [mage]);
    cast('magic_missile', mage.id);
    expect(context.events).toContainEqual(expect.objectContaining({ type: 'intercept', actor: mage.id }));
    expect([foe1.slots![0], mage.hp]).toEqual([1, 200]);
    Effects.damage(mage, { type: 'piercing', amount: 8, tags: ['missile'] }, context);
    expect(mage.hp).toBe(192);
  });
  it('screens only the bearer from a burst and admits dispels and stronger magic', () => {
    for (const id of ['globe_of_invulnerability_lesser', 'invulnerability']) {
      const mage = adept([id]), near = ally(), enemy = { ...adept(['fireball']), id: 'other', team: 'goblins' as const };
      trial(mage, [enemy]).cast(id);
      trial(enemy, [mage, near]).cast('fireball', mage.id);
      expect(mage.hp).toBe(200);
      expect(near.hp).toBeLessThan(200);
      expect(!!SpellTurning.ward(lookup('crushing_despair'), enemy, mage)).toBe(id === 'invulnerability');
      expect(SpellTurning.ward(lookup('cone_of_cold'), enemy, mage)).toBeUndefined();
      expect(SpellTurning.ward(lookup('dispel_magic'), enemy, mage)).toBeUndefined();
    }
  });
  it('shows the blocked spell before committing and leaves the other target available', () => {
    const mage = adept(['magic_missile']), enemy = foe(), exposed = foe('other');
    enemy.statuses.push({ id: 'shield_disk', remaining: 3 });
    const fight = new Battle({ id: 'shield', combatants: [mage, enemy, exposed], abilities: Content.abilities }, 'ward');
    const row = CombatModel.build(fight).abilities.find(a => a.id === 'magic_missile')!;
    const protectedOne = row.targets.find(t => t.id === enemy.id)!;
    expect(protectedOne.against).toBe('blocked by Shield');
    expect(protectedOne.harm).toBeUndefined();
    expect(row.targets.find(t => t.id === exposed.id)!.harm).toBeDefined();
  });
  it('spends the missile ward only on damage prevented from mundane shots', () => {
    const mage = adept(['protection_from_arrows'], 3), enemy = foe();
    const { cast, context } = trial(mage, [enemy]);
    cast('protection_from_arrows');
    const hit = (tags: string[]) =>
      Effects.damage(mage, { type: 'piercing', amount: 15, tags, triggers: false }, { ...context, actor: enemy });
    const tags = Fighting.tags({ ...enemy.equipment.weapon, missile: true });
    expect([hit([]), hit([...tags, 'magic']), hit(tags)]).toEqual([15, 15, 5]);
    expect(holds(mage, 'arrow_ward')?.amount).toBe(20);
    expect([hit(tags), hit(tags), hit(tags)]).toEqual([5, 5, 15]);
  });
  it('spends only the better ward against a missile', () => {
    const mage = adept(['protection_from_arrows', 'stoneskin'], 9), enemy = foe();
    const { cast, context } = trial(mage, [enemy]);
    cast('protection_from_arrows');
    holds(mage, 'arrow_ward')!.amount = 3;
    cast('stoneskin');
    const old = holds(mage, 'stoneskin')!.amount!;
    Effects.damage(mage, { type: 'piercing', amount: 9, tags: ['missile'] }, { ...context, actor: enemy });
    expect(holds(mage, 'arrow_ward')?.amount).toBe(3);
    expect(holds(mage, 'stoneskin')?.amount).toBe(old - 9);
  });
  it('disjoins live spells in the burst while leaving injuries in place', () => {
    const mage = adept(['mages_disjunction']), enemy = foe();
    enemy.statuses.push({ id: 'greater_globe', remaining: 8, dispellable: true },
      { id: 'flickering', remaining: 2, dispellable: true }, { id: 'srd_fatigued', remaining: 5 });
    trial(mage, [enemy]).cast('mages_disjunction', enemy.id);
    expect(enemy.statuses.map(s => s.id)).toEqual(['srd_fatigued']);
  });
  it('gives each circle and the sphere to companions in the chosen rank', () => {
    for (const [id, status] of [['magic_circle_evil', 'warded_from_evil'], ['magic_circle_good', 'warded_from_good'],
      ['magic_circle_law', 'warded_from_law'], ['magic_circle_chaos_arcane', 'warded_from_chaos'],
      ['invisibility_sphere', 'invisible']] as const) {
      const mage = adept([id]), near = ally(), enemy = foe();
      trial(mage, [near, enemy]).cast(id, near.id);
      expect(holds(near, status)).toBeDefined();
      expect(holds(mage, status)).toBeDefined();
      expect(holds(enemy, status)).toBeUndefined();
    }
  });
  it('changes size in both directions and cancels an opposite spell', () => {
    const mage = adept(['reduce_person', 'enlarge_person_mass', 'reduce_person_mass']), near = ally();
    const { cast } = trial(mage, [near]);
    cast('reduce_person');
    expect(Effects.scores(mage).dexterity).toBe(92);
    cast('enlarge_person_mass');
    expect(Effects.scores(mage).dexterity).toBe(90);
    expect(holds(near, 'grown_tall')).toBeDefined();
    cast('reduce_person_mass');
    expect(Effects.scores(mage).dexterity).toBe(92);
    expect(near.statuses).toHaveLength(0);
  });
  it('uses the wizard slots for the borrowed blessings, curse and draining touch', () => {
    for (const [id, status] of [['bulls_strength_arcane', 'strengthened'], ['eagles_splendor_arcane', 'srd_splendid'],
      ['owls_wisdom_arcane', 'srd_wise'], ['resist_fire_arcane', 'fire_resistant']] as const) {
      const mage = adept([id]);
      trial(mage, []).cast(id);
      expect(holds(mage, status)).toBeDefined();
      expect(mage.slots![1]).toBe(1);
    }
    const mage = adept(['curse_arcane', 'life_drain_arcane']), enemy = foe();
    const { cast } = trial(mage, [enemy]);
    mage.strength = 90;
    cast('curse_arcane', enemy.id);
    expect(holds(enemy, 'cursed')).toBeDefined();
    cast('life_drain_arcane', enemy.id);
    expect(enemy.hp).toBeLessThan(300);
    const friend = { ...adept(['remove_curse']), id: 'friend', team: enemy.team };
    trial(friend, [enemy]).cast('remove_curse', enemy.id);
    expect(holds(enemy, 'cursed')).toBeUndefined();
  });
});

describe('arcane conditions', () => {
  it('wearies on a saving throw and exhausts even a hardy foe already fatigued', () => {
    const mage = adept(['touch_of_fatigue', 'ray_of_exhaustion']), enemy = foe(), hardy = foe('hardy', 1, 120);
    const { cast } = trial(mage, [enemy, hardy]);
    mage.strength = 90;
    cast('touch_of_fatigue', enemy.id);
    expect(holds(enemy, 'srd_fatigued')?.remaining).toBe(17);
    cast('ray_of_exhaustion', hardy.id);
    expect(holds(hardy, 'srd_fatigued')?.remaining).toBe(170);
    cast('ray_of_exhaustion', hardy.id);
    expect(holds(hardy, 'srd_fatigued')).toBeUndefined();
    expect(holds(hardy, 'exhausted')?.remaining).toBe(170);
  });
  it('scares one foe per three levels and shakes a successful witness for just one round', () => {
    const mage = adept(['scare'], 6), first = foe(), brave = foe('brave', 120), last = foe('last');
    const big = { ...foe('big'), level: 6 };
    trial(mage, [big, first, last, brave]).cast('scare', brave.id);
    expect(holds(brave, 'srd_shaken')?.remaining).toBe(1);
    expect(holds(first, 'fear')?.remaining).toBe(6);
    expect([big.statuses, last.statuses]).toEqual([[], []]);
  });
  it('halts three undead until struck, and commands just the chosen one', () => {
    const mage = adept(['halt_undead', 'command_undead']), living = foe();
    const [one, two, three, four] = [dead('a'), dead('b'), dead('c'), dead('d')] as const;
    const { cast, context } = trial(mage, [living, one, two, three, four]);
    cast('halt_undead', four.id);
    expect([one, two, three, four, living].map(f => !!holds(f, 'halted_dead'))).toEqual([true, true, false, true, false]);
    Effects.damage(one, { type: 'true', amount: 4 }, context);
    expect(holds(one, 'halted_dead')).toBeUndefined();
    cast('command_undead', three.id);
    expect(holds(three, 'charmed')).toBeDefined();
    expect(holds(four, 'halted_dead')).toBeDefined();
  });
  it('checks the creature kind and eight Hit Dice ceiling of both circles of death', () => {
    for (const id of ['circle_of_death', 'undeath_to_death']) {
      const mage = adept([id]), living = foe(), undead = dead('dead'), large = { ...foe('big'), level: 9 };
      trial(mage, [living, large, undead]).cast(id, id === 'circle_of_death' ? living.id : undead.id);
      expect(large.hp).toBe(300);
      expect([living.hp, undead.hp]).toEqual(id === 'circle_of_death' ? [0, 300] : [300, 0]);
    }
  });
  it('takes the actions of a laughing enemy', () => {
    const mage = adept(['hideous_laughter']), other = foe();
    trial(mage, [other]).cast('hideous_laughter', other.id);
    expect(holds(other, 'laughing')?.remaining).toBe(17);
    expect(Effects.modifiers(other).noActions).toBe(true);
  });
  it('rolls one penalty for three scores, sets two to one on Feeblemind and lets Heal restore them', () => {
    const mage = adept(['touch_of_idiocy', 'feeblemind']), enemy = { ...foe(), intelligence: 19, charisma: 16 };
    mage.strength = 90;
    const { cast } = trial(mage, [enemy]);
    cast('touch_of_idiocy', enemy.id);
    const loss = holds(enemy, 'witless')!.amount!;
    expect(loss).toBeGreaterThanOrEqual(1);
    expect(loss).toBeLessThanOrEqual(6);
    expect(Effects.scores(enemy)).toMatchObject({ intelligence: 19 - loss, charisma: 16 - loss, wisdom: 1 });
    cast('feeblemind', enemy.id);
    expect(Effects.scores(enemy)).toMatchObject({ intelligence: 1, charisma: 1 });
    expect(Effects.modifiers(enemy).noSpellcasting).toBe(true);
    const priest = { ...adept(['heal']), id: 'priest', team: enemy.team, classId: 'cleric' };
    trial(priest, [enemy]).cast('heal', enemy.id);
    expect(holds(enemy, 'broken_mind')).toBeUndefined();
    expect(Effects.scores(enemy).intelligence).toBeGreaterThan(1);
  });
  it('carries the two long self spells on the expedition clock', () => {
    const mage = adept(['overland_flight', 'see_invisibility'], 10), { cast } = trial(mage, []);
    cast('overland_flight');
    cast('see_invisibility');
    expect(holds(mage, 'flight')).toMatchObject({ clock: 'world-time', remaining: 60 });
    expect(holds(mage, 'lesser_sight')).toMatchObject({ clock: 'world-time', remaining: 10 });
  });
  it('strips concealment on a successful save and blinds a second foe', () => {
    const mage = adept(['glitterdust']), first = foe('first', 100), other = foe();
    first.statuses.push({ id: 'greater_invisible', remaining: 10 });
    trial(mage, [first, other]).cast('glitterdust', first.id);
    expect(first.statuses).toHaveLength(0);
    expect(holds(other, 'blinded')?.remaining).toBe(17);
  });
  it('risks the blinking caster’s own blows and subtracts damage for despair', () => {
    const mage = adept(['blink', 'crushing_despair']), victim = foe();
    const { cast } = trial(mage, [victim]);
    cast('blink');
    const a = Effects.combatant(mage), b = Effects.combatant(victim);
    expect([Fighting.concealment(a, b), Fighting.concealment(b, a)]).toEqual([20, 50]);
    cast('crushing_despair', victim.id);
    const hurt = Fighting.weaponDamage(Effects.combatant(victim), 8, false);
    expect(hurt.amount).toBe(Fighting.weaponDamage(b, 8, false).amount - 2);
  });
  it('trades casting for muscle and fortitude', () => {
    const mage = adept(['transformation']), before = Effects.scores(mage);
    trial(mage, []).cast('transformation');
    expect(Effects.scores(mage).strength).toBe(before.strength + 4);
    expect(Effects.modifiers(mage)).toMatchObject({ hide: 4, noSpellcasting: true, saves: { fortitude: 5 } });
  });
  it('protects a quarter as many creatures as caster levels and only against spell saves', () => {
    const mage = adept(['protection_from_spells'], 16);
    const friends = Array.from({ length: 5 }, (_, i) => ({ ...ally(), id: String(i) }));
    const { cast, context } = trial(mage, friends);
    cast('protection_from_spells', friends[4]!.id);
    const protectedOnes = context.fighters.filter(f => holds(f, 'spell_shelter'));
    expect(protectedOnes).toHaveLength(4);
    expect(protectedOnes).toContain(friends[4]!);
    expect(StrikeMagic.saveBonus(friends[4]!, context)).toBe(0);
    expect(StrikeMagic.saveBonus(friends[4]!, { ...context, spell: true })).toBe(8);
  });
  it('pushes, pins, strikes or stuns the marked enemy on its turn', () => {
    for (const id of ['forceful_hand', 'grasping_hand', 'mages_sword', 'clenched_fist']) {
      const mage = adept([id]), victim = { ...foe(), strength: 1 }, other = foe('other');
      const { cast, context } = trial(mage, [victim, other], 'gauntlet');
      cast(id, victim.id);
      expect(victim.hp).toBe(300);
      Effects.turnEnd(victim, context);
      expect(other.hp).toBe(300);
      if (id === 'forceful_hand') { expect(Positions.zone(victim, context.fighters)).toBe('goblins'); }
      if (id === 'grasping_hand') { expect(holds(victim, 'held_fast')).toBeDefined(); }
      if (id === 'mages_sword') {
        expect(300 - victim.hp).toBeGreaterThanOrEqual(7);
        expect(300 - victim.hp).toBeLessThanOrEqual(54);
      }
      if (id === 'clenched_fist') {
        expect(victim.hp).toBeLessThan(300);
        expect(Effects.modifiers(victim).noActions).toBe(true);
      }
    }
  });
});

describe('spells across a rank', () => {
  it('grows a wolf and keeps the limits on willing animals and raging companions separate', () => {
    const mage = adept(['animal_growth', 'rage'], 9), wolf = content.creature('wolf', 'wolf', 'fighters', 1);
    const { cast } = trial(mage, [wolf, ally()]), before = Effects.scores(wolf);
    cast('animal_growth', wolf.id);
    expect(Effects.scores(wolf).strength).toBe(before.strength + 8);
    expect(Effects.modifiers(wolf).reduces).toMatchObject({ amount: 10, unless: ['magic'] });
    expect(holds(mage, 'animal_growth')).toBeUndefined();
    cast('rage', wolf.id);
    expect(Effects.scores(wolf).strength).toBe(before.strength + 10);
    expect(holds(wolf, 'battle_rage')?.remaining).toBe(9);
    expect(holds(mage, 'battle_rage')).toBeUndefined();
  });
  it('takes the lightest first for both patterns and releases each victim separately', () => {
    for (const id of ['hypnotic_pattern', 'rainbow_pattern']) {
      const mage = adept([id], 8), heavy = { ...foe('heavy'), level: 24 }, small = foe(), next = foe('next');
      const { cast, context } = trial(mage, [heavy, small, next]);
      cast(id, small.id);
      expect(heavy.statuses).toHaveLength(0);
      expect(holds(small, 'fascinated')?.remaining).toBe(id === 'hypnotic_pattern' ? 2 : 8);
      Effects.damage(small, { type: 'true', amount: 3 }, context);
      expect(small.statuses).toHaveLength(0);
      expect(holds(next, 'fascinated')).toBeDefined();
    }
  });
  it('blocks missiles from within and without Solid Fog', () => {
    const mage = adept(['solid_fog']), victim = foe();
    trial(mage, [victim]).cast('solid_fog', victim.id);
    const inFog = Effects.combatant(victim), outside = Effects.combatant(mage);
    const bow = (a: typeof inFog) => ({ ...a, weapon: { ...a.weapon, missile: true } });
    expect(Fighting.concealment(bow(inFog), outside)).toBe(100);
    expect(Fighting.concealment(bow(outside), inFog)).toBe(100);
    expect(Fighting.concealment(outside, inFog)).toBe(20);
  });
  it('keeps one recovery roll through exposure and checks the creatures that saved again', () => {
    const mage = adept(['stinking_cloud'], 3), victim = foe(), hardy = foe('hardy', 1, 120), bones = dead('bones');
    const { cast, context } = trial(mage, [victim, hardy, bones]);
    const area = context.areas = new SpellAreas();
    cast('stinking_cloud', victim.id);
    const illness = holds(victim, 'sick_from_cloud')!, total = illness.remaining;
    expect(total).toBeGreaterThanOrEqual(3);
    expect(total).toBeLessThanOrEqual(6);
    expect(holds(bones, 'sick_from_cloud')).toBeUndefined();
    expect(holds(hardy, 'sick_from_cloud')).toBeUndefined();
    expect(Effects.modifiers(hardy).concealment).toBe(20);
    const draws = new BattleDraws(context.fighters.map(f => f.id));
    for (const round of [2, 3, 4]) {
      area.renew(context.fighters);
      for (const f of context.fighters) { for (const s of f.statuses) { s.remaining--; } }
      area.advance(context, round, draws, AbilityUse.effectOn);
      expect(illness.remaining).toBe(round === 4 ? total - 1 : total);
    }
    const saves = (id: string) => context.events.filter(e => e.type === 'save' && e.target === id);
    expect([saves(victim.id).length, saves(hardy.id).length]).toEqual([1, 3]);
    expect(area.any).toBe(false);
  });
});

describe('concentration after a burst', () => {
  it('holds the original audience for an action each round and counts down only after release', () => {
    for (const [id, tail] of [['hypnotic_pattern', 2], ['rainbow_pattern', 8]] as const) {
      const mage = { ...adept([id], 8), intelligence: 60 }, victim = foe();
      const tier = lookup(id).spell!.level - 1;
      mage.slots = mage.slots!.map((_, i) => Number(i === tier));
      mage.ready = mage.slots.map(n => n ? [id] : []);
      mage.prepared = structuredClone(mage.ready);
      const b = new Battle({ id, combatants: [mage, victim], abilities: Content.abilities }, 'hall', 100);
      const act = (ability: string) => b.step(b.legalCommands().find(c => c.ability === ability)!);
      const held = () => holds(b.state.combatants.find(f => f.id === victim.id)!, 'fascinated');
      const slots = () => b.state.combatants.find(f => f.id === mage.id)!.slots;
      expect(b.legalCommands().some(c => c.ability === 'maintain_concentration')).toBeFalse();
      expect(act(id).filter(e => e.type === 'save')).toHaveLength(1);
      const cast = held()!.dispelGroup, paid = [...slots()!];
      expect(cast).toBeDefined();
      expect(paid[tier]).toBe(0);
      expect(b.legalCommands().some(c => c.ability === id)).toBeFalse();
      for (let round = 0; round < 3; round++) {
        expect(CombatModel.build(b, undefined, undefined, { quick: true }).abilities.map(a => a.name)).toContain('Maintain Concentration');
        expect(act('maintain_concentration').filter(e => e.type === 'save' || e.type === 'resist')).toEqual([]);
        expect(held()).toMatchObject({ dispelGroup: cast, remaining: tail });
        expect(slots()).toEqual(paid);
      }
      for (let left = tail - 1; left >= 0; left--) {
        act('wait');
        expect(held()?.remaining ?? 0).toBe(left);
        expect(b.legalCommands().some(c => c.ability === 'maintain_concentration')).toBeFalse();
      }
      expect(held()).toBeUndefined();
    }
  });

  it('loses concentration to injury and never borrows another caster’s fascination', () => {
    const id = 'hypnotic_pattern', mage = adept([id]), victim = foe();
    const { cast, context } = trial(mage, [victim]);
    cast(id, victim.id);
    expect(mage.channel?.holding).toBe(holds(victim, 'fascinated')!.dispelGroup);
    const other = { ...adept([id]), id: 'second' };
    trial(other, [victim]).cast(id, victim.id);
    expect(other.channel).toBeUndefined();
    Effects.damage(mage, { type: 'true', amount: 100, triggers: false }, context);
    expect(context.events).toContainEqual(expect.objectContaining({ type: 'check', success: false }));
    expect(mage.channel).toBeUndefined();
    expect(holds(victim, 'fascinated')?.remaining).toBe(2);
  });
});

describe('supplement spells', () => {
  function roll(id: string, face: number, metal = false) {
    const mage = adept([id]), target = foe(), dice = new Expressions('orb');
    target.equipment = { ...target.equipment, armor: { type: metal ? 'metal' : 'leather' } };
    const { context } = trial(mage, [target]);
    dice.number = () => face;
    AbilityUse.perform(lookup(id), target.id, dice, context);
    return { target, context, dice };
  }
  it('ties the electric orb rider to a hit, metal armour and a failed save', () => {
    const id = 'orb_of_electricity', miss = roll(id, 1, true), hit = roll(id, 10, true);
    expect(miss.target.hp).toBe(300);
    expect(holds(miss.target, 'entangled')).toBeUndefined();
    expect(hit.target.hp).toBeLessThan(300);
    expect(holds(hit.target, 'entangled')?.remaining).toBe(1);
    const saved = roll(id, 20, true), bare = roll(id, 10);
    for (const { target } of [saved, bare]) {
      expect(target.hp).toBeLessThan(300);
      expect(holds(target, 'entangled')).toBeUndefined();
    }
  });
  it('casts all eleven orbs with a single ranged touch apiece', () => {
    const ids = Content.abilities.map(a => a.id).filter(id => id.startsWith('orb_of_'));
    expect(ids).toHaveLength(11);
    expect(lookup('electric_orb_lesser')).toBe(lookup('orb_of_electricity_lesser'));
    expect(lookup('electric_orb')).toBe(lookup('orb_of_electricity'));
    for (const id of ids) {
      const { target, context } = roll(id, 10);
      expect(target.hp).toBeLessThan(300);
      expect(context.events.filter(e => e.type === 'attack' && e.touch === 'ranged')).toHaveLength(1);
    }
  });
  it('lets True Seeing pierce Superior Invisibility while See Invisibility fails', () => {
    const mage = adept(['superior_invisibility']), eye = { ...adept(['see_invisibility', 'true_sight']), id: 'eye', team: 'goblins' as const };
    trial(mage, [eye]).cast('superior_invisibility');
    const { cast } = trial(eye, [mage]);
    cast('see_invisibility', eye.id);
    expect(Targeting.candidates('enemy', eye, [eye, mage])).toHaveLength(0);
    cast('true_sight', eye.id);
    expect(Targeting.candidates('enemy', eye, [eye, mage])).toEqual([mage]);
  });
  it('freezes on a failed save and deals cold damage on success', () => {
    const failed = roll('frostfell', 1), saved = roll('frostfell', 20);
    expect(holds(failed.target, 'frozen_solid')).toBeDefined();
    expect(failed.target.hp).toBe(300);
    expect(holds(saved.target, 'frozen_solid')).toBeUndefined();
    expect(saved.target.hp).toBeLessThan(300);
  });
  it('rolls a fresh touch for the sphere on each pursuit', () => {
    const { context, target, dice } = roll('sphere_of_ultimate_destruction', 1);
    context.expressions = dice;
    StrikeMagic.pursue(target, context);
    expect(target.hp).toBe(300);
    dice.number = () => 10;
    StrikeMagic.pursue(target, context);
    expect(target.hp).toBeLessThan(300);
    expect(context.events.filter(e => e.type === 'attack')).toHaveLength(2);
  });
  it('calls the first wave of the army', () => {
    const mage = adept(['abyssal_army']), { cast, context } = trial(mage, [foe()]);
    cast('abyssal_army');
    for (const ally of context.fighters.filter(f => f.summoner === mage.id)) {
      expect(ally).toMatchObject({ raceId: 'fiend/dretch', level: 2 });
    }
    expect(context.fighters.filter(f => f.summoner === mage.id)).toHaveLength(context.fighters.length - 2);
    expect(context.fighters.length).toBeGreaterThanOrEqual(4);
  });
  it('blinds only low Hit Dice foes caught in the deluge', () => {
    const low = foe(), high = { ...foe('high'), level: 9 };
    trial(adept(['prismatic_deluge']), [low, high]).cast('prismatic_deluge', low.id);
    expect(holds(low, 'blinded')).toBeDefined();
    expect(holds(high, 'blinded')).toBeUndefined();
  });
});

describe('wizard field spells and enchantments', () => {
  it('gives a disguise a watch clock and covers only the allotted companions', () => {
    const mage = adept(['disguise_self', 'seeming'], 9);
    const party = Array.from({ length: 5 }, (_, i) => ({ ...ally(), id: 'friend' + i }));
    const { cast } = trial(mage, party);
    cast('disguise_self');
    expect(holds(mage, 'veiled_face')).toMatchObject({ clock: 'world-time', remaining: 9 });
    party[4]!.statuses.push({ id: 'resistant_to_spells', remaining: 10, amount: 90 });
    cast('seeming', party[4]!.id);
    expect(holds(party[4]!, 'veiled_face')?.remaining).toBe(72);
    expect([mage, ...party].filter(f => holds(f, 'veiled_face')?.remaining === 72)).toHaveLength(4);
  });
  it('hypnotises the weakest living foes within one roll of Hit Dice', () => {
    const weak = foe(), high = { ...foe('giant'), level: 10 }, bone = dead('bone');
    trial(adept(['hypnotism']), [bone, high, weak]).cast('hypnotism', weak.id);
    expect(holds(weak, 'fascinated')?.remaining).toBeGreaterThanOrEqual(2);
    expect(holds(weak, 'fascinated')?.remaining).toBeLessThanOrEqual(8);
    expect(holds(high, 'fascinated')).toBeUndefined();
    expect(holds(bone, 'fascinated')).toBeUndefined();
  });
  it('calls one horse for the correct service at each tier', () => {
    for (const [id, rounds] of [['mount', 6000], ['phantom_steed', 3000]] as const) {
      const mage = adept([id], 5), { cast, context } = trial(mage, [foe()]);
      cast(id);
      expect(context.fighters.filter(f => f.summoner === mage.id)).toMatchObject([
        { raceId: 'horse/light_horse', summonedRounds: rounds }]);
    }
  });
});

it('blights only a plant body and allows a Fortitude save for half', () => {
  const tree = foe('tree'), human = foe();
  tree.equipment.body = { ...tree.equipment.body, type: 'plant' };
  const mage = { ...adept(['blight']), strength: 90 };
  const { context, cast } = trial(mage, [tree, human]);
  expect(() => cast('blight', human.id)).toThrow('No eligible ability target');
  cast('blight', tree.id);
  expect(context.events.some(e => e.type === 'attack' && e.target === tree.id)).toBeTrue();
  expect(context.events.find(e => e.type === 'save')).toMatchObject({ target: 'tree', difficulty: 21 });
  expect(tree.hp).toBeLessThan(300);
  expect(tree.hp).toBeGreaterThanOrEqual(210);
  expect(human.hp).toBe(300);
});
