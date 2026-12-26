import { expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { PlayTool } from '../../src/cli/play-tool';
import { CreationFlow } from '../../src/creation/creation-flow';
import type { Setting } from '../../src/creation/protocol';

// A people may follow only the callings its own account gives it ("Only two callings are open to one, arms and a
// god's service"): a dwarf ranger asked for threw as it was made, on s8, whose folk are dwarves (25 December). The
// making never offers one, whichever is chosen first; and somebody named by their people alone is made of a calling
// open to it.
const names = { human: { she: ['Wenna'] }, dwarf: { she: ['Dagna'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('dwarf', 'flow', names)] };
const catalog = Creation.catalog();
const open = (people?: string) => catalog.ancestries.find(a => a.id === people)!.callings;
it('offers no people a calling it may not follow, and gives up one it may not when the people changes', () => {
  for (const { id } of catalog.ancestries) {
    const flow = new CreationFlow(structuredClone(setting), catalog);
    flow.choose('you', 'human'); flow.choose('calling', 'ranger'); flow.choose('you', id);
    const offered = flow.steps().find(s => s.id === 'calling')!.cards.map(c => c.id);
    const barred = offered.filter(c => !open(id).includes(c));
    expect([id, barred, open(id).includes(flow.member.classId!)]).toEqual([id, [], true]);
  }
});
it('makes somebody named by their people alone of a calling open to it', () => {
  expect(catalog.ancestries.map(a => a.id).filter(id => !open(id).includes(PlayTool.calling(id)))).toEqual([]);
  expect([PlayTool.calling('human'), PlayTool.calling('dwarf')]).toEqual(['ranger', 'warrior']);
});
