import { describe, expect, it } from 'bun:test';
import { Creation } from '../../../web/engine/creation';
import { CreationFlow } from '../../../src/creation/creation-flow';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The core's making (the owner, 28
// November, "really dialing things back": "assume the character is human … one of four classes: wizard, monk, thief,
// fighter/warrior … no perks"; register OR-2090). A reference country offers what data/origins/making.json declares:
// one people, so the ancestry is not asked (a step with one card asks nothing and is not shown); the warrior, the mage,
// the thief and the monk; and no perk, so none is asked or drawn. The touch grammar's how is said at the first step
// that is asked. A life set out at once is of the same set. A setting that offers nothing in particular offers the
// whole catalog, as other worlds and the specs of the wider sets do.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] }, elf: { she: ['Aelin'], he: ['Ivo'],
  they: ['Sefa'] } };
const wide: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [{ name: 'Aelin', raceId: 'elf', classId: 'ranger', pronouns: 'she', perk: 'haggler' }] };
const core: Setting = { ...wide, offers: { ancestries: making.ancestries, callings: making.callings,
  perks: making.perks } };
describe('Character › The core\'s making', () => {
  it('asks no ancestry and no perk, and offers the four callings', () => {
    const flow = new CreationFlow(core, Creation.catalog()), steps = flow.steps();
    expect(steps.map(s => s.id).filter(id => id === 'you' || id === 'perk')).toEqual([]);
    expect(steps.find(s => s.id === 'calling')!.cards.map(c => c.id)).toEqual(['warrior', 'mage', 'thief', 'monk']);
    expect(steps[0]!.how).toBe(CreationFlow.how);
    expect(steps.slice(1).filter(s => s.how)).toEqual([]);
    expect(steps.at(-1)!.place).toEqual({ at: steps.length, of: steps.length + 1 });
  });
  it('makes whoever it begins with one of the set: a human, of an offered calling, named as humans are, with no perk', () => {
    const flow = new CreationFlow(core, Creation.catalog());
    expect([flow.member.raceId, flow.member.classId, flow.member.name, flow.member.perk])
      .toEqual(['human', 'warrior', 'Wenna', undefined]);
    flow.choose('presenting', 'he');
    flow.rolled();
    expect([flow.member.raceId, flow.member.classId, flow.member.perk]).toEqual(['human', 'warrior', undefined]);
    expect(flow.life()[0]).toBe('A human warrior.');
  });
  it('offers the whole catalog where the setting narrows nothing', () => {
    const steps = new CreationFlow(wide, Creation.catalog()).steps();
    expect(steps.map(s => s.id)).toContain('you');
    expect(steps.map(s => s.id)).toContain('perk');
    expect(steps.find(s => s.id === 'calling')!.cards.length).toBeGreaterThan(4);
  });
});
