import { describe, expect, it } from 'bun:test';
import { Canon } from '../src/canon/canon';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { Sitters } from '../src/paintings/sitters';
import type { KyrTemplate } from '../src/world/kyr-template';
import { ReferenceSettlement } from '../src/world/reference-settlement';
import { RegionOutskirts } from '../src/world/region-outskirts';
import { RegionRecruits } from '../src/world/region-recruits';
import { ModuleSource } from '../src/world/kyr-values';
import { RegionWriter } from '../src/world/region-writer';
import { Village } from '../src/world/village';
import { TownHires } from '../src/world/town-hires';
import { WorldAssembler } from '../src/world/world-assembler';

// One of each calling to be taken on in the town a life begins in (DR-487, OR-12618), read from the country's own Kyr,
// no world begun: over ten worlds counted, four of them the reference game's kind of first town (a forest's, an elves'
// among them, and a frost's) and six written as before (a dwarves' mountain's among them); and four of the ten read
// whole, their people, what they ask and what makes them willing.
const worlds = ['a1', 'thorn', 'kite', 'mere', 'cov11', 'wren', 's0', 's1', 's4', 's22'];
const callings = Object.entries(Canon.classes).filter(([, c]) => c.adventuring !== false).map(([id]) => id).sort();
// What the dearest first errand of a town pays: nobody asks more.
const errand = 8;
class Town {
  readonly region; readonly s; readonly t;
  constructor(seed: string) {
    this.region = WorldAssembler.region(seed, [0, 0]); this.s = this.region.settlements[0]!; this.t = this.s.id;
  }
  // Whoever of the town can be brought to come along for what a first errand pays, by the country's text: their
  // calling, their people and where they stand. Nobody down in the deep under it is counted.
  along(): { id: string; at: string; people: string; calling: string }[] {
    const text = RegionWriter.source(this.region, { size: 1, contacts: [] }, {}, CanonVocabulary.context());
    return [...text.matchAll(/^\s*Person (\w+) "[^"]*" at (\w+) \{([^}]*)/gm)].flatMap(([, id, at, of]) => {
      const calling = /\bCalling (\w+)\./.exec(of!)?.[1], people = /\bAncestry (\w+)\./.exec(of!)?.[1];
      const asks = [...text.matchAll(new RegExp(`Set hire\\(${id}\\) to (\\d+)\\.`, 'g'))].map(m => Number(m[1]));
      return calling && at!.startsWith(`${this.t}_`) && !at!.startsWith(`${this.t}_ud`) && asks.length
        && Math.max(...asks) <= errand && text.includes(`Assert willing(${id}, `)
        ? [{ id: id!, at: at!, people: people!, calling }] : [];
    });
  }
}
describe('the hires of a first town', () => {
  it('are, with those already there, one of each calling that goes adventuring', () => {
    for (const seed of worlds) {
      const { region, s, t } = new Town(seed), had = TownHires.had(region, s), ids = TownHires.ids(region, s);
      const own = callings.filter(c => ids.includes(`${t}_hire_${c}`));
      expect([seed, own.filter(c => had.has(c)), [...own, ...had].sort()]).toEqual([seed, [], callings]);
    }
  });
  it('are each somebody the town\'s own Kyr has, of the people the sitters are of, for what a first errand pays', () => {
    for (const seed of ['a1', 'wren', 's1', 's22']) {
      const town = new Town(seed), along = town.along(), own = along.filter(x => x.id.startsWith(`${town.t}_hire_`));
      expect([seed, callings.filter(c => !along.some(x => x.calling === c))]).toEqual([seed, []]);
      expect([seed, along.filter(x => !Sitters.folk.has(x.people))]).toEqual([seed, []]);
      // Written all of them, and none where the life begins, whose first page names nobody new.
      expect(own.map(x => x.id)).toEqual(TownHires.ids(town.region, town.s));
      expect(own.filter(x => x.at === `${town.t}_green`)).toEqual([]);
    }
  });
  // A role is worded so that a sitter answers it (DR-487): of the hires, and of every trade an inn's traveller follows.
  it('are each somebody a sitter is painted for, as is the traveller of any trade', () => {
    const roles = TownHires.template.sections.map(x => ({ role: /Role "([^"]*)"/.exec(x.lines[0]!)![1]!,
      sexes: [x.lines[0]!.includes('Pronouns she') ? 'woman' as const : 'man' as const] }));
    const trades = Object.keys(RegionRecruits.classes).map(role => ({ role, sexes: ['man', 'woman'] as const }));
    expect([...roles, ...trades].filter(({ role, sexes }) => sexes.some(sex =>
      !Sitters.of({ role, sex, folk: 'human', key: role }))).map(x => x.role)).toEqual([]);
  });
  it('keep from the room a life begins in, whichever of the town\'s it is', () => {
    const { region, s, t } = new Town('s1');
    for (const start of ['shrine', 'shop', 'taproom'].map(r => `${t}_${r}`)) {
      const at = ModuleSource.text(TownHires.lines(region, s, start))
        .flatMap(l => /^\s*Person \w+ "[^"]*" at (\w+)/.exec(l)?.[1] ?? []);
      expect([start, at.length, at.includes(start)]).toEqual([start, 6, false]);
    }
    // Nor in any other town of a country, where a life may begin as well (iscoed's in its fourth), whatever it lacks.
    for (const seed of ['iscoed', 'a1']) {
      const country = WorldAssembler.region(seed, [0, 0]);
      for (const x of country.settlements) {
        expect([seed, x.id, ModuleSource.text(TownHires.lines(country, x)).filter(l => l.includes(`at ${x.id}_green {`))])
          .toEqual([seed, x.id, []]);
      }
    }
  });
  // The marks the count is made by (">> comes ranger") are kept by the sections they stand in: each has somebody of
  // that calling, a human, whom something asked makes willing.
  it('counts among those already there only who would come along', () => {
    const marked = (t: KyrTemplate) => t.sections.filter(x => x.said.some(l => l.startsWith('comes ')))
      .map(x => ({ all: t.sections.flatMap(y => y.lines).join('\n'), calling: x.said.find(l => l.startsWith('comes '))!
        .slice(6), option: x.option }));
    const all = [ReferenceSettlement.written, RegionOutskirts.neighbourly, RegionOutskirts.deepened].flatMap(marked);
    expect(all.map(x => `${x.option} ${x.calling}`).sort())
      .toEqual(['antlers ranger', 'clock thief', 'isaure mage', 'keeper ranger', 'plain cleric']);
    for (const { all: text, calling } of all) {
      const who = [...text.matchAll(/Person (\S+) "[^"]*" at \S+ \{([^]*?)(?=\n {2}\})/g)]
        .filter(m => m[2]!.includes(`Ancestry human. Calling ${calling}.`)).map(m => m[1]!);
      expect(who.some(id => text.includes(`Assert willing(${id}, actor)`))).toBe(true);
    }
  });
  // One alone of the same calling as the inn's traveller is told of another, who is in the town and no farther.
  it('has another to tell a lone one of, where the inn\'s traveller is of their own calling', () => {
    for (const seed of worlds) {
      const { region, s } = new Town(seed), own = RegionRecruits.calling(s, region);
      // (In the village a life begins in, one who will come that day, at whichever of its places they stand: DR-510.)
      const at = ReferenceSettlement.is(region, s) ? Village.places : ['shrine', 'shop'];
      const other = TownHires.other(region, s)!, rooms = at.map(r => `${s.id}_${r}`);
      expect([seed, rooms.includes(other.at), other.id === `${s.id}_hire_${own}`]).toEqual([seed, true, false]);
    }
  });
});
