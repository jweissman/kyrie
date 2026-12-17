import type { Message, Request } from '../../src/creation/protocol';
import { FlightLog, type FlightEvent, type FlightSession } from '../../src/presentation/flight-log';

// A segment of the ring as kept: the session it is of, when that began, and its events packed (FlightLog.packed).
interface Kept { s: number; began: number; ev: unknown[][] }
// Where the ring stands: the session writing, its segment, and when it was last alive (ms into it).
interface Head { s: number; seg: number; alive?: number }

// The flight recorder (OR-9661; the owner's iPad hang, OR-9660): every request's passage across the boundaries, and
// what else the page's thread saw, kept in the browser's storage as it happens, so that a page that hung, or a tab the
// system killed, is read after the reload by the crystal ball (OracleMark): the session before, and the last that
// ended with a request unanswered. A ring of segments, each one key (ten of thirty-two events): an event costs a packed
// row and, once a turn of the loop, one segment and the head written. Every write may be refused (a private window,
// storage full): the recorder then keeps only this session, in memory, and the game is never troubled by it.
export class FlightRecorder {
  static readonly prefix = 'kyrie.flight';
  static readonly segments = 10;
  static readonly size = 32;
  // A gap on the page's thread worth recording (the checker's tick late by this much), and the tick.
  static readonly gap = 1000;
  static readonly tick = 500;
  static storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = FlightRecorder.local();
  private static head: Head = { s: 1, seg: 0 };
  private static current: Kept = { s: 1, began: Date.now(), ev: [] };
  private static origin = 0;
  private static dirty = false;
  // The session before this one, and the last that ended with a request unanswered (FlightLog.hung).
  static previous?: FlightSession;
  static hung?: FlightSession;
  // This session's events, whole, while it lasts (the ring keeps the last of them).
  static readonly events: FlightEvent[] = [];
  // The last act sent: presentation's boundaries are its.
  static act = 0;
  private static local(): Storage | undefined {
    try { return globalThis.localStorage; } catch { return undefined; }
  }
  // The session begun: what the last left read, kept apart where it hung, and this one written after it.
  static begin(agent = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
    const head = FlightRecorder.read<Head>('head');
    FlightRecorder.origin = performance.now();
    FlightRecorder.previous = head ? FlightRecorder.session(head) : undefined;
    FlightRecorder.hung = FlightRecorder.read<Kept>('hung') ? FlightRecorder.unkept(FlightRecorder.read<Kept>('hung')!)
      : undefined;
    if (FlightRecorder.previous && FlightLog.hung(FlightRecorder.previous.events)) {
      const p = FlightRecorder.previous;
      FlightRecorder.write('hung', { s: p.s, began: p.began, ev: p.events.map(e => FlightLog.packed(e)) });
      FlightRecorder.hung = p;
    }
    const s = (head?.s ?? 0) + 1;
    FlightRecorder.head = { s, seg: head ? (head.seg + 1) % FlightRecorder.segments : 0 };
    FlightRecorder.current = { s, began: Date.now(), ev: [] }; FlightRecorder.moved = true;
    FlightRecorder.events.length = 0;
    FlightRecorder.record({ e: 'boot', k: agent.slice(0, 160) });
  }
  // The last session's events, from its segments in the order they were written, and its last sign of life.
  private static session(head: Head): FlightSession {
    const n = FlightRecorder.segments, events: FlightEvent[] = [];
    let began = 0;
    for (let i = 1; i <= n; i++) {
      const kept = FlightRecorder.read<Kept>(String((head.seg + i) % n));
      if (kept?.s !== head.s) { continue; }
      began = kept.began; events.push(...kept.ev.map(r => FlightLog.unpacked(r)));
    }
    if (head.alive !== undefined && head.alive > (events.at(-1)?.t ?? 0)) { events.push({ t: head.alive, e: 'alive' }); }
    return { s: head.s, began, events };
  }
  private static unkept(kept: Kept): FlightSession {
    return { s: kept.s, began: kept.began, events: kept.ev.map(r => FlightLog.unpacked(r)) };
  }
  // An event, at the page's time now unless given (ms of performance.now()).
  static record(event: Omit<FlightEvent, 't'>, at = performance.now()) {
    const e = { ...event, t: at - FlightRecorder.origin };
    FlightRecorder.events.push(e);
    if (FlightRecorder.events.length > FlightRecorder.segments * FlightRecorder.size * 4) {
      FlightRecorder.events.splice(0, FlightRecorder.segments * FlightRecorder.size);
    }
    if (FlightRecorder.current.ev.length >= FlightRecorder.size) {
      FlightRecorder.flush();
      FlightRecorder.head = { ...FlightRecorder.head, seg: (FlightRecorder.head.seg + 1) % FlightRecorder.segments };
      FlightRecorder.moved = true;
      FlightRecorder.current = { ...FlightRecorder.current, ev: [] };
    }
    FlightRecorder.current.ev.push(FlightLog.packed(e));
    if (!FlightRecorder.dirty) { FlightRecorder.dirty = true; queueMicrotask(FlightRecorder.flush); }
  }
  // Written at once, before anything else the page does could hang it: the segment, and the head where it has moved
  // (a session begun, a segment begun), so that an event costs one write.
  static flush(this: void) {
    FlightRecorder.dirty = false;
    FlightRecorder.write(String(FlightRecorder.head.seg), FlightRecorder.current);
    if (FlightRecorder.moved) { FlightRecorder.moved = false; FlightRecorder.write('head', FlightRecorder.head); }
  }
  private static moved = true;
  // Still alive (the checker's, every few seconds): the head says when, which a hang leaves behind.
  static alive() {
    FlightRecorder.head = { ...FlightRecorder.head, alive: Math.round(performance.now() - FlightRecorder.origin) };
    FlightRecorder.write('head', FlightRecorder.head);
  }
  // A frame committed to the page, and painted two frames on (presentation's boundaries), of the last act sent.
  static presented() {
    const id = FlightRecorder.act;
    FlightRecorder.record({ e: 'committed', id });
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(() => { FlightRecorder.record({ e: 'painted', id }); }));
    }
  }
  // A request sent (the command's boundary), with what it asks in a few words.
  static sent(id: number, request: Request) {
    const said = request.kind === 'perform' ? `perform ${request.command}`
      : request.kind === 'travel' ? `travel ${request.destination}` : request.kind;
    if (FlightRecorder.acts.has(request.kind)) { FlightRecorder.act = id; }
    FlightRecorder.record({ e: 'sent', id, k: said.slice(0, 80) });
  }
  static readonly acts = new Set<Request['kind']>(['perform', 'travel', 'begin', 'set-out', 'resume', 'earn']);
  // A boundary the worker crossed, its time on the shared clock brought onto the page's.
  static worker(m: Extract<Message, { kind: 'flight' }>) {
    FlightRecorder.record({ e: m.b, id: m.id, ...m.note ? { k: m.note } : {} }, m.at - performance.timeOrigin);
  }
  private static read<T>(key: string): T | undefined {
    try {
      const text = FlightRecorder.storage?.getItem(`${FlightRecorder.prefix}.${key}`);
      return text ? JSON.parse(text) as T : undefined;
    } catch { return undefined; }
  }
  private static write(key: string, value: unknown) {
    try { FlightRecorder.storage?.setItem(`${FlightRecorder.prefix}.${key}`, JSON.stringify(value)); } catch {
      /* storage refused: this session is kept in memory alone */
    }
  }
  // What the crystal ball says: how the session before ended, the last that hung where it was another, and the record
  // of each whole, with this session's own so far.
  static told(): string { return [...FlightRecorder.summary(), ...FlightRecorder.whole()].join('\n'); }
  // How the session before ended, and the last that hung where it was another: what is read first.
  static summary(): string[] {
    const { previous, hung } = FlightRecorder, parts: string[] = ['flight record (OR-9661)'];
    if (previous) { parts.push(`the last ${FlightLog.ended(previous)}`); }
    if (hung && hung.s !== previous?.s) { parts.push(`the last that hung: ${FlightLog.ended(hung)}`); }
    if (!previous && !hung) { parts.push('no session before this one was recorded in this browser'); }
    return parts;
  }
  // Each of those sessions whole, and this one's own so far.
  static whole(): string[] {
    const { previous, hung } = FlightRecorder, parts: string[] = [];
    for (const s of [hung && hung.s !== previous?.s ? hung : undefined, previous]) {
      if (s) { parts.push('', ...FlightLog.lines(s)); }
    }
    parts.push('', ...FlightLog.lines({ s: FlightRecorder.head.s, began: FlightRecorder.current.began,
      events: FlightRecorder.events.slice(-FlightRecorder.size * 2) }));
    return parts;
  }
}
