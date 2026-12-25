import { describe, expect, it } from 'bun:test';
import { ContentCycles } from '../../scripts/census/cycles';
import { Battle, type Fighter } from '../../src/arena';
import { Content } from '../../src/content';
import { Canon } from '../../src/canon/canon';
import { Advancement } from '../../src/rules/advancement';
import { CombatProjection } from '../../src/combat-projection';
import { ItemCatalog } from '../../src/item-catalog';
import { Creation } from '../../src/rules/creation';
import { SpellSelection } from '../../src/rules/spell-selection';
import { Spellcasting } from '../../src/rules/spellcasting';
import { FieldUse } from '../../src/campaign/field-use';

const book = ContentCycles.file();
const ladders = book.axes.school!.map(school => ({ school, spells: book.cycles[school + '_ladder']!.members }));
const content = new Content('the school of the deep');
const warrior = content.character('warrior', 'guard', 'fighters');
// Start a specialist and spend the spells earned at training, including the ones beyond creation's three levels.
const trained = new Map(ladders.map(({ school, spells }) => {
  const [way] = Object.entries(Canon.traits).find(([, t]) => t.spellAccess?.school === school)!;
  const pupil = content.createCreature(ItemCatalog.canon, 'mage', { raceId: 'human', classId: 'mage', traits: [way] });
  pupil.state.experience = Advancement.threshold(17);
  Advancement.train(pupil, school);
  for (const id of Object.values(spells) as string[]) {
    if (Spellcasting.levelOf(id) && !Spellcasting.known(pupil).includes(id)) { Advancement.learn(pupil, id); }
  }
  return [school, CombatProjection.fighter(ItemCatalog.canon, pupil, 'fighters')];
}));
const cast = (id: string, fortitude = 10, wisdom = 10) => {
  const wizard = trained.get(Canon.abilities[id]!.spell!.school!)!, slots = [...wizard.slots!];
  const mage = { ...structuredClone(wizard), intelligence: 24, dexterity: 50, hp: 100, maxHp: 900 };
  const ally = { ...warrior, hp: id === 'the_last_office' ? 0 : 500, maxHp: 500,
    statuses: ['burning', 'bleed', 'bleeding', 'drenched', 'charmed', 'dominated']
      .map(status => ({ id: status, remaining: 5 })) };
  const foes = ['one', 'two', 'three', 'four'].map(name => ({ ...warrior, id: name, team: 'goblins' as const,
    constitution: fortitude, wisdom, hp: 500, maxHp: 500 }));
  const b = new Battle({ id, combatants: [mage, ally, ...foes], abilities: Content.abilities }, id, 50);
  for (let i = 0; i < 12 && b.state.actor !== mage.id; i++) { b.step(b.chosen()); }
  const options = b.legalCommands().filter(x => x.ability === id);
  expect(options.length, id).toBeGreaterThan(0);
  const events = b.step(options.find(x => x.target === ally.id) ?? options[0]!);
  const fighters = b.state.combatants;
  const member = (name: string): Fighter => fighters.find(f => f.id === name)!;
  const held = (name: string) => member(name).statuses.map(s => s.id);
  return { events, fighters, held, member, slots };
};

describe('eight arcane schools in the dungeon', () => {
  it('offers each school its own ten spells from cantrip to ninth level', () => {
    expect(ladders).toHaveLength(8);
    const seen = new Set<string>();
    for (const { school, spells } of ladders) {
      const way = Object.values(Canon.traits).find(t => t.spellAccess?.school === school)!;
      const plan = SpellSelection.plan(way);
      for (let level = 0; level <= 9; level++) {
        const id = spells[level] as string;
        seen.add(id);
        expect(Creation.spellbook('arcane', level, school), id).toContain(id);
        if (level === 0) { expect(plan.cantrips).toContain(id); }
        else if (level <= 3) { expect(plan.levels[level - 1]!.restricted).toContain(id); }
      }
    }
    expect(seen.size).toBe(80);
  });
  it('casts every rung through a legal command and spends only its own slot', () => {
    for (const { spells } of ladders) {
      for (const [level, spell] of Object.entries(spells)) {
        const id = spell as string, { events, member, slots } = cast(id);
        expect(events.some(e => e.type === 'action' && e.command.ability === id), id).toBe(true);
        expect(member('mage').slots, id).toEqual(slots.map((n, i) => n - Number(i + 1 === Number(level))));
      }
    }
  });
  it('halves Ice Spike and prevents freezing with the same Fortitude save', () => {
    const { events, held } = cast('cold_rivet', 100);
    const saves = events.filter(e => e.type === 'save' && e.kind === 'fortitude');
    const hit = events.find(e => e.type === 'damage' && e.damageType === 'cold');
    expect(saves).toHaveLength(1);
    if (hit?.type !== 'damage') { throw new Error('Ice Spike did no harm'); }
    expect(hit.modifiers?.halfSave).toBe(true);
    expect(hit.amount).toBe(Math.floor(hit.rolled / 2));
    expect(held(hit.target)).not.toContain('frozen');
    const failed = cast('cold_rivet', 1);
    expect(failed.held('one')).toContain('frozen');
  });
  it('leaves a foe in control after a successful save against Compel Fealty', () => {
    const { events, held } = cast('surrender_the_crown', 10, 100);
    expect(events.some(e => e.type === 'save' && e.kind === 'charm' && e.success)).toBe(true);
    expect(held('one')).not.toContain('dominated');
    expect(cast('surrender_the_crown', 10, 1).held('one')).toContain('dominated');
  });
  it('limits Lesser False Life to a short reserve for the caster', () => {
    const { member, held } = cast('borrowed_pulse');
    const pulse = member('mage').statuses.find(s => s.id === 'lesser_false_life');
    expect(pulse?.tempHp).toBeGreaterThanOrEqual(2);
    expect(pulse?.tempHp).toBeLessThanOrEqual(5);
    expect(held('guard')).not.toContain('lesser_false_life');
  });
  it('keeps the company behind the fire ward and catches it in the blast', () => {
    const { held, events } = cast('the_furnace_door');
    for (const id of ['mage', 'guard']) {
      expect(held(id)).toContain('fireproof');
      expect(events.some(e => e.type === 'damage' && e.damageType === 'fire' && e.target === id
        && e.modifiers?.resistance === 0.5)).toBe(true);
    }
    expect(held('one')).not.toContain('fireproof');
  });
  it('heals the caster only for the harm left after a successful save against drain', () => {
    const { events, member, held } = cast('grave_tithe', 100);
    const hits = events.filter(e => e.type === 'damage' && e.damageType === 'necrotic');
    expect(hits).toHaveLength(4);
    let total = 0;
    for (const hit of hits) {
      if (hit.type !== 'damage') { throw new Error('Expected a drain'); }
      expect(hit.modifiers?.halfSave).toBe(true);
      expect(hit.amount).toBe(Math.floor(hit.rolled / 2));
      total += hit.amount;
    }
    expect(member('mage').hp).toBe(100 + total);
    expect(held('mage')).toContain('silence');
  });
  it('calls a regiment, raises the dead and limits the choir to three different foes', () => {
    const calls = cast('the_glass_regiment').fighters.filter(f => f.summoner === 'mage');
    expect(calls.map(f => [f.level, f.team])).toEqual(Array(3).fill([10, 'fighters']));
    const risen = cast('the_last_office').member('guard');
    expect(risen.hp).toBe(425);
    expect(risen.traits).toContain('undead');
    const choir = cast('the_iron_choir').events;
    expect(new Set(choir.flatMap(e => e.type === 'damage' && e.damageType === 'sonic' ? [e.target] : [])).size).toBe(3);
  });
  it('carries remedies, lore, sound and a false stair into the field', () => {
    expect(FieldUse.safe('copper_clot')).toBe(true);
    expect(FieldUse.safe('the_readers_margin')).toBe(true);
    expect(FieldUse.looses('glass_chime')).toBe(true);
    expect(FieldUse.hostile('crooked_stair')).toBe(true);
    const treated = cast('copper_clot').held('guard');
    expect(treated).not.toContain('bleeding');
    expect(treated).not.toContain('bleed');
    expect(cast('bucket_of_rain').held('guard')).not.toContain('burning');
    expect(cast('the_unbinding_knot').held('guard')).not.toContain('dominated');
  });
});
