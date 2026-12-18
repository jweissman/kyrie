import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import type { Setting } from '../../src/creation/protocol';
import { Prologue } from '../../src/presentation/prologue';
import { OpeningQuestion } from '../../src/frame/opening-question';
import type { Screen } from '../../src/presentation/screen-types';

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
    expect(e.told()?.beats).toEqual(['You owe Myriil fifty coin.', dark]);
    e.setting('order');
    expect(e.told()?.beats).toEqual(['A letter.', dark]);
  });
  // Held as the opening's own pages, read until gone on from, whatever the wait (OR-10160, the careful reader's fourth
  // cold run: a world drawn ahead passed the wait in moments and the first place left the lines out as told, so that
  // the debt and Wenna's "Wake up" were never seen): each a page the engine asks, gone on from by its one row, over
  // the dark; the first place leaves out the line it says (the whisper, said there too).
  it('is the opening\'s first page, gone on from by an act', () => {
    const e = new EngineCreation();
    e.begun(setting, { campaign: 'generated', seed: 'premise' });
    e.setting('debt');
    const screen = { observed: [{ id: 'pit_1', text: dark }], objectives: ['Make a light.'] } as unknown as Screen;
    const held = Prologue.darkly(screen, e.told())!;
    expect([held.told.dark, held.told.beats, [...held.opening.apart]])
      .toEqual([true, ['You owe Myriil fifty coin.', dark], ['pit_1']]);
    const first = OpeningQuestion.of({ kind: 'opening', told: held.told, page: 0 });
    expect([first.page, first.rows.map(r => r.command)]).toEqual([{ kind: 'beat', at: 0, last: false }, ['focus:opening:1']]);
    const last = OpeningQuestion.of({ kind: 'opening', told: held.told, page: 1 });
    expect([last.page, last.rows.map(r => r.command)]).toEqual([{ kind: 'beat', at: 1, last: true }, ['focus:place']]);
    expect(Prologue.darkly(screen, undefined)).toBeUndefined();
  });
});
