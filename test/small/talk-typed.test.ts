import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ChoiceList } from '../../src/presentation/choice-list';
import type { Choice } from '../../src/presentation/choice-list';
import { SceneModel } from '../../src/presentation/scene';
import { Noted } from '../../src/presentation/noted';
import { Told } from '../../web/reader/stage/told';
import { TalkStage } from '../../web/reader/stage/talk-stage';
import type { ReaderApp } from '../../web/reader/reader-app';
import type { Screen } from '../../src/presentation/screen-types';

// AR-05's talk roles: what a talk's rows and notes are is the engine's field, never their words. A question asked once
// more is the choice's own `again` (the language's copy of a topic), not its command's "_again" nor a label "Ask …
// again"; a note of an aim carries the aim's id, and a place's own aim folded into another is known by that id among
// the held aim's `folds`, not by its words among the held aim's `about`.
const world = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Person rai "Raistrick" at yard { Role "the keeper of the book". Ancestry human. Peaceable. Pronouns he.
    Greets "'The book stays shut,' says Raistrick.". }
  Company party "You" of 1 at yard.
  Topic rai_book with rai "Ask Raistrick about the book" when true {
    Says "'It is the parish's,' says Raistrick." again "'Still the parish's,' says Raistrick.".
  }
  Goal false.`;
const party = [{ name: 'Aud', raceId: 'human' as const, classId: 'warrior' as const }];
const leaves = (cs: Choice[]): Choice[] => cs.flatMap(c => c.children?.length ? leaves(c.children) : [c]);
const app = (screen: Partial<Screen>) => ({ state: { frame: { screen } } }) as unknown as ReaderApp;

describe('a talk\'s roles, typed', () => {
  it('marks a question asked once more by its own field, for every client, and draws it spent', async () => {
    const t = await Tiny.start(world, { party, horizon: ['inhabitants'] });
    await t.perform(t.campaign.offered().find(a => /^Talk to Raistrick/.test(a.name))!.id);
    await t.perform(t.campaign.offered().find(a => /^Ask Raistrick about the book/.test(a.name))!.id);
    const all = leaves(ChoiceList.explore(t.screen).flatMap(s => s.choices));
    const again = all.find(c => /again/.test(c.label))!;
    expect(again.again).toBe(true);
    expect(SceneModel.live(again)).toBe(false);
    expect(all.filter(c => c !== again).some(c => c.again)).toBe(false);
  });
  it('reads no "again" in a label or a command: the field alone says it (mutation-checked)', () => {
    const asked: Choice = { id: 'rai/ask', label: 'Ask Raistrick again about the book', tone: 'person',
      command: 'rai_book_again' };
    expect(SceneModel.live(asked)).toBe(true);
    expect(SceneModel.live({ ...asked, again: true })).toBe(false);
  });
  it('gives each note of an aim its aim, by the order the engine took them up', () => {
    const notes = Noted.of({ resources: [], learned: [], borne: [], aims: ['Find the ash.'],
      offered: ['Mend the roof.', 'Bury the dog.'], taken: [{ id: 'ash' }], offeredIds: ['roof', 'dog'] });
    expect(notes.map(n => [n.kind, n.aim])).toEqual([['aim', 'ash'], ['offered', 'roof'], ['offered', 'dog']]);
  });
  it('tells a note of a folded aim as known, by its id, whatever its words', () => {
    const screen = { aims: [{ id: 'crypt', text: 'Open the crypt.', about: ['Under the crypt.'], folds: ['under'] }] };
    const [folded, other, wordsOnly] = Told.folded(app(screen), [{ kind: 'aim', text: 'Something else.', aim: 'under' },
      { kind: 'aim', text: 'Under the crypt.', aim: 'elsewhere' }, { kind: 'aim', text: 'Under the crypt.' }]);
    expect(folded!.kind).toBe('learned');
    expect(other!.kind).toBe('aim');
    expect(wordsOnly!.kind).toBe('aim');
  });
  it('says an aim in a talk by its id: folded, near or further off', () => {
    const screen = { path: [], aims: [{ id: 'crypt', text: 'Open the crypt.', folds: ['under'] }] } as Partial<Screen>;
    expect(TalkStage.aimed(app(screen), { aim: 'under' })).toBe('Of your aim');
    expect(TalkStage.aimed(app(screen), { aim: 'crypt' })).toBe('A new aim');
    expect(TalkStage.aimed(app(screen), {})).toBe('A new aim');
  });
});
