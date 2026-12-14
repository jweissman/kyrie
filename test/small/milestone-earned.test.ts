import { ItemCatalog } from '../../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Progression } from '../../src/campaign/progression';
import { FieldUse } from '../../src/campaign/field-use';
import { CreatureStore } from '../../src/creature-store';
import type { CampaignDefinition } from '../../src/campaign/definition';
import { ModuleParser, ModuleWriter, World } from 'kyr-lang';

// A milestone's experience is the company's where the company did it (OR-8577). One whose condition names the company
// itself (found someone who would go with it, learnt how the sea-gate was cut) can come true only by the company's
// doing, wherever it stands: Dai recruited in the adit had earned nothing, the same deed in the taproom 25. One that
// does not name it (a nest burnt out) is the company's only while it stands at one of its module's places, as before:
// others did it elsewhere.
const m = ModuleParser.parse(`Module ms "Ms" { Kind group. Kind place. Kind person. Kind milestone.
  Relation at(group, place). Relation travelsWith(person, group). Relation burnt(place). Relation achieved(milestone).
  Measure merit(milestone). Entity party: group "You". Entity dai: person "Dai". Entity ms__yard: place "the yard".
  Entity adit: place "the adit". Entity ms__nest: place "the nest".
  Milestone ms__helped "found someone who would go with you" worth 25 when travelsWith(?h, party).
  Milestone ms__burnt "saw the nest burnt out" worth 40 when burnt(ms__nest). }`);
const definition = { actors: [{ id: 'party', player: true }], creatures: [],
  installations: [{ id: 'ms', name: 'Ms', seed: 'ms', installedAt: 0, goal: { kind: 'boolean', value: false },
    actors: [], pressures: [], outcomes: [], exports: {} }] } as unknown as CampaignDefinition;
const granted = (at: string, ...achieved: string[]): number[] => {
  const w = new World(m).apply(m.initial).apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', at) },
    ...achieved.map(id => ({ kind: 'assert' as const, call: ModuleWriter.call('achieved', id) }))]);
  const grant = FieldUse.grant, worth: number[] = [];
  FieldUse.grant = (_s, _p, amount) => { worth.push(amount); };
  try {
    Progression.milestones(w, {}, { elapsed: 1, store: new CreatureStore(ItemCatalog.canon), party: [], events: [],
      own: false }, { definition, player: 'party' });
  } finally { FieldUse.grant = grant; }
  return worth;
};
describe('a milestone earned', () => {
  it('is the company\'s wherever it stands when its condition names the company', () => {
    expect(granted('adit', 'ms__helped')).toEqual([25]);
  });
  it('is the company\'s only at its module\'s places when it does not', () => {
    expect(granted('adit', 'ms__burnt')).toEqual([]);
    expect(granted('ms__yard', 'ms__burnt')).toEqual([40]);
  });
});
