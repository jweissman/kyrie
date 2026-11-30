import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { CreationFlow } from '../../src/creation/creation-flow';
import type { Setting } from '../../src/creation/protocol';

// No one in a country's stories shares the protagonist's name (the fresh playtests of 7 November: a dwarf Rangrim met
// a Rangrim), checked where the name is chosen and not in the country, which is then the same whoever comes and is made
// once for every life (OR-4544, the lead's ruling): a name drawn is drawn apart from every name the country holds
// (Setting.held), without a word; a name written that someone there has is refused by the question, which says why.
const names = { human: { she: ['Wenna', 'Morwen'], he: ['Odo'], they: ['Wren'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  held: ['Bran', 'Morwen'], party: [Creation.protagonist('human', 'warrior', names)] };
const step = (flow: CreationFlow) => flow.steps().find(s => s.id === 'name')!;
describe('a protagonist named apart from the country', () => {
  it('refuses a name written that someone of the country has, and says so at the name', () => {
    const flow = new CreationFlow(setting, Creation.catalog());
    flow.choose('name', 'Bran');
    expect(flow.member.name).not.toBe('Bran');
    expect(step(flow).ask).toBe('Someone here is called Bran: choose another name');
    flow.choose('name', 'Tamsin');
    expect([flow.member.name, step(flow).ask]).toEqual(['Tamsin', 'Choose your name']);
  });
  it('draws a country\'s names for a protagonist apart from every name its people have', async () => {
    const s0 = await new Creation().generate('s0');
    const drawn = Object.values(s0.names ?? {}).flatMap(byPronoun => Object.values(byPronoun).flat());
    expect(s0.held?.length).toBeGreaterThan(20);
    expect(drawn.filter(n => s0.held!.includes(n))).toEqual([]);
  }, 30000);
});
