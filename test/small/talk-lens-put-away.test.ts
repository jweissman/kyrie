import { describe, expect, it } from 'bun:test';
import { ReaderApp, type AppState } from '../../web/reader/reader-app';

// Escape with the rail's talk lens open puts the lens away (OR-7131): the way back stepped back from the explorer, a
// talk and a view, and passed the talk lens over, so that play itself was the nearest thing to go back from and the
// party's aside came up. The lens is the session's too (LensHeld), so the engine is told it is put away. Its decision
// alone, no page drawn; the painted page's, which has an aside.
class Open {
  set: Partial<AppState>[] = [];
  told: unknown[] = [];
  done: string[] = [];
  readonly app: ReaderApp;
  constructor(state: Partial<AppState>, talk?: { leave: { id: string } }) {
    const a = Object.create(ReaderApp.prototype) as ReaderApp & { state: AppState };
    Object.defineProperty(a, 'menu', { value: { choices: [], sections: [], ...talk ? { talk } : {} } });
    Object.defineProperty(a, 'engine', { value: { request: (r: unknown) => { this.told.push(r); return Promise.resolve(); } } });
    Object.defineProperty(a, 'aside', { value: () => { this.done.push('aside'); } });
    Object.defineProperty(a, 'choose', { value: (c: { id: string }) => { this.done.push(c.id); } });
    a.state = { options: { render: 'painted' }, view: 'here', open: [], help: false, cursor: 0,
      frame: { question: { focus: { kind: 'place' } } }, ...state } as AppState;
    a.lens = 'people';
    (a as unknown as { setState: (s: Partial<AppState>) => void }).setState = s => { this.set.push(s); };
    this.app = a;
  }
}

describe('the way back with the talk lens open', () => {
  it('puts the lens away, the session told, and does not unfold the party\'s aside', () => {
    const open = new Open({ talking: true });
    ReaderApp.backOf(open.app);
    expect(open.set).toEqual([{ talking: false }]);
    expect(open.told).toEqual([{ kind: 'lens' }]);
    expect(open.done).not.toContain('aside');
  });
  // The talk is left there, whatever its own row for it is (TalkQuestion.away, OR-13285).
  it('steps back first from what is nearer: a row unfolded, then a talk with someone, the lens left open', () => {
    const row = new Open({ talking: true, open: ['wares'] });
    ReaderApp.backOf(row.app);
    expect(row.set).toEqual([{ open: [], cursor: 0 }]);
    const frame = { question: { focus: { kind: 'talk', with: 'keeper' } } } as unknown as AppState['frame'];
    const talk = new Open({ talking: true, frame }, { leave: { id: 'leave' } });
    ReaderApp.backOf(talk.app);
    expect([talk.done, talk.set, talk.told]).toEqual([['talk:leave'], [], []]);
  });
  // A fight begun where the lens was open keeps it (the page's talk lens is the place's), and its page draws no rail.
  it('unfolds the aside in a fight, where no rail is drawn, the lens kept for the place after it', () => {
    const frame = { combat: { ours: true }, question: { focus: { kind: 'place' } } } as unknown as AppState['frame'];
    const fight = new Open({ talking: true, frame });
    ReaderApp.backOf(fight.app);
    expect([fight.done, fight.set, fight.told]).toEqual([['aside'], [], []]);
  });
  it('unfolds the aside as before once no lens is open', () => {
    const rest = new Open({ talking: false });
    ReaderApp.backOf(rest.app);
    expect([rest.done, rest.set]).toEqual([['aside'], []]);
  });
});
