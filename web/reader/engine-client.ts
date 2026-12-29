import type { Envelope, Handed, Message, Request } from '../../src/creation/protocol';
import { Timings } from './timings';
import { FlightRecorder } from './flight-recorder';
import { EngineWatchdog, type Watched } from './engine-watchdog';

// sent: when the request left the page, on the clock the worker's own times share (timeOrigin + now); and what the
// watchdog reads of it (Watched).
interface Waiting extends Watched { resolve: (value: unknown) => void; reject: (error: Error) => void; sent: number }

// The page's side of the engine: requests go to the worker and come back as promises; frames, saves and progress
// the engine sends of its own accord go to the listener.
// The engine is its own script beside the page's (engine.js, see src/cli/site-build.ts), never inside it: inside, its
// 17 MB were compiled before the title could be drawn (OR-09: 2.9 s cold, 11.9 s at a quarter of the speed). Served,
// the worker loads it itself; from file://, where a worker may not be started from a file, it is read in as a script
// once the title is up and the worker started from its text. What is asked before it runs waits for it.
export class EngineClient {
  private worker?: Worker;
  private readonly queued: Envelope[] = [];
  private serial = 0;
  private readonly waiting = new Map<number, Waiting>();
  // Every request watched until it is answered (OR-9661): a worker silent or a request unanswered is told, never a
  // stage held for ever.
  readonly watchdog = new EngineWatchdog(this.waiting);
  // worker: the engine's, where the caller starts it (a spec of the watchdog's, with the real worker's code).
  constructor(private readonly listener: (message: Message) => void, worker?: Worker) {
    if (worker) { this.started(worker); return; }
    const begun = EngineClient.taken();
    if (begun) { this.started(begun); return; }
    try { this.started(new Worker(EngineClient.script)); } catch { EngineClient.drawn(this.read); }
  }
  static readonly script = 'engine.js';
  // The worker the page's first words of script began at its first paint (SiteBuild.early), by its name on the window,
  // and the mark it bears where it could not load; taken up once, where it loaded.
  static readonly begun = 'kyrieWorker';
  static readonly failed = 'kyrieFailed';
  private static taken(): Worker | undefined {
    const scope = typeof window === 'undefined' ? undefined : window as unknown as Record<string, unknown>;
    const w = scope?.[EngineClient.begun] as (Worker & Record<string, unknown>) | undefined;
    if (scope) { delete scope[EngineClient.begun]; }
    if (!w || w[EngineClient.failed]) { w?.terminate(); return undefined; }
    return w;
  }
  // Once the page has drawn its first frame (two frames on, then a turn of the loop: the title is up).
  private static drawn(then: () => void) {
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(then, 0)));
  }
  // What is asked while a start whose first frame is already drawn is still being answered (see start): held, in order.
  private held?: (() => void)[];
  // A start asked behind a first frame already drawn (KeptStart, OR-10400): its own requests go to the engine now, and
  // whatever else the page asks until it is answered is held and asked after it, in the order it was asked, so that a
  // press on that frame is the engine's to answer, never dropped. A start asked meanwhile waits its turn too.
  start<T>(asking: (ask: <A>(request: Request) => Promise<A>) => Promise<T>): Promise<T> {
    if (this.held) { return new Promise((resolve, reject) => {
      this.held!.push(() => { this.start(asking).then(resolve, reject); });
    }); }
    this.held = [];
    return asking(r => this.send(r)).finally(() => {
      const held = this.held ?? [];
      this.held = undefined;
      held.forEach(go => { go(); });
    });
  }
  request<T>(request: Request): Promise<T> {
    if (!this.held) { return this.send(request); }
    return new Promise((resolve, reject) => {
      this.held!.push(() => { this.request<T>(request).then(resolve, reject); });
    });
  }
  private send<T>(request: Request): Promise<T> {
    const id = ++this.serial;
    return new Promise<T>((resolve, reject) => {
      this.waiting.set(id, { resolve: resolve as (value: unknown) => void, reject, sent: EngineClient.now(),
        kind: request.kind, at: performance.now() });
      FlightRecorder.sent(id, request); this.watchdog.watch();
      const envelope = { id, request } satisfies Envelope;
      if (this.worker) { this.worker.postMessage(envelope); } else { this.queued.push(envelope); }
    });
  }
  // What the page fetched for the engine (KeptStart): sent at once, whatever is held behind a start, which reads it.
  readonly hand = (handed: Handed): void => {
    this.worker?.postMessage(handed, handed.bytes ? [handed.bytes] : []);
  };
  // The clock the worker's times are on: the page's performance.now() plus its timeOrigin is the same instant.
  private static now(): number { return performance.timeOrigin + performance.now(); }
  private started(worker: Worker) {
    this.worker = worker;
    worker.onmessage = this.receive;
    worker.onerror = this.failed;
    worker.onmessageerror = EngineClient.unread;
    this.queued.splice(0).forEach(e => worker.postMessage(e));
  }
  // A message from the worker that could not be read, recorded (OR-9661).
  private static unread(this: void) { FlightRecorder.record({ e: 'messageerror' }); }
  // From file://: the engine's script read in, which names its body (kyrieEngine) without running it in the page; then
  // the authored texts it was built with (AuthoredTexts), which a worker begun so could not fetch, and is begun with.
  private readonly read = () => {
    const scope = window as unknown as { kyrieEngine?: (() => void) & { texts: string }; kyrieTexts?: unknown };
    this.tag(EngineClient.script, () => {
      const body = scope.kyrieEngine;
      if (!body) { this.unloaded('The engine did not load'); return; }
      this.tag(body.texts, () => {
        this.started(new Worker(URL.createObjectURL(new Blob([`self.kyrieTexts=${JSON.stringify(scope.kyrieTexts)};`,
          `(${body.toString()})();`], { type: 'text/javascript' }))));
        delete scope.kyrieEngine; delete scope.kyrieTexts;
      });
    });
  };
  private tag(src: string, then: () => void) {
    const tag = document.createElement('script');
    tag.src = src; tag.async = true;
    tag.addEventListener('load', () => { tag.remove(); then(); });
    tag.onerror = this.unloaded.bind(this, 'The engine could not be loaded');
    document.head.append(tag);
  }
  private unloaded(message: string) { this.failed(new ErrorEvent('error', { message })); }
  private readonly receive = (event: MessageEvent<Message>) => {
    const message = event.data;
    this.watchdog.heardFrom(message.kind === 'beat');
    if (message.kind === 'beat') { return; }
    if (message.kind === 'flight') { FlightRecorder.worker(message); return; }
    if (message.kind === 'frame') { this.waiting.forEach(w => { w.framed = true; }); FlightRecorder.record({ e: 'frame' }); }
    if (message.kind !== 'reply') { this.listener(message); return; }
    FlightRecorder.record({ e: message.error === undefined ? 'answered' : 'failed', id: message.id });
    const waiting = this.waiting.get(message.id);
    this.waiting.delete(message.id);
    // The crossing, apart from the engine's own work (the owner, 13 December: does our profiling capture the
    // serialization across the boundary?): to the worker (sent, cloned, queued), in it, and back (cloned, received).
    if (waiting && message.at) {
      const [received, replied] = message.at;
      Timings.crossed({ to: received - waiting.sent, worker: replied - received, back: EngineClient.now() - replied });
    }
    if (message.error !== undefined) { waiting?.reject(new Error(message.error)); }
    else { waiting?.resolve(message.value); }
  };
  // A worker that fails to start or throws outside a request fails whatever is waiting on it.
  private readonly failed = (event: ErrorEvent) => {
    const error = new Error(event.message || 'The engine stopped');
    FlightRecorder.record({ e: 'worker-error', k: error.message.slice(0, 160) });
    this.waiting.forEach(w => w.reject(error));
    this.waiting.clear();
  };
  // The worker let go (the player's Begin again, after a stall; a spec's end): nothing more is watched.
  terminate() { this.watchdog.stop(); this.worker?.terminate(); }
}
