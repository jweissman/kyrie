import { describe, expect, it } from 'bun:test';
import { Canon } from '../src/canon/canon';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { Content } from '../src/content';
import { CreationFlow } from '../src/creation/creation-flow';
import type { Setting } from '../src/creation/protocol';
import { ItemCatalog } from '../src/item-catalog';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { Advancement } from '../src/rules/advancement';
import { Creation } from '../web/engine/creation';

const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'lessons', names)] };
const schools = (calling = 'mage') => {
  const flow = new CreationFlow(setting, Creation.catalog());
  flow.choose('you', 'human');
  flow.choose('calling', calling);
  flow.choose('to', 'specialty');
  return flow;
};
const course = (flow: CreationFlow) => flow.steps().find(s => s.id === flow.current())!.cards.map(c => c.id);
const ways = ['illuminationist', 'acoustician', 'gatekeeper', 'summoner', 'chronomancer', 'oneiromancer'];

describe('minor schools', () => {
  it('classifies every spell, keeping every named SRD subschool and crossing the major schools', () => {
    const schools = new Map<string, Set<string>>();
    for (const [id, a] of Object.entries(Canon.abilities)) {
      if (!a.spell) { continue; }
      const { school, subschool } = a.spell, source = SpellFidelity.spells[SpellFidelity.map[id] ?? ''];
      expect(subschool, id).toBeTruthy();
      if (source?.subschool) { expect(subschool, id).toBe(source.subschool); }
      if (!schools.has(subschool!)) { schools.set(subschool!, new Set()); }
      if (school) { schools.get(subschool!)!.add(school); }
    }
    for (const subject of ['light', 'sound']) { expect(schools.get(subject)!.size).toBeGreaterThan(1); }
    for (const subject of ['calling', 'summoning', 'teleportation']) {
      expect(schools.get(subject)!.has('conjuration')).toBe(true);
    }
  });
  it('lets a mage browse without changing course and return from a minor to a major school', () => {
    const flow = schools();
    expect(course(flow)).toHaveLength(9);
    expect(course(flow)).toContain('minor_schools');
    const was = structuredClone(flow.member);
    flow.choose('specialty', 'minor_schools');
    expect(course(flow)).toEqual(ways);
    flow.choose('back', '');
    expect(flow.current()).toBe('specialty');
    expect(flow.member).toEqual(was);
    flow.choose('specialty', 'minor_schools');
    flow.choose('minor', 'illuminationist');
    flow.choose('to', 'minor');
    flow.choose('back', '');
    flow.choose('specialty', 'evoker');
    expect(flow.member.traits).toEqual(['evoker']);
    expect(flow.steps().some(s => s.id === 'minor')).toBe(false);
    expect(course(schools('cleric'))).not.toContain('minor_schools');
  });
  it('gives each specialist a title, a first lesson and a playable path to ninth level', () => {
    const content = new Content('the last lesson');
    for (const way of ways) {
      const flow = schools(), t = Canon.traits[way]!, access = t.spellAccess!, lessons = access.lessons!;
      flow.choose('specialty', 'minor_schools');
      const card = flow.steps().find(s => s.id === 'minor')!.cards.find(c => c.id === way)!;
      expect(card.entry!.facts).toEqual([['Title', t.name], ['Ninth level', Canon.abilities[lessons[9]!]!.name]]);
      flow.choose('minor', way);
      expect(flow.member.traits).toEqual([way]);
      expect(flow.life()[0]).toContain(t.name.toLowerCase());
      expect(flow.review().filter(r => r.head === 'Way').map(r => r.name)).toEqual([access.focus!]);
      const member = { raceId: 'human', classId: 'mage', traits: [way], spells: flow.member.spells };
      const pupil = content.createCreature(ItemCatalog.canon, way, member);
      expect(CharacterSheets.sheet(ItemCatalog.canon, pupil).specialty?.name).toBe(t.name);
      expect(pupil.base.abilities, way).toContain(lessons[0]!);
      expect(pupil.base.abilities, way).toContain(lessons[1]!);
      const master = content.createCreature(ItemCatalog.canon, way, { ...member, level: 17 });
      master.state.advances = { spells: 1, qualities: 0 };
      const offered = Advancement.learnable(master);
      const book = [...master.base.abilities, ...master.state.learnedAbilities, ...offered];
      expect(lessons).toHaveLength(10);
      for (const [level, id] of lessons.entries()) {
        expect(Canon.abilities[id]!.spell!.level, way).toBe(level);
        expect(book, way).toContain(id);
        if (level >= 4) { expect(offered.find(s => Canon.abilities[s]!.spell!.level === level), way).toBe(id); }
      }
    }
  });
});
