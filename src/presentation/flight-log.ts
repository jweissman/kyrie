// The flight recorder's log (OR-9661, for the owner's iPad hang, OR-9660): each request's passage across the five
// boundaries the owner named (command, runtime, projection, transport, presentation), with what else the page saw (a
// long task or a gap on its thread, the worker's beat missed, an error), as the page keeps it in the browser's storage
// and the crystal ball tells it after a reload. Pure: the page keeps it (web/reader/flight-recorder.ts), this reads it.
// t: milliseconds since the page's session began; e: the event; id: the request's; k: its kind, or what is said of the
// event; ms: a length (a gap's, a stall's), or a heap's size in MB.
export interface FlightEvent { t: number; e: string; id?: number; k?: string; ms?: number }
// A session as kept: its number, when it began (wall clock, ms), and its events in order.
export interface FlightSession { s: number; began: number; events: FlightEvent[] }
export class FlightLog {
  // Each event's boundary, by the five the owner named: the page sends (command), the worker takes it up (transport),
  // the host handles it and the session does it (runtime), the frame is built (projection), the reply leaves the worker
  // and reaches the page (transport back), and the page commits and paints it (presentation).
  static readonly boundaries: Record<string, string> = {
    sent: 'command', received: 'transport', handle: 'runtime', enact: 'runtime', enacted: 'runtime',
    project: 'projection', projected: 'projection', handled: 'runtime', replied: 'transport back',
    answered: 'transport back', failed: 'transport back', committed: 'presentation', painted: 'presentation' };
  // As kept: one short array an event, so that a ring of hundreds stays small (a few dozen bytes each).
  static packed(e: FlightEvent): (string | number)[] {
    const row: (string | number)[] = [Math.round(e.t), e.e];
    if (e.id !== undefined || e.k !== undefined || e.ms !== undefined) { row.push(e.id ?? 0); }
    if (e.k !== undefined || e.ms !== undefined) { row.push(e.k ?? ''); }
    if (e.ms !== undefined) { row.push(Math.round(e.ms)); }
    return row;
  }
  static unpacked(row: readonly unknown[]): FlightEvent {
    const [t, e, id, k, ms] = row as [number, string, number?, string?, number?];
    return { t, e, ...id ? { id } : {}, ...k ? { k } : {}, ...ms !== undefined ? { ms } : {} };
  }
  // The request a session ended on: the last sent that was never answered, else none.
  static unanswered(events: readonly FlightEvent[]): FlightEvent | undefined {
    const done = new Set(events.filter(e => e.e === 'answered' || e.e === 'failed').map(e => e.id));
    return events.filter(e => e.e === 'sent' && !done.has(e.id)).at(-1);
  }
  // Whether a session ended with a request unanswered, or said a stall (kept apart as the hung session).
  static hung(events: readonly FlightEvent[]): boolean {
    return !!FlightLog.unanswered(events) || events.some(e => e.e === 'stalled');
  }
  // What the crystal ball says of a session that has ended: the request it ended on, the last boundary that request
  // crossed and how long after it was sent, and the session's last sign of life.
  static ended(session: FlightSession): string {
    const events = session.events, last = events.at(-1);
    if (!last) { return `session ${session.s}: nothing recorded`; }
    const open = FlightLog.unanswered(events);
    if (!open) {
      return `session ${session.s} ended with every request answered; its last event ${last.e} at ${FlightLog.ms(last.t)}`;
    }
    // Its passage in the order it was recorded, never by its stamps: the worker's are its own clock's, brought to the
    // page's, and a skew or a coarse timer (a slow machine; a device's) had set them before the send and lost them.
    const passage = events.slice(events.indexOf(open) + 1).filter(e => e.id === open.id), at = passage.at(-1) ?? open;
    const stall = events.filter(e => e.e === 'stalled').at(-1);
    return `session ${session.s} ended with request ${open.id} (${open.k ?? '?'}) unanswered, at the ${
      FlightLog.boundaries[at.e] ?? at.e} boundary (${at.e}), ${FlightLog.ms(Math.max(0, at.t - open.t))} after it was sent; `
      + `the page's last sign of life ${FlightLog.ms(last.t - open.t)} after it (${last.e})`
      + `${stall ? `; stalled ${stall.k ?? ''} at ${FlightLog.ms(stall.t - open.t)}` : ''}`;
  }
  // A session's events one a line, as the crystal ball shows them and Copy takes them.
  static lines(session: FlightSession): string[] {
    return [`session ${session.s} began ${new Date(session.began).toISOString()}`, ...session.events.map(e =>
      `${String(Math.round(e.t)).padStart(8)} ${e.e}${e.id ? ` #${e.id}` : ''}${e.k ? ` ${e.k}` : ''}`
      + `${e.ms !== undefined ? ` ${Math.round(e.ms)} ${e.e === 'heap' ? 'MB' : 'ms'}` : ''}`)];
  }
  static ms(ms: number): string { return `${Math.round(ms)} ms`; }
}
