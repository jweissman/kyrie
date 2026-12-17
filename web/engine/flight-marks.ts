import type { Message, Request, WorkerBoundary } from '../../src/creation/protocol';

// The worker's side of the flight recorder (OR-9661, the owner's iPad hang, OR-9660): each boundary a request crosses
// in the worker said to the page as it is crossed, so that a request that never comes back is known by the last one it
// crossed; and a beat each second, which a worker busy or dead does not send. Posted only in the page's worker (start):
// elsewhere (the terminal, a spec's host) a mark costs a test and nothing more.
export class FlightMarks {
  private static post?: (message: Message) => void;
  // The act under way, by its request's id: the host's marks are its, where requests overlap (a row attended to while
  // a command is done).
  private static acting = 0;
  static readonly acts = new Set<Request['kind']>(['perform', 'travel', 'begin', 'set-out', 'resume', 'fight',
    'creation', 'earn', 'unbind']);
  // The beat's interval (a spec's worker beats faster: test/support/watchdog-beat).
  static beat = 1000;
  private static beating?: ReturnType<typeof setInterval>;
  static start(post: (message: Message) => void) {
    FlightMarks.post = post;
    if (FlightMarks.beating === undefined) {
      post({ kind: 'beat', at: FlightMarks.now() });
      FlightMarks.beating = setInterval(() => post({ kind: 'beat', at: FlightMarks.now() }), FlightMarks.beat);
    }
  }
  // A request taken up: an act's id is the one the host's marks go by until another act is taken up.
  static received(id: number, request: Request) {
    if (FlightMarks.acts.has(request.kind)) { FlightMarks.acting = id; }
    FlightMarks.mark('received', id);
  }
  static mark(b: WorkerBoundary, id = FlightMarks.acting, note?: string) {
    FlightMarks.post?.({ kind: 'flight', id, b, at: FlightMarks.now(), ...note ? { note: note.slice(0, 160) } : {} });
  }
  // A frame built, its projection's boundaries marked either side (EngineGuard.settled).
  static projected<T>(build: () => T): T {
    FlightMarks.mark('project'); const built = build(); FlightMarks.mark('projected'); return built;
  }
  // What went wrong outside any request's answer, said as it happens (the page records it).
  static watch(scope: { addEventListener: (type: string, listener: (event: Event) => void) => void }) {
    scope.addEventListener('unhandledrejection', e => {
      const reason = (e as PromiseRejectionEvent).reason as unknown;
      FlightMarks.mark('rejection', FlightMarks.acting, reason instanceof Error ? reason.message : String(reason));
    });
    scope.addEventListener('messageerror', () => { FlightMarks.mark('messageerror'); });
  }
  static now(this: void): number { return performance.timeOrigin + performance.now(); }
}
