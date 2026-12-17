import { describe, expect, it } from 'bun:test';
import { FlightRecorder } from '../../web/reader/flight-recorder';
import { FlightLog } from '../../src/presentation/flight-log';

// The flight recorder (OR-9661; the owner's iPad hang, OR-9660): kept in the browser's storage as it happens, so that
// after a reload the crystal ball says where the last session stopped: the request, the boundary it last crossed, how
// long after it was sent; and the session that hung kept apart, though the page is reloaded again.
class Shelf {
  readonly kept = new Map<string, string>();
  getItem(key: string) { return this.kept.get(key) ?? null; }
  setItem(key: string, value: string) { this.kept.set(key, value); }
}
describe('the flight recorder, read after a reload', () => {
  it('says the request the last session ended on, the boundary it last crossed, and how long after it was sent', () => {
    const shelf = new Shelf(); FlightRecorder.storage = shelf;
    FlightRecorder.begin('iPad');
    const at = performance.now();
    FlightRecorder.sent(7, { kind: 'perform', command: 'go:north' });
    FlightRecorder.worker({ kind: 'flight', id: 7, b: 'received', at: performance.timeOrigin + at + 2 });
    FlightRecorder.worker({ kind: 'flight', id: 7, b: 'enact', at: performance.timeOrigin + at + 5 });
    for (let i = 0; i < 40; i++) { FlightRecorder.record({ e: 'gap', ms: 1200 }, at + 10 + i); }
    FlightRecorder.flush();
    FlightRecorder.begin('iPad'); // reloaded
    const told = FlightRecorder.told();
    expect(told).toContain('request 7 (perform go:north) unanswered, at the runtime boundary (enact)');
    expect(told).toMatch(/enact\), \d+ ms after it was sent/);
    expect(FlightRecorder.previous?.events.filter(e => e.e === 'gap')).toHaveLength(40);
    FlightRecorder.sent(1, { kind: 'about' }); FlightRecorder.record({ e: 'answered', id: 1 }); FlightRecorder.flush();
    FlightRecorder.begin('iPad'); // and again: the session that hung kept apart
    expect(FlightRecorder.told()).toContain('the last that hung: session 1 ended with request 7');
  });
  it("follows a request's passage in the order it was recorded, though the worker's clock reads before the send", () => {
    // The worker's stamps are its clock's, brought to the page's: a skew (or a slow machine between the page's stamp
    // and the worker's) had read them as before the send, and the passage stopped at "sent", not "enact".
    const shelf = new Shelf(); FlightRecorder.storage = shelf;
    FlightRecorder.begin('iPad');
    const at = performance.now() + 50;
    FlightRecorder.sent(9, { kind: 'perform', command: 'wait' });
    FlightRecorder.worker({ kind: 'flight', id: 9, b: 'received', at: performance.timeOrigin + at - 60 });
    FlightRecorder.worker({ kind: 'flight', id: 9, b: 'enact', at: performance.timeOrigin + at - 58 });
    FlightRecorder.flush();
    FlightRecorder.begin('iPad');
    expect(FlightRecorder.told())
      .toContain('request 9 (perform wait) unanswered, at the runtime boundary (enact), 0 ms after');
  });
  it('keeps its ring within ten segments of thirty-two, the oldest let go', () => {
    const shelf = new Shelf(); FlightRecorder.storage = shelf;
    FlightRecorder.begin('');
    for (let i = 0; i < 1000; i++) { FlightRecorder.record({ e: 'frame' }); }
    FlightRecorder.flush(); FlightRecorder.begin('');
    expect(FlightRecorder.previous!.events.length).toBeLessThanOrEqual(FlightRecorder.segments * FlightRecorder.size);
    expect(FlightRecorder.previous!.events.length).toBeGreaterThan((FlightRecorder.segments - 1) * FlightRecorder.size);
    expect([...shelf.kept.values()].join('').length).toBeLessThan(40_000);
  });
  it('troubles nothing where the browser refuses its storage', () => {
    FlightRecorder.storage = { getItem: () => { throw new Error('SecurityError'); },
      setItem: () => { throw new Error('QuotaExceededError'); } };
    expect(() => { FlightRecorder.begin(''); FlightRecorder.record({ e: 'frame' }); FlightRecorder.flush(); }).not.toThrow();
    expect(FlightRecorder.told()).toContain('no session before this one');
  });
  it('says a session every request of which was answered as such', () => {
    expect(FlightLog.ended({ s: 3, began: 0, events: [{ t: 0, e: 'sent', id: 1, k: 'about' },
      { t: 4, e: 'answered', id: 1 }] })).toBe('session 3 ended with every request answered; its last event answered at 4 ms');
  });
});
