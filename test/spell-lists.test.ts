import { describe, expect, it } from 'bun:test';
import { Canon } from '../src/canon/canon';
import { SpellTurning } from '../src/spell-wards';
import { adept, foe, lookup, trial } from './support/spell-trial';
import { Content } from '../src/content';
import type { CreatureStore } from '../src/creature-store';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { Creation } from '../src/rules/creation';
import { Tiny } from './support/tiny';
import versions from '../data/catalog/spell-versions.json';

const room = [
  'Place p "the taproom" is room.',
  'Person tilda "Tilda" at p { Role "a dealer in skins". Peaceable. }',
  'Entity uneasy: fact "Tilda fears the ring under the bench.".',
  'Initially Assert feels(tilda, uneasy).',
  'Company party "You" of 1 at p.', 'Goal false.',
].join('\n');
const student = async (classId: string, spells: string[]) => {
  const t = await Tiny.start(room, { party: [{ name: 'Aud', raceId: 'human', classId, level: 5 }],
    horizon: ['canon', 'minds', 'belongings'] });
  const lease = (t.campaign as unknown as { creatures: CreatureStore }).creatures.acquire(['t__party_1']);
  try {
    const c = lease.creatures[0]!;
    for (const id of spells) {
      if (![...c.base.abilities, ...c.state.learnedAbilities].includes(id)) { c.state.learnedAbilities.push(id); }
    }
    lease.commit(lease.creatures);
  } finally { lease.release(); }
  return t.perform('wait');
};
const casts = (t: Tiny, action: string) => t.journey.choices().map(c => c.command)
  .filter(c => c.startsWith(action + '('));
const slots = (t: Tiny) => t.campaign.readout.creatures.find(c => c.id === t.campaign.readout.partyIds[0])!
  .state.slots!.reduce((a, b) => a + b, 0);

describe('the same spell on different lists', () => {
  it('uses each list’s level and keeps the spell’s effects and subschool', () => {
    for (const [id, v] of Object.entries(versions)) {
      const master = Content.ability(v.from)!, spell = Content.ability(id)!, line = spell.spell!;
      const srd = SpellFidelity.map[v.from]!;
      expect(SpellFidelity.map[id], id).toBe(srd);
      expect(line.level, id).toBe(SpellFidelity.spells[srd]!.levels[v.list]!);
      expect(line.subschool, id).toBe(master.spell!.subschool);
      expect(line.tradition, id).not.toBe(master.spell!.tradition);
      expect(Creation.spellbook(line.tradition, line.level, line.domain ?? line.school, true), id).toContain(id);
      expect(spell.area, id).toBe(master.area);
      if (line.level === master.spell!.level) { expect(spell.effects, id).toEqual(master.effects); }
    }
    expect(JSON.stringify(Canon.abilities.cone_of_cold_divine!.effects)).toContain('16 + floor');
    expect(JSON.stringify(Canon.abilities.cone_of_cold!.effects)).toContain('15 + floor');
  });
  it('lets either reader uncover a concealed fact once and spends the slot', async () => {
    for (const [calling, spell] of [['mage', 'mind_reading'], ['cleric', 'detect_thoughts_divine']] as const) {
      const t = await student(calling, [spell]);
      expect(casts(t, 'read_thought')).toEqual([]);
      await t.play('Talk to Tilda');
      const before = slots(t), options = casts(t, 'read_thought');
      expect(options).toHaveLength(1);
      await t.perform(options[0]!);
      expect(t.world.test({ kind: 'call', name: 'knows', args: ['party', 't__uneasy'] })).toBe(true);
      expect(slots(t)).toBe(before - 1);
      expect(casts(t, 'read_thought')).toEqual([]);
    }
  });
  it('pays for a berry and a vial and puts each in the company’s pack', async () => {
    const t = await student('cleric', ['goodberry', 'create_poison']);
    const held = (kind: string) => t.world.related('ownedItem').filter(r => t.world.one('itemKind', r.args[0]!) === kind);
    for (const [action, item] of [['make_goodberry', 'goodberry_consumable'], ['make_venom', 'poison_vial']] as const) {
      const before = slots(t), count = held(item).length, options = casts(t, action);
      expect(options).toHaveLength(1);
      await t.perform(options[0]!);
      expect(held(item)).toHaveLength(count + 1);
      expect(slots(t)).toBe(before - 1);
    }
  });
});

describe('named immunities', () => {
  it('blocks one spell per four levels and replaces the earlier ward', () => {
    const mage = { ...adept(['spell_immunity', 'greater_spell_immunity'], 15), classId: 'cleric', wisdom: 22 };
    const enemy = foe(), ward = (id: string) => SpellTurning.ward(lookup(id), enemy, mage);
    const { cast } = trial(mage, [enemy]);
    cast('spell_immunity');
    expect(ward('fireball')).toBe('Spell Immunity');
    expect(ward('magic_missile')).toBe('Spell Immunity');
    expect(ward('scorching_ray')).toBeUndefined();
    cast('greater_spell_immunity');
    expect(ward('fireball')).toBeUndefined();
    expect(ward('horrid_wilting')).toBe('Greater Spell Immunity');
    expect(ward('polar_ray')).toBeUndefined();
    expect(ward('acid_arrow')).toBeUndefined();
    expect(mage.statuses).toMatchObject([{ id: 'greater_spell_immunity', amount: 3, remaining: 1500 }]);
    const foeMage = { ...adept(['disintegrate']), id: 'opponent', team: enemy.team };
    const fight = trial(foeMage, [mage]);
    fight.cast('disintegrate', mage.id);
    expect(fight.context.events).toContainEqual(expect.objectContaining({ type: 'intercept',
      ward: 'Greater Spell Immunity' }));
    expect(mage.hp).toBe(200);
  });
});
