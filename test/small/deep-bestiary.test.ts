import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { Challenge } from '../../src/world/challenge';
import { QuantityBestiary } from '../../scripts/quantity/bestiary';
import { Parties } from '../../src/world/parties';
import { DeepParley } from '../../src/world/deep/deep-parley';
import { Draw } from '../../src/world/land/draw';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';

// The bestiary deployment census (OR-1230; the owner, 26 November: "make sure we're deploying as much of our bestiary
// as possible"): how many of the catalog's kinds the deep sites' tables and rooms can field, and how many some
// generated placement can (the deep, a den, the open ground). A ratchet: each may only rise. The deep had fielded 33
// kinds (its tables named 18); kinds with no habitat (the mephit, the automaton, the xill, the lillend) and kinds of a
// purpose's habitats it had not written (the zombie, the wisp, the eel) went into its tables by depth, from their
// challenge, and it fielded 49. The old dark below the makers' works is counted since 24 December, and it fields 54,
// the tide-caller and the slump gone (OR-8656). Placed rose from 101 as kinds with no ground written were given one
// (OR-11105): the Hesper Fells' three on the heights, 104; the lost country's five small beasts in the woods, on the
// meadows and by the sea, 109; the three that hold the meadows, 112; the two that hold the shore, 114. And 117 with
// what the census had not read: the animals a settlement keeps (every inn's dog, a household's cat, the cowherd's cow)
// and the kinds the country above gives its deep.
const fielded = QuantityBestiary.fielded(), placed = QuantityBestiary.placed();

describe('the bestiary the world fields', () => {
  it('the deep fields at least 54 kinds, and some placement 117, of the catalog', () => {
    expect(fielded.size).toBeGreaterThanOrEqual(54);
    expect(placed.size).toBeGreaterThanOrEqual(117);
    expect(Canon.catalogued.length).toBeGreaterThanOrEqual(placed.size);
  });
  it('what a settlement keeps and what the country gives its deep are placed', () => {
    expect(QuantityBestiary.kept().sort()).toEqual(['cat', 'cow', 'dog', 'dog']);
    expect(['cat', 'cow', 'dog', 'ridge_goat'].filter(k => !placed.has(k))).toEqual([]);
    expect(QuantityBestiary.country()).toContain('ridge_goat');
    // A people the country's table names (no kind of the bestiary) is not counted.
    expect([...placed].filter(k => !Canon.catalogued.includes(k))).toEqual([]);
  });
  it('every kind a deep table writes is a kind of the bestiary, measured, and not tame', () => {
    for (const [art, purpose] of Object.entries(DeepPurposes.all)) {
      const groups = [...purpose.dwellers, ...purpose.elites ?? []].flatMap(r => r.groups).filter(g => g.species);
      for (const kind of groups.map(g => g.species!)) {
        expect(`${art}: ${kind} ${Canon.catalogued.includes(QuantityBestiary.base(kind))}`).toBe(`${art}: ${kind} true`);
        expect(`${art}: ${kind} ${Challenge.measured(kind)}`).toBe(`${art}: ${kind} true`);
        expect(Canon.temperament(kind)).not.toBe('tame');
      }
    }
  });
  it('a written group is no stronger than its depth asks: a first level\'s dwellers are a first-level company\'s match', () => {
    for (const [art, purpose] of Object.entries(DeepPurposes.all)) {
      for (const g of purpose.dwellers.find(r => r.depth === 0)!.groups.filter(x => x.species)) {
        // A first level's room is of the first to third level (DeepPacing.dwellers); two warriors' worth at its third.
        expect(`${art}: ${g.species} ${g.count * Challenge.of(g.species!, 3) <= 2}`).toBe(`${art}: ${g.species} true`);
      }
    }
  });
});

it('draws measured forms in their own habitat and charges the full cost of each form', () => {
  for (const [habitat, place] of Object.entries(Canon.habitats)) {
    const named = place.encounters ?? [];
    if (!named.length) { continue; }
    const pool = Parties.eligible([habitat, habitat]);
    for (const id of named) {
      expect(Challenge.measured(id), id).toBeTrue();
      expect(pool.filter(([kind]) => kind === id)).toHaveLength(1);
      const draw = new Draw(id), cost = Challenge.of(id), living = pool.filter(([k]) => k === id);
      const at = { draw, habitats: [habitat], living };
      expect(Parties.compose({ ...at, challenge: cost / 10 })).toBeUndefined();
      const group = Parties.compose({ ...at, challenge: cost / 2 })?.members[0];
      expect(group).toMatchObject({ species: id, count: 1 });
      if (Canon.creature(id).type === 'undead') { expect(DeepParley.sort(group!)).toBe('dead'); }
    }
  }
  expect(Parties.eligible(['cave']).map(([id]) => id)).not.toContain('wolf/wolf_skeleton');
});
