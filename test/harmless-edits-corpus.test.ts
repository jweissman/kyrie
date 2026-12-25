import { describe, expect, it } from 'bun:test';
import { HarmlessEdits } from './support/harmless-edits';

// The adventures' scripts under the edits that say nothing new of the play (OR-11259; test/small/harmless-edits has the
// openings', the situations' and the goings-on's): each leaves every act, id and change as it was. About a minute,
// most of it the scene grammar's reading of each script twice more.
describe('an edit of an adventure\'s script that says nothing new of its play', () => {
  it('leaves every act, id and change as it was: a label changed, a page moved, a phrase added', () => {
    const folders = HarmlessEdits.folders(dir => dir.startsWith('data/adventures/'));
    expect(folders.length).toBeGreaterThan(50);
    expect(folders.flatMap(f => [...HarmlessEdits.labels(f), ...HarmlessEdits.pages(f),
      ...HarmlessEdits.phrase(f)])).toEqual([]);
  }, 300_000);
});
