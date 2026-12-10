// A journey leg's time by what it does (OR-8443), each method's own time alone: a method timed within another timed
// one is charged to itself, not to the one that called it, so that the parts add up to the leg and none is counted
// twice. Taken only while a leg is open (open, close); what no timed method takes is the leg's glue (the session's,
// the journey's own bookkeeping). A method's part is its part's: the five the owner named (13 December).
type Fn = (...a: unknown[]) => unknown;
// What is timed: an object's method, the part it is charged to, and (where one method serves several parts, as Costs'
// stages do) the part its arguments say.
export interface Timed { on: object; method: string; part: string; by?: (a: unknown[]) => string | undefined }
interface Frame { name: string; part: string; resumed: number; entered: number }
// ms: its own time alone; whole: its time with what it called (a method entered again within itself counted in each).
export interface Charge { part: string; name: string; ms: number; calls: number; whole: number }

export class JourneyLedger {
  private readonly stack: Frame[] = [];
  private open = false;
  // What each wrapped method was, to be put back (unwrap).
  private readonly originals: { on: Record<string, unknown>; method: string; f: unknown }[] = [];
  // A leg's charges: each method's own time and calls, by its name.
  private charges = new Map<string, Charge>();
  static readonly glue = 'the leg\'s glue (the session and the journey, no part named)';
  // Each method replaced by one that times it, while a leg is open; it says if one is missing (renamed, gone).
  wrap(timed: readonly Timed[]): void {
    for (const t of timed) {
      const on = t.on as Record<string, unknown>, f = on[t.method];
      if (typeof f !== 'function') { throw new Error(`No method ${t.method} to time (${t.part})`); }
      this.originals.push({ on, method: t.method, f });
      on[t.method] = new Proxy(f as Fn, { apply: this.applied.bind(this, t) });
    }
  }
  // Every method as it was before it was wrapped, the last wrapped first.
  unwrap(): void {
    for (const o of this.originals.reverse()) { o.on[o.method] = o.f; }
    this.originals.length = 0;
  }
  begin(): void { this.open = true; this.charges = new Map(); this.stack.push(this.frame('leg', JourneyLedger.glue)); }
  end(): Map<string, Charge> {
    const leg = this.stack.pop(), now = performance.now();
    // The leg's whole is its span: what every part was charged adds up to it.
    if (leg) { this.charge(leg, now); this.calls(leg, now); }
    this.open = false;
    return this.charges;
  }
  // A frame begun at the very moment the one it is within was charged to, so that no time falls between them (a
  // collection there had gone uncharged: CI's player contracts read a leg's parts 8 to 21 ms short of it).
  private frame(name: string, part: string, now = performance.now()): Frame {
    return { name, part, resumed: now, entered: now };
  }
  private applied(t: Timed, f: Fn, self: unknown, a: unknown[]): unknown {
    if (!this.open) { return Reflect.apply(f, self, a); }
    const part = t.by?.(a) ?? t.part, now = performance.now(), parent = this.stack.at(-1);
    if (parent) { this.charge(parent, now); }
    const frame = this.frame(t.method, part, now); this.stack.push(frame);
    let out: unknown;
    try { out = Reflect.apply(f, self, a); } catch (e) { this.leave(frame); throw e; }
    if (out instanceof Promise) { return out.finally(this.leave.bind(this, frame)); }
    this.leave(frame);
    return out;
  }
  // A method returned: its own time charged, and the one it was called within resumed.
  private leave(frame: Frame): void {
    const now = performance.now(), at = this.stack.lastIndexOf(frame);
    if (at < 0) { return; }
    this.charge(frame, now); this.calls(frame, now); this.stack.splice(at, 1);
    const parent = this.stack.at(-1); if (parent) { parent.resumed = now; }
  }
  private entry(frame: Frame): Charge {
    const key = `${frame.part}\u0000${frame.name}`;
    let c = this.charges.get(key);
    if (!c) { c = { part: frame.part, name: frame.name, ms: 0, calls: 0, whole: 0 }; this.charges.set(key, c); }
    return c;
  }
  private charge(frame: Frame, now: number): void { this.entry(frame).ms += now - frame.resumed; frame.resumed = now; }
  private calls(frame: Frame, now: number): void {
    const c = this.entry(frame); c.calls++; c.whole += now - frame.entered;
  }
}
