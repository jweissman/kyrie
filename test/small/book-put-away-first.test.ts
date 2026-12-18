import { describe, expect, it } from 'bun:test';
import { ReaderApp, type AppState } from '../../web/reader/reader-app';

// The way back from a book page puts the book away first (OR-10121; the careful reader's third cold run,
// careful-reader-v3-3, P35): with the lenses unfolded in the scene, "← — the oubliette under the mill" on the
// character page had folded the lenses under it, out of sight, and the page stayed; only a second back (Escape)
// came back to the scene. Its decision alone, no page drawn.
describe('the way back from a book page', () => {
  const app = (state: Partial<AppState>) => {
    const a = Object.create(ReaderApp.prototype) as ReaderApp & { state: AppState };
    const set: Partial<AppState>[] = [];
    a.state = { view: 'here', open: [], help: false, cursor: 0, frame: { question: { focus: { kind: 'place' } } },
      ...state } as AppState;
    (a as unknown as { setState: (s: Partial<AppState>) => void }).setState = s => { set.push(s); };
    return { a, set };
  };
  it('comes back to the scene at once, what was unfolded under it kept', () => {
    const { a, set } = app({ view: 'company', open: ['lenses'] });
    ReaderApp.backOf(a);
    expect(set).toEqual([{ view: 'here', cursor: 0 }]);
  });
  it('folds what is unfolded in the scene itself, as before', () => {
    const { a, set } = app({ view: 'here', open: ['lenses'] });
    ReaderApp.backOf(a);
    expect(set).toEqual([{ open: [], cursor: 0 }]);
  });
});
