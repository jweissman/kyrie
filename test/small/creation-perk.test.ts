import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import { ReferenceSettlement } from '../../src/world/reference-settlement';
import type { Region } from '../../src/world/region-writer';
import { CreationFlow } from '../../src/creation/creation-flow';
import { CreationPerks } from '../../src/creation/creation-perks';
import { CreationLots } from '../../src/creation/creation-lots';
import { ZxCreation } from '../../web/reader/spectrum/zx-creation';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { Setting } from '../../src/creation/protocol';
import { Content } from '../../src/content';
import { Traits } from '../../src/ports/traits';
import { ItemCatalog } from '../../src/item-catalog';

// A perk, the last thing chosen of who one is (the owner, 26 November: "perk selection at startup is very important
// for character differentiation"; OR-153): one of each of the Atlas's five families, held as a trait, so that what it
// gives (a skill, a modifier) is the rules' own from the first turn.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' },
  origins: [{ id: 'wanderer', title: 'Wandering', choice: 'You come with your trade', background: 'drifter' }], names,
  party: [Creation.protagonist('human', 'perk', names)] };

// A region whose first settlement is the reference game's.
const reference = { settlements: [{ id: 'first' }], at: [0, 0], terrain: 'forest', ancestry: 'human' } as unknown as Region;

describe('a perk chosen at creation', () => {
  it('is asked of every life last of all, one of each of the five families, and the life\'s loadout beside them', () => {
    const flow = new CreationFlow(setting, Creation.catalog());
    const steps = flow.steps(), perk = steps.at(-1)!;
    expect([steps.at(-2)!.id, perk.id]).toEqual(['name', 'perk']);
    const lot = CreationLots.drawn(Creation.catalog(), flow.member, setting.title)!.id;
    expect(perk.cards.map(c => c.id).sort()).toEqual([...CreationPerks.offered.map(([id]) => id), lot].sort());
    expect([...new Set(Creation.catalog().perks.map(p => p.family))].sort())
      .toEqual(['blue', 'gold', 'green', 'red', 'violet']);
    for (const c of perk.cards) { expect(Traits.of(c.id)?.category).toBe('perk'); }
  });
  // The owner, 28 December: "Still no perks page during creation" (DR-383). The reference game asks it as every
  // country does, a page of the four at a time, each row saying what the perk changes, and the life made says it.
  it('is asked in the reference game, four rows to a page, each saying what it changes, and is told on the page', () => {
    const e = new EngineCreation(), offers = ReferenceSettlement.offers(reference);
    e.begun({ ...setting, offers: offers as Setting['offers'] }, { campaign: 'generated', seed: 'perk' });
    for (const [step, value] of [['presenting', 'she'], ['sign', 'sign_fox'], ['standing', 'hero'],
      ['calling', 'warrior'], ['drawn', 'Wenna']] as const) { e.choose(step, value); }
    const s = e.state(), step = s.steps.find(x => x.id === s.at)!;
    expect([s.at, s.on, step.ask]).toEqual(['perk', 'go', 'Choose your perk']);
    expect([step.page!.shown.length, step.page!.more?.label]).toEqual([3, 'More…']);
    expect(step.cards.filter(c => !c.aside || !c.say)).toEqual([]);
    expect(step.cards.find(c => c.id === 'tactician')!.aside).toBe('+2 initiative');
    const made = e.choose('perk', 'tactician');
    expect([made.at, made.member.perk]).toEqual(['go', 'tactician']);
    expect(made.hero!.made.find(p => p.id === 'apart')!.value).toBe('tactician');
  });
  // "Far-seeing: Insight +2, +1 to will saves. Reads what is meant …. Insight +2, for reading what someone means …; +1
  // to will saves." (careful-reader-v3-13, P23 to P28; OR-12769).
  it('is said once in the Spectrum\'s line for it, what it changes told in its sentence alone', () => {
    const perk = new CreationFlow(setting, Creation.catalog()).steps().at(-1)!;
    const app = { state: {}, opening: {} } as unknown as ReaderApp, step = { ...perk };
    delete step.page;
    const said = ZxCreation.step(app, step).rows.map(r => r.say!);
    expect(said.length).toBe(perk.cards.length);
    for (const [i, c] of perk.cards.entries()) {
      expect(said[i]!.startsWith(`${c.name}: `)).toBe(true);
      const changes = c.aside!.split(', ').filter(x => /\d/.test(x));
      expect([c.name, changes.filter(x => said[i]!.split(x).length > 2)]).toEqual([c.name, []]);
    }
    expect(said.find(x => x.startsWith('Tactician'))).toContain('+2 initiative');
  });
  it('is given to a life begun at once, the same for the same life', () => {
    const a = new CreationFlow(setting, Creation.catalog()).member.perk;
    expect(CreationPerks.offered.map(([id]) => id)).toContain(a ?? '');
    expect(new CreationFlow(setting, Creation.catalog()).member.perk).toBe(a);
  });
  it('is held as a trait, what it gives the rules\' own: the haggler persuades', () => {
    const flow = new CreationFlow(setting, Creation.catalog());
    flow.choose('perk', 'haggler');
    expect(flow.member.perk).toBe('haggler');
    const creature = new Content('perk').createCreature(ItemCatalog.canon, 'perk-haggler',
      { ...flow.member, raceId: 'human', classId: 'warrior' });
    expect(creature.traits).toContain('haggler');
    expect(Traits.of('haggler')?.skills).toContain('persuasion');
  });
});
