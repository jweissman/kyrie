import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { CombatProjection } from '../../src/combat-projection';
import { CombatModel } from '../../src/ui/combat-model';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import { FightHand } from '../../src/frame/fight-hand';

// A mage of a level with one spell of many ways ready, a friend beside them, and the turn theirs.
const spells = (spell: string, level: number) => {
  const content = new Content('forms'), made = (id: string, classId: string) => CombatProjection.fighter(ItemCatalog.canon,
    content.createCreature(ItemCatalog.canon, id, { raceId: 'human', classId, level }), 'fighters');
  const mage = made('mage', 'mage'), tier = Content.ability(spell)!.spell!.level;
  mage.abilities = ['melee', spell]; mage.prepared![tier - 1]![0] = spell; mage.ready![tier - 1]![0] = spell;
  const wolf = { ...content.creature('wolf', 'wolf', 'goblins'), hp: 200, maxHp: 200 };
  const combatants = [mage, made('friend', 'warrior'), wolf];
  const battle = new Battle({ id: 'forms', combatants, abilities: Content.abilities }, 'forms');
  for (let i = 0; i < 20 && battle.state.actor !== 'mage'; i++) { battle.step(battle.chosen()); }
  expect(battle.state.actor).toBe('mage');
  const sections = ChoiceList.combat(CombatModel.build(battle));
  const legal = new Set(battle.legalCommands().map(c => c.ability));
  return { legal, rows: FightHand.moves(sections, [], 'spells') };
};
const named = (rows: Choice[], id: string) => rows.filter(r => r.id.includes(id));
describe('a spell with several ways to cast it', () => {
  it('is one row, which asks who answers a summons: every one that may, each cast by its own command', () => {
    const { rows, legal } = spells('summon_monster_v', 11), [row, ...others] = named(rows, 'summon_monster_v');
    expect([row!.id, row!.label, others.length]).toEqual(['spell:summon_monster_v', 'Summon Monster V', 0]);
    const ways = FightHand.whom(row!), may = [...legal].filter(id => id.startsWith('summon_monster_v'));
    expect(may.length).toBeGreaterThan(20);
    expect(ways.map(w => w.command!.split('>')[0]!).sort()).toEqual(may.sort());
    expect(ways.map(w => w.label)).toContain('Brown bear');
    expect(new Set(ways.map(w => w.label)).size).toBe(ways.length);
    expect(ways.every(w => !w.label.includes('Summon Monster') && w.alone!.startsWith('Summon Monster V'))).toBe(true);
    // And the hand asks them four at a time.
    expect(FightHand.aimed(row!).every(p => p.rows.length <= FightHand.room)).toBe(true);
  });
  it('asks the body and whom it is put on together', () => {
    const [row, ...others] = named(spells('polymorph', 11).rows, 'polymorph');
    expect([row!.label, others.length]).toEqual(['Polymorph', 0]);
    const ways = FightHand.whom(row!);
    expect(ways.length).toBeGreaterThan(3);
    expect(new Set(ways.map(w => w.command)).size).toBe(ways.length);
    expect(ways.every(w => /^\w+: \S/.test(w.label))).toBe(true);
  });
});
