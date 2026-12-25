import { afterEach, describe, expect, it } from 'bun:test';
import type { Envelope, Frame, Request } from '../../src/creation/protocol';
import type { SnapshotStore } from '../../src/session/start-snapshots';
import { FirstKept, type AheadIndex, type FirstAnswers } from '../../web/engine/first-kept';
import { EngineClient } from '../../web/reader/engine-client';
import { KeptStart } from '../../web/reader/kept-start';
import { ChartHeld } from '../../web/reader/chart-held';
import type { AppState, ReaderApp } from '../../web/reader/reader-app';
import { ReaderOpening } from '../../web/reader/reader-opening';

// The first frame kept beside a world made ahead, and the presses made on it (FirstKept, EngineClient.start; OR-10400):
// it is taken only for the very start it was told for, of the same content; anything else is none, and the engine is
// waited for. What the page asks while the engine begins behind it is asked after the start, in the order it was asked,
// and answered by the engine. That the frame is the engine's own, for every seed of the site: test/first-kept.
const memory = (content = 'c1') => {
  const kept = new Map<string, string>();
  return { content, kept, read: (key: string) => Promise.resolve(kept.get(key)) };
};
type Memory = ReturnType<typeof memory>;
const answers = { setting: { seed: 'ford' }, creation: { at: 'go' },
  frame: { title: 'The ford', timing: { engine: 9 } } } as unknown as FirstAnswers;
const of = { seed: 'ford', apart: true };
const stored = (content = 'c1', said = 'c1') => {
  const store = memory(content);
  store.kept.set('index', JSON.stringify({ content: said, seeds: { ford: { setting: 's', starts: [],
    first: { apart: 'c1-a', plain: 'c1-p' } } } } satisfies AheadIndex));
  store.kept.set('c1-a', FirstKept.written(of, answers));
  store.kept.set('c1-p', FirstKept.written({ ...of, apart: false }, answers));
  return store;
};
const read = async (store: Memory & SnapshotStore, ask = of) =>
  FirstKept.read(ask, store, await FirstKept.index(store));

// A worker that answers when the spec says, what it was sent kept in order.
class Desk {
  readonly sent: Envelope[] = [];
  onmessage?: (event: MessageEvent) => void;
  terminate() { /* nothing runs */ }
  postMessage(e: Envelope) { this.sent.push(e); }
  answer(kind: Request['kind'], how: { value?: unknown; error?: string }) {
    const id = this.sent.findLast(e => e.request.kind === kind)!.id;
    this.onmessage?.({ data: { kind: 'reply', id, ...how } } as MessageEvent);
  }
  get kinds() { return this.sent.map(e => e.request.kind); }
}
const live: EngineClient[] = [], turn = () => Bun.sleep(0);
const desk = () => {
  const worker = new Desk(), client = new EngineClient(() => undefined, worker as unknown as Worker);
  live.push(client);
  return { worker, client };
};
afterEach(() => { for (const c of live.splice(0)) { c.terminate(); } KeptStart.from(undefined); });

describe('a first frame kept', () => {
  it('is the answers it was told as, its timing no part of them', async () => {
    const kept = await read(stored());
    expect(kept?.setting).toEqual(answers.setting);
    expect(kept?.frame.timing).toBeUndefined();
    expect(FirstKept.said(kept!.frame)).toBe(FirstKept.said(answers.frame));
    expect(FirstKept.said({ ...answers.frame, title: 'The moor' } as Frame)).not.toBe(FirstKept.said(answers.frame));
  });
  it('is none for other content, another start, or where it will not read', async () => {
    expect(await read(stored('c2', 'c1'))).toBeUndefined();
    expect(await read(stored('c2', 'c2'))).toBeUndefined();
    expect(await read(stored(), { seed: 'moor', apart: true })).toBeUndefined();
    const other = stored(), broken = stored();
    other.kept.set('c1-a', other.kept.get('c1-p')!);
    expect(await read(other)).toBeUndefined();
    broken.kept.set('c1-a', broken.kept.get('c1-a')!.slice(0, 40));
    expect(await read(broken)).toBeUndefined();
    expect(await read(memory())).toBeUndefined();
  });
});
describe('a press on it before the engine is ready', () => {
  it('is asked of the engine after its start, in order, and answered by it', async () => {
    const { worker, client } = desk(), said: string[] = [];
    const start = client.start(ask => FirstKept.asked(of, ask));
    void client.request({ kind: 'perform', command: 'go' }).then(v => said.push(String(v)));
    void client.request({ kind: 'story' }).then(v => said.push(String(v)));
    worker.answer('world', { value: 1 }); await turn();
    worker.answer('creation', { value: 2 }); await turn();
    expect(worker.kinds).toEqual(['world', 'creation', 'set-out']);
    worker.answer('set-out', { value: answers.frame });
    expect((await start).frame).toEqual(answers.frame);
    await turn();
    expect(worker.kinds).toEqual(['world', 'creation', 'set-out', 'perform', 'story']);
    expect(said).toEqual([]);
    worker.answer('perform', { value: 'gone' }); worker.answer('story', { value: 'told' }); await turn();
    expect(said).toEqual(['gone', 'told']);
    void client.request({ kind: 'receipts' });
    expect(worker.kinds.at(-1)).toBe('receipts');
  });
  it('is still asked where the start fails, and a second start waits for the first', async () => {
    const { worker, client } = desk();
    const start = client.start(ask => FirstKept.asked(of, ask));
    const second = client.start(ask => ask<string>({ kind: 'seed' }));
    void client.request({ kind: 'story' });
    worker.answer('world', { error: 'no country' });
    expect(await start.catch(String)).toBe('Error: no country');
    await turn();
    expect(worker.kinds).toEqual(['world', 'seed']);
    worker.answer('seed', { value: 'moor' });
    expect(await second).toBe('moor');
    await turn();
    expect(worker.kinds).toEqual(['world', 'seed', 'story']);
  });
});
// The page's own opening over a worker that answers when the spec says: Set out now pressed on the seed the site names,
// its three questions answered, the last with the frame given.
const setOut = async (store: Memory & SnapshotStore, own: Frame, query = '') => {
  const { worker, client } = desk(), drawn: unknown[] = [];
  const app = { state: { phase: 'begin' } as AppState, props: { query: new URLSearchParams(query) }, engine: client,
    setState(patch: Partial<AppState>) {
      this.state = { ...this.state, ...patch };
      if (patch.frame) { drawn.push(patch.frame.title); }
    } };
  KeptStart.from(store);
  Object.assign(app, { charts: new ChartHeld(app as unknown as ReaderApp) });
  const opening = new ReaderOpening(app as unknown as ReaderApp);
  opening.anew('ford'); opening.beginAs('set-out-now');
  for (let i = 0; i < 20; i++) { await turn(); }
  const before = [...drawn];
  for (const kind of ['world', 'creation', 'set-out'] as const) {
    worker.answer(kind, { value: { ...answers, frame: own }[kind === 'world' ? 'setting' : kind === 'creation' ? kind
      : 'frame'] });
    await turn(); await turn();
  }
  return { app, before, drawn, kinds: worker.kinds };
};
describe('Set out now on a world whose first frame is kept', () => {
  // In a fight, so that the page asks nothing of the place these frames do not carry.
  const frame = { title: 'The ford', combat: {}, leaf: {}, timing: { engine: 9 } } as unknown as Frame;
  const store = () => {
    const s = stored();
    s.kept.set('c1-a', FirstKept.written(of, { ...answers, frame }));
    return s;
  };
  it('draws it before the engine answers, and the engine\'s own, the same, changes nothing', async () => {
    const { app, before, drawn, kinds } = await setOut(store(), { ...frame, timing: undefined });
    expect(before).toEqual(['The ford']);
    expect(drawn).toEqual(['The ford']);
    expect(app.state.phase).toBe('play');
    expect(kinds.filter(k => k !== 'ahead')).toEqual(['world', 'creation', 'set-out']);
    expect(KeptStart.held).toBe(true);
  });
  it('gives way to the engine\'s frame should that ever say another thing', async () => {
    const { drawn } = await setOut(store(), { ...frame, title: 'The moor' });
    expect(drawn).toEqual(['The ford', 'The moor']);
    expect(KeptStart.held).toBe(false);
  });
  it('waits on the engine where none is kept for it, or the address asks another start', async () => {
    const stale = store();
    stale.kept.set('index', stale.kept.get('index')!.replace('c1', 'c0'));
    for (const how of [await setOut(stale, frame), await setOut(store(), frame, 'origin=kin')]) {
      expect(how.before).toEqual([]);
      expect(how.drawn).toEqual(['The ford']);
      expect(KeptStart.held).toBeUndefined();
    }
  });
});
// The page's start (ReaderApp.booted), which whoever asks the engine whether it is idle waits on first: over only once
// the country a new life begins in has been asked for, or idle was said with nothing yet begun and Set out now pressed
// on it waited the whole drawing (nightly 51003655881: 7.7 s in WebKit, where 0.3 had stood).
describe('the page\'s start', () => {
  it('is over once the country a new life begins in is asked for', async () => {
    const { worker, client } = desk();
    const app = { state: { phase: 'title' } as AppState, props: { query: new URLSearchParams() }, engine: client,
      setState(patch: Partial<AppState>) { this.state = { ...this.state, ...patch }; } };
    let over = false;
    void new ReaderOpening(app as unknown as ReaderApp).boot().then(() => { over = true; });
    worker.answer('catalog', { value: { campaigns: [] } });
    for (let i = 0; i < 5; i++) { await turn(); }
    expect([worker.kinds, over]).toEqual([['catalog', 'seed'], false]);
    worker.answer('seed', { value: 'moor' });
    for (let i = 0; i < 5; i++) { await turn(); }
    expect([worker.kinds, over]).toEqual([['catalog', 'seed', 'ahead'], true]);
  });
});
