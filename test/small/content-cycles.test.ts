import { describe, expect, it } from 'bun:test';
import { GreatWorks } from '../../scripts/great-works';
import { WorkBook } from '../../scripts/census/great-works';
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

describe('the Great Works on paper', () => {
  it('gives every school and domain its own maker, law, diversion, sanctum and consequence', () => {
    const arts = Object.entries(GreatWorks.makers);
    for (const [calling, keys] of [['mage', GreatWorks.schools], ['cleric', GreatWorks.domains]] as const) {
      expect(arts.filter(([, m]) => m.calling === calling).map(([k]) => k).sort()).toEqual([...keys].sort());
    }
    for (const part of ['title', 'name', 'law', 'diversion', 'end'] as const) {
      expect(new Set(arts.map(([, m]) => m[part].trim())).size, part).toBe(arts.length);
    }
    expect(new Set(arts.map(([, m]) => m.sanctum.challenge)).size).toBe(arts.length);
    expect(Object.keys(GreatWorks.countries).sort()).toEqual(['desert', 'forest', 'frost', 'marsh', 'mountain']);
  });
  it('holds every plan to a connected map, different trials, heavy opposition and a majority of clean caches', () => {
    for (const art of Object.keys(GreatWorks.makers)) {
      for (const where of Object.keys(GreatWorks.countries)) {
        const plan = GreatWorks.plan(art, where), n = GreatWorks.counts(plan);
        const passage = plan.rooms.find(r => r.id === plan.maker.secret.from)!;
        expect(passage.links).toContain(37);
        expect(passage.play).toContain(plan.maker.secret.clue);
        expect(plan.rooms.find(r => r.id === 37)!.links).toContain(passage.id);
        expect(GreatWorks.problems(plan), `${art} in ${where}`).toEqual([]);
        expect(n.rooms).toBeGreaterThanOrEqual(30);
        expect(n.fights).toBeGreaterThanOrEqual(24);
        expect(n.traps).toBeGreaterThanOrEqual(40);
        expect(n.safe + n.risky).toBeGreaterThanOrEqual(24);
        expect(n.risky).toBeGreaterThan(0);
        expect(n.safe).toBeGreaterThan(n.risky);
        expect(GreatWorks.reachable(plan, 1, [3, 4, 5, 6]).has(8)).toBe(true);
      }
    }
  });
  it('keeps the maker by key while the country changes the way in and a way back', () => {
    const a = GreatWorks.draw('west', 'desert', 'cleric'), b = GreatWorks.draw('west', 'frost', 'cleric');
    expect(a.art).toBe(b.art);
    expect(a.maker.calling).toBe('cleric');
    expect(a.rooms.find(r => r.id === 33)!.links).toContain(2);
    expect(b.rooms.find(r => r.id === 33)!.links).toContain(1);
    expect(GreatWorks.draw('west', 'desert', 'cleric')).toEqual(a);
    const mint = GreatWorks.plan('necromancy', 'desert'), key = WorkBook.key(mint);
    expect(key).toContain('6 × mummy, level 10');
    expect(key).toContain('Staff of the Necromancer');
    expect(key).toContain('The test die');
    expect(key).toContain(GreatWorks.warning);
    expect(WorkBook.key(b)).not.toContain('Dame Orra');
  });
  it('refuses a repeated puzzle with a fresh title, missing loot, and a broken route', () => {
    const plan = GreatWorks.plan('necromancy', 'desert');
    plan.rooms[1]!.play = plan.rooms[0]!.play;
    plan.rooms[0]!.cache!.items.push('absent_treasure');
    plan.rooms[0]!.links = [];
    const issues = GreatWorks.problems(plan);
    expect(issues).toContain('empty or repeated challenge or trap in 2');
    expect(issues).toContain('unknown treasure absent_treasure in 1');
    expect(issues).toContain('unreachable room 2');
    expect(GreatWorks.problems(GreatWorks.plan('necromancy', 'desert'))).toEqual([]);
  });
});
