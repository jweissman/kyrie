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
const cast = (id: string, school = Canon.abilities[id]!.spell!.school!) => {
  const wizard = trained.get(school)!, slots = [...wizard.slots!];
  const mage = { ...structuredClone(wizard), intelligence: 24, dexterity: 50, hp: 100, maxHp: 900 };
  const ally = { ...warrior, hp: id === 'animate_dead' ? 0 : 200, maxHp: 500,
    statuses: ['burning', 'bleed', 'bleeding', 'drenched', 'charmed', 'dominated']
      .map(status => ({ id: status, remaining: 5 })) };
  const foes = ['one', 'two', 'three', 'four'].map(name => ({ ...warrior, id: name, traits: name === 'four' ? ['undead'] : ['humanoid'], team: 'goblins' as const,
    hp: 500, maxHp: 500 }));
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
    for (const { school, spells } of ladders) {
      const way = Object.values(Canon.traits).find(t => t.spellAccess?.school === school)!;
      const plan = SpellSelection.plan(way);
      for (let level = 0; level <= 9; level++) {
        const id = spells[level] as string;
        expect(Creation.spellbook('arcane', level, school), id).toContain(id);
        if (level === 0) { expect(plan.cantrips).toContain(id); }
        else if (level <= 3) { expect(plan.levels[level - 1]!.restricted).toContain(id); }
      }
    }
  });
  it('casts every rung through a legal command and spends only its own slot', () => {
    for (const { school, spells } of ladders) {
      for (const [level, id] of Object.entries(spells) as [string, string][]) {
        const { events, slots, member } = cast(id, school);
        expect(events.some(e => e.type === 'action' && e.command.ability === id), id).toBe(true);
        expect(member('mage').slots, id).toEqual(slots.map((n, i) => n - Number(i + 1 === Number(level))));
      }
    }
  });
  it('limits Lesser False Life to a short reserve for the caster', () => {
    const { member, held } = cast('borrowed_pulse');
    const pulse = member('mage').statuses.find(s => s.id === 'lesser_false_life');
    expect(pulse?.tempHp).toBeGreaterThanOrEqual(2);
    expect(pulse?.tempHp).toBeLessThanOrEqual(5);
    expect(held('guard')).not.toContain('lesser_false_life');
  });
  it('limits the choir to three different foes', () => {
    const choir = cast('the_iron_choir').events;
    expect(new Set(choir.flatMap(e => e.type === 'damage' && e.damageType === 'sonic' ? [e.target] : [])).size).toBe(3);
  });
  it('carries lore and sound into the field', () => {
    expect(FieldUse.safe('the_readers_margin')).toBe(true);
    expect(FieldUse.looses('glass_chime')).toBe(true);
    expect(FieldUse.looses('jet_of_steam')).toBe(false);
    expect(FieldUse.looses('blast_of_flame')).toBe(true);
  });
});
