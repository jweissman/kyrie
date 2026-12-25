import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/battle';
import { Canon } from '../../src/canon/canon';
import { Content } from '../../src/content';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { ContentCycles } from '../../scripts/census/cycles';

// The great staves hold spells, as the SRD's staves do (the owner, 25 December: "we already have a cycle of staves";
// data/catalog/cycles.json, great_staves): each lets its bearer cast one spell of its school as a spell of their own,
// from their own slots. Borne here by a caster of the other tradition, who could never learn it: a mage for a
// priest's spell, a cleric for a wizard's.
const staves = ContentCycles.file().cycles.great_staves!;
const holding = [...ContentCycles.members(staves).flatMap(([, ids]) => ids), ...Object.keys(staves.beside!)]
  .flatMap(id => Canon.items[id]!.grants?.ability ? [[id, Canon.items[id]!.grants!.ability!] as const] : []);
// A fight of one of a calling with a weapon against a first-level warrior, stepped to the bearer's turn.
const fight = (classId: string, weapon: string) => {
  const content = new Content(`staff:${weapon}`);
  const bearer = content.createCreature(ItemCatalog.canon, 'bearer', { raceId: 'human', classId, level: 7, weapon });
  const foe = content.createCreature(ItemCatalog.canon, 'foe', { raceId: 'human', classId: 'warrior', level: 1 });
  const battle = Battle.encounter(new CreatureStore(ItemCatalog.canon, [bearer, foe]),
    [{ creatureId: bearer.id, team: 'fighters' }, { creatureId: foe.id, team: 'goblins' }],
    { seed: 'held', maxTurns: 40, rehearsed: true });
  while (battle.acting && battle.acting !== bearer.id) { battle.step(battle.chosen()); }
  return { battle, me: () => battle.view.combatants.find(c => c.id === bearer.id)! };
};
const ready = (slots: number[] | undefined) => (slots ?? []).reduce((n, s) => n + s, 0);
describe('a great staff', () => {
  it('holds a spell, each of them: the eight great staves, and neither of Orsino\'s plain ones', () => {
    expect(holding.map(([id]) => id).sort()).toEqual(['staff_of_cinders', 'staff_of_mercy', 'staff_of_power',
      'staff_of_the_anchor', 'staff_of_the_closed_circle', 'staff_of_the_green_flood', 'staff_of_the_long_hour',
      'staff_of_the_necromancer']);
    expect(ContentCycles.problems().filter(p => p.startsWith('great_staves'))).toEqual([]);
  });
  // What is wrong of a staff and the spell it holds, borne by a caster of the other tradition: nothing.
  const wrong = (staff: string, spell: string): string[] => {
    const other = Canon.abilities[spell]!.spell!.tradition === 'divine' ? 'mage' : 'cleric';
    const named = Canon.items[staff]!.name;
    const { battle, me } = fight(other, staff), before = ready(me().slots), out: string[] = [];
    if (me().abilitySources?.[spell]?.name !== named) { out.push(`${staff}: ${spell} is not the staff's`); }
    const cast = battle.legalCommands().find(c => c.ability === spell);
    if (!cast) { return [...out, `${staff}: its bearer cannot cast ${spell}`]; }
    const acted = battle.step(cast).find(e => e.type === 'action');
    if (acted?.type !== 'action' || acted.command.ability !== spell || acted.source?.name !== named) {
      out.push(`${staff}: ${spell} is not cast from the staff`);
    }
    if (ready(me().slots) !== before - 1) { out.push(`${staff}: ${spell} spends no slot of its bearer's`); }
    const without = fight(other, 'quarterstaff');
    if (without.me().abilities.includes(spell) || without.battle.legalCommands().some(c => c.ability === spell)) {
      out.push(`${staff}: one without it casts ${spell}`);
    }
    return out;
  };
  it('lets its bearer cast the spell it holds from their own slots, and one without it cannot, each of the eight',
    () => { expect(holding.flatMap(([staff, spell]) => wrong(staff, spell))).toEqual([]); });
  it('gives its spell to no one without a slot to cast it from: a warrior bears it as a staff', () => {
    const { battle, me } = fight('warrior', 'staff_of_cinders');
    expect(me().abilities).toContain('fireball');
    expect(battle.legalCommands().some(c => c.ability === 'fireball')).toBe(false);
  });
});
