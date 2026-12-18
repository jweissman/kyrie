import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import type { Setting } from '../../src/creation/protocol';

// What the wait tells over the dark of a stock opening is the chosen origin's, its premise first (OR-9891, the careful
// reader's second cold run, 24 December: a hero of the debt origin begun in the oubliette first met the debt as an aim
// "You owe Myriil 50 coin by market day" after the yard; the dark had told every life the first origin's lines).
const names = { human: { she: ['Gytha'], he: ['Odo'], they: ['Wren'] } };
const dark = 'Wake up, says Wenna.';
const setting: Setting = { title: 'Greengrove', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'premise', names)],
  origins: [{ id: 'order', title: 'The order', choice: 'x', opening: { title: 'The mill', beats: ['A letter.', dark], dark: true } },
    { id: 'debt', title: 'What is owed', choice: 'y', opening: { title: 'The mill', beats: ['You owe Myriil fifty coin.', dark], dark: true } }] };
describe('the premise told over the dark', () => {
  it('is the chosen origin\'s, never the first in the list', () => {
    const e = new EngineCreation();
    e.begun(setting, { campaign: 'generated', seed: 'premise' });
    e.setting('debt');
    expect(e.told()).toEqual(['You owe Myriil fifty coin.', dark]);
    e.setting('order');
    expect(e.told()).toEqual(['A letter.', dark]);
  });
});
