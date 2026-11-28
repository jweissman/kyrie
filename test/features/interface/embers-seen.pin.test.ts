import { afterEach, describe, expect, it } from 'bun:test';
import { EmberLoop } from '../../../web/reader/ember-loop';

// Feature pins: see test/features/choice/consequence.pin.test.ts. The embers drawn only while seen (OR-2224): put away
// (another tab, the window hidden) the field stops and its frames are let go, and seen again it goes on where it was,
// never leaping; let go of (the page that drew it gone), nothing of it runs or listens.
const hidden = { now: false };
const listeners = new Map<string, () => void>();
const frames = new Map<number, (now: number) => void>();
let serial = 0;
const was = { document: globalThis.document, window: globalThis.window, ResizeObserver: globalThis.ResizeObserver,
  frames: EmberLoop.frames };
const install = () => {
  const doc = { get visibilityState() { return hidden.now ? 'hidden' : 'visible'; },
    addEventListener: (k: string, f: () => void) => listeners.set(k, f),
    removeEventListener: (k: string) => listeners.delete(k) };
  const observer = { observe: () => undefined, disconnect: () => undefined };
  Object.assign(globalThis, { document: doc, window: { devicePixelRatio: 1 },
    ResizeObserver: function ResizeObserver() { return observer; } });
  EmberLoop.frames = { request: go => { frames.set(++serial, go); return serial; },
    cancel: id => { frames.delete(id); } };
};
const run = (now: number) => { const due = [...frames.values()]; frames.clear(); due.forEach(go => go(now)); };
const show = (put: boolean) => { hidden.now = put; listeners.get('visibilitychange')?.(); };
const canvas = { clientWidth: 1280, clientHeight: 800, width: 0, height: 0, getContext: () => null } as unknown as
  HTMLCanvasElement;

describe('Interface › The embers drawn only while seen', () => {
  afterEach(() => {
    Object.assign(globalThis, { document: was.document, window: was.window, ResizeObserver: was.ResizeObserver });
    EmberLoop.frames = was.frames;
  });
  it('stops while the page is put away and goes on where it was, never leaping', () => {
    install();
    const done = EmberLoop.attach(canvas);
    expect(EmberLoop.running).toBe(true);
    run(1000); run(1016);
    const t = EmberLoop.field.t;
    show(true);
    expect([EmberLoop.running, frames.size]).toEqual([false, 0]);
    show(false);
    // Back after a long while: the first frame takes no time, the next a frame's.
    run(60000); run(60016);
    expect(EmberLoop.field.t - t).toBeCloseTo(0.016, 3);
    done();
    expect([EmberLoop.running, frames.size, listeners.size]).toEqual([false, 0, 0]);
  });
});
