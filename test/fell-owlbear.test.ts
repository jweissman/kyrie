import { DeepPurposes } from '../src/world/deep/deep-purposes';
import { DeepLayouts } from '../src/world/deep/deep-layout';
import { DeepPlans } from '../src/world/deep/deep-plan';
import { DeepTime } from '../src/world/deep/deep-time';
import { DeepParley } from '../src/world/deep/deep-parley';
import { Summoning } from '../src/summoning';
import { ShakingOff } from '../src/rules/shaking-off';
import { StrikeMagic } from '../src/rules/strike-magic';
import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { CombatProjection } from '../src/combat-projection';
import { Content } from '../src/content';
import { CreatureFidelity } from '../src/cli/srd-creature-fidelity';
import { CreatureSchema, type Creature } from '../src/creature';
import { Effects } from '../src/effects';
import { Fighting } from '../src/rules/fighting';
import { Canon } from '../src/canon/canon';
import { AbilityUse } from '../src/ability-use';
import { AttackRoutine } from '../src/attack-routine';
import { Expressions } from '../src/rules/expressions';
import { StatBlockCheck } from '../src/canon/stat-block-check';
import type { EffectContext } from '../src/effects';

// The fell owlbear by the SRD owlbear's numbers (mission-22/srd-proving-cases.md, case 62): a breed of Orsino's,
// placed where it is warned of and can be gone round or baited (Tallow's scrub, the arcology's foot). Fifty-two hit
// points at any rank; two claws at +9 for 1d6+5 and a bite at +4 for 1d8+2; AC 15 as
// Westernesse 6; saves of +9, +5 and +2; none of Orsino's Maul, Charge, Enrage, Poison Bite, Stomp or wild aspect.
const content = new Content('fell-owlbear');
const kinds = ['fortitude', 'reflex', 'will'];
const sheet = (c: Creature) => {
  const f = CombatProjection.fighter(ItemCatalog.canon, c, 'goblins'), scores = Effects.scores(f) as Record<string, number>;
  return { hp: c.base.maxHp, armour: Fighting.armorClass(Effects.combatant(f)),
    blows: (f.equipment.routine ?? [f.equipment.weapon]).map(w => w.damage.replace(/[+-]\d+$/, '')),
    saves: kinds.map(k => Fighting.statMod(scores[Canon.rules.saveKinds[k]!]!) + f.level + Effects.saveModifier(f, k)),
    abilities: c.base.abilities };
};
describe('the fell owlbear by the SRD\'s numbers', () => {
  it('is the same owlbear at every rank: 52, AC 6, claws 1d6 and bite 1d8, saves +9, +5, +2, nothing of Orsino\'s', () => {
    const ranks = [1, 2, 6].map(level => sheet(content.createCreature(ItemCatalog.canon, `o${level}`, { raceId: 'owlbear/fell', level })));
    expect(ranks[1]).toEqual(ranks[0]!);
    expect(ranks[2]).toEqual(ranks[0]!);
    expect(ranks[0]).toMatchObject({ hp: 52, armour: 6, blows: ['1d6', '1d6', '1d8'], saves: [9, 5, 2] });
    expect(ranks[0]!.abilities.filter(a => ['maul', 'charge', 'enrage', 'poison_bite', 'stomp'].includes(a)))
      .toEqual([]);
  });
  it('defends a grapple with the same Hit Dice at every rank and counts a strength perk', () => {
    const caster = content.character('warrior', 'hero', 'fighters');
    const defense = (foe: typeof caster) => {
      const context: EffectContext = { actor: caster, fighters: [caster, foe], turn: 1, events: [], content,
        abilities: [], retreat: false, location: null, expressions: new Expressions('hold') };
      StrikeMagic.contest({ caster, foe, context }, 14, 'grapple');
      return context.events.find(e => e.type === 'check')!.difficulty;
    };
    const bear = (level: number) => content.creature('owlbear/fell', 'bear', 'goblins', level);
    expect(defense(bear(1))).toBe(defense(bear(9)));
    const rival = { ...content.character('warrior', 'rival', 'goblins'), strength: 15, traits: [] };
    expect(defense({ ...rival, traits: ['ox_shouldered'] })).toBe(defense(rival) + 1);
  });
  it('strikes SRD AC 15 three times in four at any rank, by the roll and its forecast alike', () => {
    for (const level of [1, 2, 5]) {
      const o = Effects.combatant(content.creature('owlbear/fell', `h${level}`, 'goblins', level));
      const mark = { ...o, armorAc: 5, dexterity: 10, modifiers: {}, fixedToHit: undefined };
      expect([level, Fighting.chance(o, mark)]).toEqual([level, 0.75]);
      expect([level, Fighting.attack(o, mark, () => 10).need]).toEqual([level, 6]);
    }
  });
  it('executes each projected strike at its own bonus and restores the primary weapon', () => {
    const melee = Content.abilities.find(a => a.id === 'melee')!;
    for (const level of [1, 5]) {
      const actor = content.creature('owlbear/fell', `o${level}`, 'goblins', level);
      const target = { ...content.character('warrior', 'mark', 'fighters'), dexterity: 10, hp: 1000, maxHp: 1000,
        traits: [], statuses: [], equipment: { armorAc: 5, modifiers: {}, hooks: {}, body: null,
          weapon: { id: 'fist', name: 'fist', damage: '1d3', type: 'bludgeoning' } } };
      const routine = actor.equipment.routine!, original = actor.equipment.weapon;
      expect(routine.map(w => [w.attackBonus, w.damageBonus])).toEqual([[9, 5], [9, 5], [4, 2]]);
      expect(routine.map(w => Fighting.weaponDamage({ ...Effects.combatant(actor), weapon: w }, 1, false).amount))
        .toEqual([6, 6, 3]);
      const expressions = new Expressions(`fell-${level}`);
      const ctx: EffectContext = { actor, fighters: [actor, target], turn: 1, events: [], content,
        abilities: [], retreat: false, location: null, expressions };
      AttackRoutine.strike(actor, 'melee', ctx, () => {
        AbilityUse.perform(melee, target.id, expressions, ctx);
        return false;
      });
      // The first claw wins a hold (-4 Dexterity). Armour shreds on the first claw at rank one and the second at five.
      expect(ctx.events.filter(e => e.type === 'check' && e.skill === 'grapple')).toHaveLength(1);
      expect(ctx.fighters[1]!.statuses.map(s => s.id)).toContain('held_fast');
      expect(ctx.fighters[1]!.statuses.map(s => s.id)).toContain('shred');
      expect(ctx.events.flatMap(e => e.type === 'save' && e.kind === 'reflex' ? [e.rolled] : []))
        .toEqual(level === 1 ? [14, 1] : [16, 14]);
      expect(ctx.events.flatMap(e => e.type === 'attack' ? [e.need] : [])).toEqual([6, level === 1 ? 2 : 4, 7]);
      expect(ctx.events.filter(e => e.type === 'action')).toHaveLength(1);
      expect(actor.equipment.weapon).toEqual(original);
    }
  });
  it('rejects incomplete or unbound strike bonuses', () => {
    const valid = { hitDice: '1d8', attacks: ['claws'], strikes: [{ attackBonus: 0, damageBonus: -1 }] };
    expect(StatBlockCheck.refused(valid)).toEqual([]);
    for (const invalid of [{ ...valid, hitDice: undefined }, { ...valid, attacks: [] },
      { ...valid, strikes: [] }, { ...valid, strikes: [{ attackBonus: 1.5, damageBonus: 0 }] },
      { ...valid, strikes: [{ attackBonus: 1, damageBonus: NaN }] }]) {
      expect(StatBlockCheck.refused(invalid)).toContain('strikes want Hit Dice and one pair of whole bonuses for each natural attack');
    }
  });
  it('uses a wielded weapon instead of the natural routine', () => {
    const creature = content.createCreature(ItemCatalog.canon, 'armed', { raceId: 'owlbear/fell', level: 2 });
    creature.state.inventory = [{ id: 'blade', definition: 'longsword', equipped: true }];
    const equipped = CombatProjection.fighter(ItemCatalog.canon, creature, 'goblins').equipment;
    expect(equipped.weapon.id).toBe('longsword');
    expect(equipped.weapon.attackBonus).toBeUndefined();
    expect(equipped.routine).toBeUndefined();
  });
  it('stops a routine when its target falls and restores the primary weapon', () => {
    const actor = content.creature('owlbear/fell', 'o', 'goblins', 2);
    const original = actor.equipment.weapon;
    const used: string[] = [];
    AttackRoutine.strike(actor, 'melee', { events: [] }, () => {
      used.push(actor.equipment.weapon.id);
      return used.length === 2;
    });
    expect(used).toEqual(['claws', 'claws']);
    expect(actor.equipment.weapon).toEqual(original);
  });
  it('contests a hold or trip only on contact and applies the result only on winning', () => {
    for (const [kind, skill, modifier, status] of [
      ['owlbear/fell', 'grapple', 14, 'held_fast'], ['wolf/dire_wolf', 'trip', 11, 'prone'],
      ['wolf/grey', 'trip', 1, 'prone'], ['hyena/striped_hyena', 'trip', 2, 'prone'],
    ] as const) {
      const outcomes = new Set<string>();
      for (let i = 0; i < 120 && outcomes.size < 3; i++) {
        const actor = content.creature(kind, 'animal', 'goblins', 1);
        const target = { ...content.character('warrior', 'hero', 'fighters'), hp: 500, maxHp: 500, level: 8,
          strength: 12, dexterity: 18, traits: [], statuses: [] };
        const expressions = new Expressions('contact-' + i);
        const ctx: EffectContext = { actor, fighters: [actor, target], turn: 1, events: [], content,
          abilities: [], retreat: false, location: null, expressions };
        AbilityUse.perform(Content.abilities.find(a => a.id === 'melee')!, target.id, expressions, ctx);
        const hit = ctx.events.find(e => e.type === 'attack');
        const check = ctx.events.find(e => e.type === 'check' && e.skill === skill);
        expect(!!check).toBe(hit?.success ?? false);
        if (check?.type === 'check') {
          expect(check.modifier).toBe(modifier);
          outcomes.add(check.success ? 'held' : 'escaped');
          const victim = ctx.fighters[1]!;
          expect(victim.statuses.some(s => s.id === status)).toBe(check.success);
          if (check.success && skill === 'grapple') {
            const other = content.character('warrior', 'other', 'fighters');
            other.statuses.push({ id: status, by: actor.id, remaining: 1 });
            ctx.fighters.push(other);
            Effects.damage(actor, { type: 'true', amount: 999 }, { ...ctx, actor: other });
            expect(actor.hp).toBe(0);
            expect(victim.statuses.some(s => s.id === status)).toBeFalse();
            expect(other.statuses.some(s => s.id === status)).toBeTrue();
            expect(ctx.events).toContainEqual(expect.objectContaining({ type: 'expire', target: victim.id, detail: status }));
          }
        } else { outcomes.add('miss'); }
      }
      expect(outcomes.size, kind).toBe(3);
    }
  });
  it('comes back from a save as it went', () => {
    const o = content.createCreature(ItemCatalog.canon, 'kept', { raceId: 'owlbear/fell', level: 2 });
    const again = JSON.parse(JSON.stringify(o)) as Creature;
    expect(() => CreatureSchema.validate(again, ItemCatalog.canon)).not.toThrow();
    expect(sheet(again)).toEqual(sheet(o));
  });
  it('carries improved grab on the claws alone and loses it with the claws', () => {
    const row = CreatureFidelity.row('owlbear/fell');
    expect(row.grades).toMatchObject({ structural: 'pass', resolution: 'pass' });
    expect(row.specials).toEqual({ verdict: 'exact', ours: 'improved grab', theirs: 'improved grab' });
    const actor = content.creature('owlbear/fell', 'owl', 'goblins', 5);
    const routine = actor.equipment.routine!;
    expect(routine.map(w => w.onHit?.[0]?.kind)).toEqual(['apply', 'apply', undefined]);
    actor.equipment.routine = [routine[2]!];
    expect(CreatureFidelity.row('owlbear/fell', actor).specials.verdict).toBe('differs');
    // Orsino's owlbear, the hive's and the circus's, keeps its own body until those placements are fought.
    expect(CreatureFidelity.row('owlbear').grades.resolution).toBe('fail');
  });
});

describe('a departing grappler', () => {
  it('releases only its own physical holds on flight, expiry, dismissal or replacement', () => {
    for (const way of ['flight', 'expiry', 'dismissal', 'replacement']) {
      const owner = content.character('mage', 'owner', 'goblins');
      const bear = content.creature('owlbear/fell', 'bear', 'goblins');
      const victim = content.character('warrior', 'victim', 'fighters');
      const ctx: EffectContext = { fighters: [owner, bear, victim], turn: 1, events: [], content,
        abilities: [], retreat: false, location: null };
      victim.statuses.push({ id: 'held_fast', by: bear.id, remaining: 2, grapple: true },
        { id: 'held_fast', by: owner.id, remaining: 1, grapple: true },
        { id: 'held_fast', by: bear.id, remaining: 1 });
      if (way === 'flight') { ShakingOff.depart(bear, ctx); }
      else {
        bear.summoner = owner.id;
        bear.summonedRounds = 0;
        if (way === 'expiry') { Summoning.tick(ctx); }
        if (way === 'dismissal') { Summoning.dismiss(bear, ctx); }
        if (way === 'replacement') {
          for (let i = 0; i < Summoning.limit(owner); i++) {
            ctx.fighters.push({ ...bear, id: 'new' + i });
          }
          Summoning.trim(owner, ctx);
        }
      }
      expect(ctx.fighters.includes(bear), way).toBe(false);
      expect(ShakingOff.depart(bear, ctx)).toBe(false);
      expect(ctx.fighters).toContain(victim);
      expect(victim.statuses).toEqual([{ id: 'held_fast', by: owner.id, remaining: 1, grapple: true },
        { id: 'held_fast', by: bear.id, remaining: 1 }]);
    }
  });
});

describe('armed opponents of a people', () => {
  const catalog = ItemCatalog.canon, guards = ['gnoll_guard', 'kobold_guard', 'ogre_guard'];
  it('keeps the printed strike on the carried weapon through a save and lets it go when disarmed', () => {
    for (const raceId of guards) {
      for (const level of [1, 9]) {
        const made = new Content('guards').createCreature(catalog, 'guard', { raceId, level });
        const guard: Creature = JSON.parse(JSON.stringify(made));
        CreatureSchema.validate(guard, catalog);
        const fight = () => CombatProjection.fighter(catalog, guard, 'goblins');
        const armed = fight(), kit = Canon.creature(raceId).outfit!;
        expect(CreatureFidelity.row(raceId, armed).grades).toMatchObject({ structural: 'pass', resolution: 'pass' });
        const item = guard.state.inventory!.find(i => i.definition === kit.weapon)!;
        expect(armed.equipment.weapon.instance).toBe(item.id);
        expect(Effects.modifiers(armed).darkvision).toBeTrue();
        item.equipped = false;
        expect(fight().equipment.weapon.id).toBe('fist');
        expect(fight().equipment.weapon.attackBonus).toBeUndefined();
        expect(fight().equipment.weapon.damageBonus).toBeUndefined();
        item.equipped = true;
        expect(fight().equipment.weapon).toEqual(armed.equipment.weapon);
        guard.state.inventory = [];
        expect(fight().equipment.armorAc).toBe(0);
      }
    }
  });
  it('puts axe-bearing gnolls into emptied cisterns and singing halls with their offer to bargain', () => {
    for (const art of ['water', 'stone']) {
      const purpose = DeepPurposes.of(art)!, key = 'guards', layout = DeepLayouts.make(purpose, 'site', key);
      const { content, bands } = DeepPlans.of({ purpose, layout, key }, { waves: 1, below: false });
      const gnolls = bands.find(b => b.beyond && b.species === 'gnoll_guard')!;
      expect(gnolls.count).toBe(2);
      const lines = DeepTime.lines(purpose, layout, content, { key }).join('\n');
      expect(lines).toContain('Species gnoll_guard. Variant heavy_handed.');
      expect(lines).toContain(`bargains(${gnolls.id})`);
      expect(lines).toContain('lays down a battleaxe');
      expect(DeepParley.sort(purpose.incomers![0]!)).toBe('folk');
      expect(DeepParley.speaks(purpose.incomers![0]!)).toBeTrue();
    }
  });
});
