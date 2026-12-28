import { describe, expect, it } from 'bun:test';
import { Creation } from '../../../web/engine/creation';
import { CreationFlow } from '../../../src/creation/creation-flow';
import { CreationReview } from '../../../src/creation/creation-review';
import { CreationPerks } from '../../../src/creation/creation-perks';
import { Loadouts } from '../../../src/rules/loadouts';
import type { Setting } from '../../../src/creation/protocol';
import making from '../../../data/origins/making.json';
import { ReferenceSettlement } from '../../../src/world/reference-settlement';
import type { Region } from '../../../src/world/region-writer';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › The core's making (the owner, 28
// November, "really dialing things back": "assume the character is human … one of four classes: wizard, monk, thief,
// fighter/warrior … no perks"; register OR-2090; the perks back on 28 December, "Still no perks page during creation":
// OR-153, DR-383). A reference country offers what data/origins/making.json declares: one people, so the ancestry is
// not asked (a step with one card asks nothing and is not shown); the warrior, the mage, the thief, the monk and the
// ranger (the mystic one calling with the monk: the owner, 9 December); and every perk offered at creation, asked last.
// The touch grammar's how is said at the first step that is asked. A life set out at once is of the same set. Every
// other drawn country offers the same callings (the owner, 28 November, evening, OR-2250; the ranger and the mystic, 29
// November), its perks whole, to the peoples who have sat for a company (DR-487). A setting that offers nothing in
// particular offers the whole catalog, as the specs of the wider sets do.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] }, elf: { she: ['Aelin'], he: ['Ivo'],
  they: ['Sefa'] } };
const wide: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [{ name: 'Aelin', raceId: 'elf', classId: 'ranger', pronouns: 'she', perk: 'haggler' }] };
const core: Setting = { ...wide, offers: { ancestries: making.ancestries, callings: making.callings } };
describe('Character › The core\'s making', () => {
  it('asks no ancestry, offers the callings, and asks the perk last', () => {
    const flow = new CreationFlow(core, Creation.catalog()), steps = flow.steps();
    expect(steps.map(s => s.id).filter(id => id === 'you')).toEqual([]);
    expect(steps.at(-1)!.id).toBe('perk');
    // Every gift, and the one loadout drawn for this life among them (DR-419).
    const asked = steps.at(-1)!.cards.map(c => c.id), lots = asked.filter(id => Loadouts.all().includes(id));
    expect([asked.filter(id => !lots.includes(id)), lots.length]).toEqual([CreationPerks.offered.map(([id]) => id), 1]);
    expect(steps.find(s => s.id === 'calling')!.cards.map(c => c.id)).toEqual(['warrior', 'mage', 'thief', 'cleric',
      'ranger', 'monk']);
    // How a choice is taken, said where each way is first asked: a press at the first, a hold at the stars (OR-2228).
    expect(steps.filter(s => s.how).map(s => [s.id, s.how])).toEqual([['presenting', CreationReview.hows.tap],
      ['sign', CreationReview.hows.hold]]);
    expect(steps.at(-1)!.place).toEqual({ at: steps.length, of: steps.length + 1 });
  });
  it('makes whoever it begins with one of the set: a human, of an offered calling, named as humans are, with a perk of its own', () => {
    const flow = new CreationFlow(core, Creation.catalog());
    expect([flow.member.raceId, flow.member.classId, flow.member.name, flow.member.perk])
      .toEqual(['human', 'ranger', 'Wenna', 'haggler']);
    flow.choose('presenting', 'he');
    flow.rolled();
    expect([flow.member.raceId, flow.member.classId, flow.member.perk]).toEqual(['human', 'ranger', 'haggler']);
    expect(flow.life()[0]).toBe('A human ranger.');
  });
  // Every other drawn country offers the same callings, its perks whole (the owner, 28 November, evening: "just figure
  // out four classes for now, not seven"); the other callings stay the world's.
  it('offers the same callings in every other country, its perks whole, to the peoples who have sat for a company', () => {
    const offers = ReferenceSettlement.offers({ settlements: [] } as unknown as Region) as Setting['offers'];
    // The black cards too, in every drawn country (the arcana: OR-2580), and the standings
    // (doc/design/direction-2026-11-29-standing.md (archived: docs-prune-2026-12-28)).
    expect(offers).toEqual({ ancestries: ['human'], callings: making.callings, unasked: ['before', 'trade'], cards: making.cards,
      standings: making.standings });
    const steps = new CreationFlow({ ...wide, offers }, Creation.catalog()).steps();
    // All six, a human's to follow; the elf this setting is written for could follow four of them.
    expect(steps.find(s => s.id === 'calling')!.cards.map(c => c.id).sort()).toEqual([...making.callings].sort());
    // Every sitter is human: a people is not asked where one alone is offered (DR-487, OR-12854).
    expect(steps.map(s => s.id)).not.toContain('you');
    expect(steps.map(s => s.id)).toContain('perk');
    // And what the life did before is asked nowhere drawn (OR-2227).
    expect(steps.map(s => s.id).filter(id => id === 'before' || id === 'trade')).toEqual([]);
  });
  it('offers the whole catalog where the setting narrows nothing', () => {
    const steps = new CreationFlow(wide, Creation.catalog()).steps();
    expect(steps.map(s => s.id)).toContain('you');
    expect(steps.map(s => s.id)).toContain('perk');
    expect(steps.find(s => s.id === 'calling')!.cards.length).toBeGreaterThan(4);
  });
});
