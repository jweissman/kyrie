import { describe, expect, it } from 'bun:test';
import { Battle } from '../src/arena';
import { Effects } from '../src/effects';
import { adept, foe, trial } from './support/spell-trial';
import { Canon } from '../src/canon/canon';
import { SpellFidelity } from '../src/cli/srd-spell-fidelity';
import { Content } from '../src/content';
import { CreationFlow } from '../src/creation/creation-flow';
import type { Setting } from '../src/creation/protocol';
import { ItemCatalog } from '../src/item-catalog';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { SpellSelection } from '../src/rules/spell-selection';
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
const ways = ['illuminationist', 'acoustician', 'gatekeeper', 'summoner', 'chronomancer', 'oneiromancer', 'metamorph'];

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
  it('teaches the borrowed body before the dragon form', () => {
    const way = Canon.traits.metamorph!.spellAccess!;
    expect(way.focus).toBe('Metamorphosis');
    expect(way.lessons![4]).toBe('polymorph');
    expect(way.lessons![9]).toBe('shapechange');
  });
  it('teaches Blink across schools and keeps Greater Wish distinct from Wish', () => {
    const blink = Canon.traits.gatekeeper!.spellAccess!;
    expect(blink.focus).toBe('Blink');
    expect(blink.lessons![3]).toBe('blink');
    expect(Canon.abilities.blink!.spell!.subschool).toBe('motion');
    expect(SpellSelection.focused(blink, 5, ['second_watch', 'teleport', 'cone_of_cold']))
      .toEqual(['teleport', 'second_watch']);
    expect(SpellSelection.focused(blink, 7, ['plane_shift', 'greater_teleport']))
      .toEqual(['greater_teleport', 'plane_shift']);
    expect(blink.lessons![9]).toBe('teleportation_circle');
    const dreams = Canon.traits.oneiromancer!.spellAccess!.lessons!;
    expect([dreams[7], dreams[9]]).toEqual(['limited_wish', 'greater_wish']);
    expect(SpellFidelity.map.wish).toBe('wish');
    expect(SpellFidelity.map.greater_wish).toBeUndefined();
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

describe('lessons shared across spellbooks', () => {
  it('waives the Endurance save for allies and spends one slot even when a foe saves', () => {
    for (const id of ['bears_endurance', 'bears_endurance_arcane']) {
      for (const recipient of ['ally', 'resists', 'fails']) {
        const caster = id === 'bears_endurance' ? { ...adept([id]), classId: 'cleric', wisdom: 22 } : adept([id]);
        const friend = recipient === 'ally', resists = recipient === 'resists';
        const subject = foe('subject', resists || friend ? 80 : 1);
        if (friend) { subject.team = caster.team; }
        const before = Effects.scores(subject).constitution;
        const { cast, context } = trial(caster, [subject]);
        cast(id, subject.id);
        const saves = context.events.filter(e => e.type === 'save');
        expect(saves).toEqual(friend ? [] : [expect.objectContaining({
          target: subject.id, kind: 'will', difficulty: 18, success: resists })]);
        expect(Effects.scores(subject).constitution).toBe(before + (resists ? 0 : 4));
        expect(caster.slots).toEqual([2, 1, 2, 2, 2, 2, 2, 2, 2]);
      }
    }
  });
  it('settles the waking Nightmare injury and fatigue with one Will save', () => {
    for (const saved of [true, false]) {
      const mage = adept(['nightmare_arcane']), victim = foe('dreamer', saved ? 80 : 1);
      const { cast, context } = trial(mage, [victim]);
      cast('nightmare_arcane', victim.id);
      expect(context.events.filter(e => e.type === 'save')).toEqual([
        expect.objectContaining({ kind: 'will', difficulty: 21, success: saved })]);
      expect(victim.hp < 300).toBe(!saved);
      expect(victim.statuses.some(s => s.id === 'fatigue')).toBe(!saved);
      expect(mage.slots![4]).toBe(1);
    }
  });
  it('spends one ninth-level slot and spare experience on each Greater Wish outcome', () => {
    const ready = (xp: number) => ({ ...adept(['greater_wish']), experience: 293500 + xp });
    for (const id of ['greater_wish', 'greater_wish__mass_heal', 'greater_wish__time_stop']) {
      const mage = ready(5000);
      const ally = { ...foe('friend'), team: mage.team, hp: id === 'greater_wish' ? 0 : 10 };
      const target = id.endsWith('time_stop') ? mage.id : ally.id;
      trial(mage, [ally, foe()]).cast(id, target);
      expect(mage.experience).toBe(293500);
      expect(mage.slots![8]).toBe(1);
      if (id.endsWith('time_stop')) { expect(mage.statuses.map(s => s.id)).toContain('timestopped'); }
      else { expect(ally.hp).toBe(id === 'greater_wish' ? 300 : 180); }
    }
    const offered = (xp: number) => new Battle({ id: 'dream', combatants: [ready(xp), foe()],
      abilities: Content.abilities }, 'oath').legalCommands().map(c => c.ability);
    expect(offered(4999)).not.toContain('greater_wish__time_stop');
    expect(offered(5000)).toContain('greater_wish__time_stop');
  });
});
