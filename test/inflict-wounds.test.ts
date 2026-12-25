import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Content } from '../src/content';
import { KindDefenses } from '../src/kind-defenses';
import { MechanicsText } from '../src/presentation/mechanics-text';
import { CombatModel } from '../src/ui/combat-model';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import type { Fighter } from '../src/model';
import { Amounts } from '../src/rules/amounts';
import { Creation } from '../src/rules/creation';

const content = new Content('negative energy');
const grades = ['minor', 'light', 'moderate', 'serious', 'critical'];
const family = [...grades, ...grades.slice(1)].map((grade, level) => ({
  id: 'inflict_' + grade + '_wounds' + (level > 4 ? '_mass' : ''), level, dice: grades.indexOf(grade) }));
const foe = (id = 'foe', wisdom = 1): Fighter => ({ ...content.character('warrior', id, 'goblins'),
  hp: 200, maxHp: 200, wisdom, dexterity: 1, level: 1 });
const dead = (team: Fighter['team'] = 'fighters'): Fighter => ({ ...content.character('warrior', 'risen', team),
  hp: 10, maxHp: 200, traits: ['undead'] });
const battle = (level: number, others: Fighter[], seed = 'temple', strength = 50) => {
  const { id } = family[level]!, slots = Array.from({ length: level }, (_, n) => Number(n === level - 1));
  const caster: Fighter = { ...content.character('cleric', 'priest', 'fighters'), level: Math.max(1, 2 * level - 1),
    strength, dexterity: 100, wisdom: 20, hp: 300, maxHp: 300, abilities: [id], slots: [...slots], maxSlots: slots,
    prepared: slots.map(n => n ? [id] : []), ready: slots.map(n => n ? [id] : []) };
  const b = new Battle({ id, combatants: [caster, ...others], abilities: Content.abilities }, seed, 100);
  for (let n = 0; n < 20 && b.state.actor !== 'priest'; n++) { b.step(b.chosen()); }
  const commands = b.legalCommands().filter(c => c.ability === id);
  const cast = (target: string) => {
    const aim = commands.find(c => c.target === target);
    expect(aim, id).toBeDefined();
    const events = b.step(aim!);
    expect(b.state.combatants.find(f => f.id === 'priest')!.slots, id).toEqual(slots.map(() => 0));
    return events;
  };
  return { b, cast, commands };
};

describe('Inflict Wounds', () => {
  it('offers the nine Death spells at their cleric levels with the SRD dice and caster level caps', () => {
    for (const { id, level, dice } of family) {
      expect(Creation.spellbook('divine', level, 'death')).toContain(id);
      const row = SpellFidelity.row(id, id.replaceAll('_', '-'));
      expect(row.grades, id).toEqual({ structural: 'pass', resolution: 'pass', identity: 'proved' });
      const [harm, cure] = Content.ability(id)!.effects;
      if (harm?.kind !== 'damage' || cure?.kind !== 'heal') { throw new Error(id); }
      expect(cure.amount).toEqual(harm.amount);
      for (const castingLevel of [1, 7, 20, 50]) {
        expect(Amounts.mean(harm.amount, { castingLevel }), id)
          .toBe(level ? dice * 4.5 + Math.min(castingLevel, level * 5) : 1);
      }
    }
  });
  it('touches a living foe before its Will save and mends a risen ally without attacking', () => {
    for (const { id, level } of family.slice(0, 5)) {
      const { commands, cast } = battle(level, [foe('foe', 100), dead()]);
      expect(commands.map(c => c.target).sort()).toEqual(['foe', 'risen']);
      const events = cast('foe');
      expect(events.filter(e => e.type === 'attack' && e.touch === 'melee' && e.success), id).toHaveLength(1);
      expect(events.find(e => e.type === 'save')).toMatchObject({ kind: 'will', difficulty: 15 + level, success: true });
      const hit = events.find(e => e.type === 'damage');
      if (!level) { expect(hit).toBeUndefined(); }
      else {
        if (hit?.type !== 'damage') { throw new Error(id); }
        expect(hit.damageType).toBe('necrotic');
        expect(hit.amount).toBe(Math.floor(hit.rolled / 2));
      }
      const healed = battle(level, [foe(), dead()]).cast('risen');
      expect(healed.some(e => e.type === 'attack' || e.type === 'damage' || e.type === 'save')).toBe(false);
      expect(healed.flatMap(e => e.type === 'heal' ? [e.target] : [])).toEqual(['risen']);
      expect(battle(level, [dead('goblins')]).commands).toEqual([]);
    }
  });
  it('spends the slot even on a missed touch or a failure to penetrate resistance', () => {
    const dodge = { ...foe(), dexterity: 90 };
    const miss = battle(1, [dodge], 'miss', 1).cast('foe');
    expect(miss.find(e => e.type === 'attack')).toMatchObject({ touch: 'melee', success: false });
    expect(miss.some(e => e.type === 'damage' || e.type === 'save')).toBe(false);
    const balor = content.creature('balor', 'demon', 'goblins', 1);
    const stopped = battle(1, [{ ...balor, dexterity: 1 }], 'resist').cast('demon');
    expect(stopped.find(e => e.type === 'resist')).toMatchObject({ success: false });
    expect(stopped.some(e => e.type === 'damage' || e.type === 'save')).toBe(false);
  });
  it('shows attack odds only for the living foe and names the limit on a mass spell', () => {
    const { b } = battle(1, [foe(), dead()]);
    const aims = CombatModel.build(b).abilities.find(a => a.id === family[1]!.id)!.targets;
    expect(aims.find(a => a.id === 'foe')?.odds).toBeGreaterThan(0);
    expect(aims.find(a => a.id === 'risen')).toEqual(expect.objectContaining({ id: 'risen' }));
    expect(aims.find(a => a.id === 'risen')?.odds).toBeUndefined();
    expect(MechanicsText.gist(Content.ability(family[1]!.id)!)).toContain('or heal an undead ally');
    expect(MechanicsText.gist(Content.ability(family[5]!.id)!)).toContain('one creature per caster level');
  });
  it('can blight a dryad even where her guard turns a plain blow', () => {
    const oak = content.creature('dryad', 'oak', 'goblins', 1);
    const hit = (tags: string[]) => KindDefenses.through(oak, { amount: 7, type: 'slashing', bonus: 0, tags }, false);
    expect(hit([]).amount).toBe(2);
    expect(hit(['cold_iron']).amount).toBe(7);
    const damage = battle(0, [{ ...oak, dexterity: 1, wisdom: 1 }]).cast('oak').find(e => e.type === 'damage');
    expect(damage).toMatchObject({ amount: 1, damageType: 'necrotic' });
  });
  it('mends an undead ally even when all enemies resist or none are living', () => {
    const blocked = content.creature('balor', 'demon', 'goblins', 1);
    for (const enemy of [blocked, { ...dead('goblins'), id: 'skeleton' }]) {
      const events = battle(5, [dead(), enemy], 'ward').cast('priest');
      expect(events.some(e => e.type === 'damage' || e.type === 'save')).toBe(false);
      expect(events.flatMap(e => e.type === 'heal' ? [e.target] : [])).toEqual(['risen']);
    }
  });
  it('shares one mass casting between living foes and undead allies up to the caster level', () => {
    for (const { level } of family.slice(5)) {
      const foes = Array.from({ length: 2 * level }, (_, i) => foe('foe' + i, i % 2 ? 100 : 1));
      const healthy = { ...dead(), id: 'whole', hp: 200 };
      const events = battle(level, [healthy, dead(), ...foes]).cast('priest');
      expect(events.flatMap(e => e.type === 'heal' ? [e.target] : [])).toEqual(['risen']);
      const targets = foes.slice(0, -2).map(f => f.id);
      expect(events.filter(e => e.type === 'save').map(e => e.target)).toEqual(targets);
      expect(events.flatMap(e => e.type === 'damage' ? [e.target] : [])).toEqual(targets);
      expect(events.some(e => e.type === 'attack')).toBe(false);
    }
  });
});
