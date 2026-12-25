import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { CreatureFidelity } from '../../src/cli/srd-creature-fidelity';
import barrow from '../../data/generation/deep/barrow.json';
import mine from '../../data/generation/deep/deep.json';

// The reference slice's fights by the SRD's stat blocks (OR-8129, the owner, 9 December: "Combat is quite trivial so
// we should make sure things are accurate";
// doc/architecture/mission-22/beta/combat-audit-2026-12-26.md (archived: docs-prune-2026-12-28)). Every kind
// of beast or monster the slice fields at its first fights is read against its Revised 3.5 SRD block, field by field
// (CreatureFidelity: Hit Dice, armour, the routine, each blow's chance and damage, defences, saves), from the data
// alone: the oubliette's race rats, the woods' wolves and old boar, and the dwellers of the first two levels of both
// first dungeons (the barrow on s0, the old workings). Each passes in structure and resolution, or is owed by a row
// of its own; an owed kind made faithful leaves this list, and a faithful one gone wrong fails it.
type Group = { species?: string; ancestry?: string };
type Table = { dwellers: { depth: number; groups: Group[] }[]; elites: { depth: number; groups: Group[] }[] };
class Slice {
  // The kinds a deep table fields at its first two levels (a people, an ancestry with a calling, is no kind).
  static deep(t: Table): string[] {
    return [...t.dwellers, ...t.elites].filter(r => r.depth <= 1).flatMap(r => r.groups)
      .flatMap(g => g.species ? [g.species] : []);
  }
  // The breed a scene or a template casts a band of, as its words say it (`two midden rats`, `Variant grey`).
  static cast(file: string, pattern: RegExp): string {
    const m = pattern.exec(readFileSync(file, 'utf8'));
    if (!m) { throw new Error(`${file}: no band ${pattern}`); }
    return m.groups!.breed ? `${m.groups!.kind}/${m.groups!.breed}` : m.groups!.kind!;
  }
  static kinds(): string[] {
    const outside = [
      this.cast('data/openings/oubliette/opening.scene', /THE RACE RATS:.*\n\s+two (?:(?<breed>\w+) )?(?<kind>rat)s of/),
      this.cast('data/generation/town/uneasy.kyrt', /grey wolves come down.*Species (?<kind>wolf)\. Variant (?<breed>\w+)\./),
      this.cast('data/generation/town/woods.kyrt', /Species (?<kind>boar)\. Variant (?<breed>\w+)\./)];
    return [...new Set([...outside, ...this.deep(barrow as Table), ...this.deep(mine as Table)])].sort();
  }
}
// The slice's kinds not yet by the SRD's numbers, each with the row that owes it, or why it has no block to meet.
const owed: Record<string, string> = {
  // The SRD's breeds placed in their stead (rat/midden, beetle/fire, zombie/mound, ghoul/barrow, wolf/grey) moved
  // 44 of CI's world walks on 26 December, and were held back (OR-10327); the rats came first, on 28 December.
  'zombie': 'OR-10327: the SRD zombie (zombie/mound)',
  'ghoul': 'OR-10327: the SRD ghoul (ghoul/barrow)',
  'wolf': 'OR-10327: the SRD wolf (wolf/grey), as in the woods',
  'bat': 'OR-10320: the SRD bat is no fighter (no attack, a quarter Hit Die)',
  'spider/great/cave': 'OR-10321: the SRD Medium monstrous spider',
  'hound/skeletal': 'OR-10321: the SRD wolf skeleton',
  'hound/cave': 'OR-10321: the SRD riding dog',
  'spirit': 'OR-10325: no SRD entry (Orsino\'s spirit), to be recast as an SRD undead',
  'wisp': 'OR-10325: no SRD entry (the SRD will-o\'-wisp is challenge 6)',
  'banshee': 'OR-10325: no SRD entry (Orsino\'s banshee)',
  'elemental/mud_element': 'no SRD entry (Orsino\'s mud elemental)',
  'mephit': 'OR-10321: the SRD mephits, by element',
  'automaton': 'no SRD entry (Orsino\'s automaton)',
  'wraith': 'OR-10321: the SRD wraith',
  'grey_render': 'OR-10321: the SRD gray render',
  'spider': 'OR-10321: the SRD Medium monstrous spider, two at the portal stone',
};
describe('the reference slice\'s fights, by the SRD\'s stat blocks', () => {
  const kinds = Slice.kinds();
  it('fields the SRD\'s breeds in the woods: the wolves of the hollow and the old boar', () => {
    expect(kinds).toEqual(expect.arrayContaining(['wolf/grey', 'boar/wild']));
  });
  // The first dungeons' rats too: five plain rats of a hit point each cost a first-level company 7 to 11% (OR-8129).
  it('fields dire rats in the millrace and the first dungeons, and no rat of a barn', () => {
    expect(kinds).toContain('rat/midden');
    expect(kinds).not.toContain('rat');
  });
  it('meets each kind\'s SRD block in structure and resolution, or owes it by a row', () => {
    const faithful = (k: string) => !!CreatureFidelity.map[k] && CreatureFidelity.faithful(CreatureFidelity.row(k));
    const unfaithful = kinds.filter(k => !faithful(k));
    expect(unfaithful).toEqual(Object.keys(owed).filter(k => kinds.includes(k)).sort());
    expect(Object.keys(owed).filter(k => !kinds.includes(k))).toEqual([]);
  });
});
