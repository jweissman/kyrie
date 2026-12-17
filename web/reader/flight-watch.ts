import { FlightRecorder } from './flight-recorder';

// What the page's own thread saw, for the flight recorder (OR-9661): an error or a promise rejected and never caught,
// the page hidden and shown again, a long task where the browser reports one (Chromium; WebKit has none), and a gap:
// the checker's tick come late by a second or more, which every browser shows. Every few seconds the head is told the
// page is still alive, so that a page that hung says when it last was.
export class FlightWatch {
  private static ticking?: ReturnType<typeof setInterval>;
  static start(scope: Window = window) {
    if (FlightWatch.ticking !== undefined) { return; }
    scope.addEventListener('error', e => { FlightRecorder.record({ e: 'error', k: FlightWatch.said(e.error ?? e.message) }); });
    scope.addEventListener('unhandledrejection', e => {
      FlightRecorder.record({ e: 'rejection', k: FlightWatch.said(e.reason) });
    });
    scope.document.addEventListener('visibilitychange', () => {
      FlightRecorder.record({ e: scope.document.hidden ? 'hidden' : 'shown' }); FlightWatch.last = performance.now();
    });
    scope.addEventListener('pagehide', () => { FlightRecorder.record({ e: 'pagehide' }); });
    FlightWatch.longTasks();
    FlightWatch.last = performance.now();
    FlightWatch.ticking = setInterval(FlightWatch.tick, FlightRecorder.tick);
  }
  private static last = 0;
  private static ticks = 0;
  // Late by a gap or more, while the page is seen (a hidden page's timers are slowed, and say nothing).
  private static tick(this: void) {
    const now = performance.now(), late = now - FlightWatch.last - FlightRecorder.tick;
    FlightWatch.last = now;
    if (typeof document !== 'undefined' && document.hidden) { return; }
    if (late >= FlightRecorder.gap) { FlightRecorder.record({ e: 'gap', ms: late }, now); }
    if (++FlightWatch.ticks % 10 === 0) { FlightRecorder.alive(); }
    if (FlightWatch.ticks % 60 === 0) { FlightWatch.heap(); }
  }
  // The page's heap each half minute, where the browser tells it (Chromium's performance.memory; WebKit tells none,
  // nor does any browser tell a worker's): MB used, k its kind.
  private static heap() {
    const memory = (performance as { memory?: { usedJSHeapSize: number } }).memory;
    if (memory) { FlightRecorder.record({ e: 'heap', k: 'page', ms: memory.usedJSHeapSize / 1048576 }); }
  }
  private static longTasks() {
    try {
      new PerformanceObserver(list => {
        for (const t of list.getEntries()) {
          if (t.duration >= 200) { FlightRecorder.record({ e: 'longtask', ms: t.duration }, t.startTime); }
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch { /* WebKit reports none: the gaps say it */ }
  }
  private static said(error: unknown): string {
    return (error instanceof Error ? `${error.name}: ${error.message}` : String(error)).slice(0, 160);
  }
}
