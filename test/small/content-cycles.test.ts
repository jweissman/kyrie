import { describe, expect, it } from 'bun:test';
import { ContentCycles, type CyclesFile } from '../../scripts/census/cycles';

import { GenerationImplements } from '../../scripts/generation-implements';
import { Canon } from '../../src/canon/canon';
import { LootTables } from '../../src/canon/loot-tables';
// The cycles' map (data/catalog/cycles.json; the owner, 25 December: "a cycle of cycles"), held to the catalog: every
// member is a thing of the catalog standing where the catalog puts it, every value of an axis without one is said to
// be a gap or an exclusion, and so is every empty cell of the grid of kind by axis. The instrument is
// scripts/census/cycles.ts.
describe('the cycles\' map', () => {
  const changed = (change: (file: CyclesFile) => void) => {
    const file = structuredClone(ContentCycles.file());
    change(file);
    return ContentCycles.problems(file);
  };
  it('names only what the catalog has, where the catalog puts it, and says of every hole what it is', () => {
    expect(ContentCycles.problems()).toEqual([]);
  });
  it('refuses a member the catalog puts elsewhere on the axis', () => {
    const swapped = { cold: 'red_lineage', fire: 'white_lineage' };
    expect(changed(f => { Object.assign(f.cycles.dragon_lineages!.members, swapped); }))
      .toEqual(['dragon_lineages: white_lineage stands at fire, and the catalog puts it at cold',
        'dragon_lineages: red_lineage stands at cold, and the catalog puts it at fire']);
    expect(changed(f => { Object.assign(f.cycles.protection_rings!.members,
      { lesser: 'ring_of_major_protection', greater: 'ring_of_minor_protection' }); }))
      .toEqual(['protection_rings: its grades do not rise in worth']);
  });
  it('refuses a thing that is not the catalog\'s, an empty value left unsaid, and a hole said of a filled one', () => {
    expect(changed(f => { f.cycles.great_staves!.members.illusion = 'staff_of_mirrors'; }))
      .toContain('great_staves: staff_of_mirrors is no item of the catalog');
    expect(changed(f => { delete f.cycles.great_staves!.holes!.divination; }))
      .toEqual(['great_staves: divination is empty, and not said to be a gap or an exclusion']);
    expect(changed(f => { f.cycles.strength_rings!.holes!.plain = { gap: 'none' }; }))
      .toEqual(['strength_rings: plain is said to be a hole and has ring_of_strength']);
  });
  it('reads the grid of kind by axis from the catalog: a blade\'s energy its blow\'s, a wand\'s school its spell\'s',
    () => {
    const grid = ContentCycles.grid();
    expect(grid.blade!.energy!.lightning).toEqual(['bolt_blade']);
    expect(grid.wand!.school!.evocation).toContain('wand_of_lightning');
    expect(Object.values(grid.wand!.school!).every(ids => ids.length > 0)).toBe(true);
    expect(Object.values(grid.wand!.energy!).every(ids => ids.length > 0)).toBe(true);
    expect(grid.wand!.energy!.force).toEqual(['wand_of_magic_missile']);
    expect(grid.ring!.energy!.cold).toContain('ring_of_the_firmament');
    expect(grid.spell!.school!.divination).toEqual(expect.arrayContaining(['true_strike', 'augury', 'true_sight']));
    expect(grid.spell!.energy!.psychic).toContain('pain');
  });
  it('puts every worked ring and wand in its own loot tier and on the shelf of wonders', () => {
    for (const [id, item] of Object.entries(GenerationImplements.items())) {
      expect(Canon.item(id), id).toEqual(item);
      expect(Canon.isWonder(id), id).toBe(true);
      expect(LootTables.tiers[LootTables.tier(item)], id).toContain(id);
    }
  });
  it('refuses an empty cell of the grid left unsaid, and a line for a cell that holds something', () => {
    expect(changed(f => { delete f.grid.holes['blade/energy/cold']; delete f.grid.holes['blade/energy']; }))
      .toContain('grid blade/energy/cold: empty, and not said');
    expect(changed(f => { f.grid.holes['blade/energy/fire'] = { gap: 'none' }; }))
      .toEqual(['grid blade/energy/fire: said to be empty, and holds longsword_of_flames, phoenix_talon']);
  });
});
