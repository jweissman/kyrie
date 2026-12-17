import type { Request } from '../../src/creation/protocol';
import { FlightRecorder } from './flight-recorder';

// A request the page waits on: its kind, when it was sent (performance.now()), and whether a frame has come since
// (a fight's opening answers its act, whose request stays open until the fight is over: EngineGuard).
export interface Watched { kind: Request['kind']; at: number; framed?: boolean }
// The engine stalled: silent (no word from the worker at all, not even its beat: dead, or busy past all reason), or
// a request unanswered past its bound while the worker still beats (wedged in a wait that never ends, or its answer
// lost).
export interface Stall { why: 'silent' | 'unanswered'; id: number; kind: string; ms: number }

// The page's watchdog over its engine (OR-9661; the owner's iPad hang, OR-9660): the page had waited on each request
// with no deadline, so a worker that died or wedged without an error left the stage held, refusing every press, for
// ever. Checked each second while anything is waited on; a stall is recorded and told (onStall), and told again as over
// once the worker answers. It never rejects what is waited on: the player chooses to wait or to begin again.
export class EngineWatchdog {
  // In milliseconds: silence before the first beat (the engine's script read and compiled: 12 s at a quarter of a
  // desktop's speed, OR-09) and after it; a beat missed, recorded; an act unanswered, and a start (a world drawn).
  static bounds = { booting: 60_000, silent: 15_000, missed: 5_000, act: 20_000, start: 60_000, check: 1_000 };
  static readonly starts = new Set<Request['kind']>(['begin', 'set-out', 'resume', 'world', 'ahead', 'seed', 'setting',
    'catalog', 'creation', 'preview', 'travel', 'checkpoint', 'ready']);
  // Waited on for as long as it takes, by its nature: the engine idle (automation's).
  static readonly unbounded = new Set<Request['kind']>(['idle']);
  onStall?: (stall: Stall | undefined) => void;
  private heard = performance.now();
  private beaten = false;
  private missed = false;
  private stall?: Stall;
  private timer?: ReturnType<typeof setInterval>;
  constructor(private readonly waiting: ReadonlyMap<number, Watched>) {}
  // Anything from the worker: it is alive. A beat is only that.
  heardFrom(beat: boolean) {
    this.heard = performance.now();
    if (beat) { this.beaten = true; }
    if (beat && this.missed) { this.missed = false; FlightRecorder.record({ e: 'beat-back' }); }
  }
  // Something now waited on: watched until nothing is.
  watch() {
    this.timer ??= setInterval(() => { this.check(); }, EngineWatchdog.bounds.check);
  }
  stop() { clearInterval(this.timer); this.timer = undefined; }
  check(now = performance.now()) {
    if (!this.waiting.size) { this.stop(); this.told(undefined); return; }
    const b = EngineWatchdog.bounds, quiet = now - this.heard;
    if (this.beaten && !this.missed && quiet > b.missed) {
      this.missed = true; FlightRecorder.record({ e: 'beat-missed', ms: quiet }, now);
    }
    this.told(this.stalled(now, quiet));
  }
  private stalled(now: number, quiet: number): Stall | undefined {
    const b = EngineWatchdog.bounds, entries = [...this.waiting];
    if (quiet > (this.beaten ? b.silent : b.booting)) {
      const [id, w] = entries[0]!;
      return { why: 'silent', id, kind: w.kind, ms: quiet };
    }
    for (const [id, w] of entries) {
      if (w.framed || EngineWatchdog.unbounded.has(w.kind)) { continue; }
      const bound = EngineWatchdog.starts.has(w.kind) ? b.start : b.act;
      if (now - w.at > bound) { return { why: 'unanswered', id, kind: w.kind, ms: now - w.at }; }
    }
    return undefined;
  }
  private told(stall: Stall | undefined) {
    if (!stall === !this.stall) { if (stall) { this.stall = stall; } return; }
    this.stall = stall;
    if (stall) { FlightRecorder.record({ e: 'stalled', id: stall.id, k: `${stall.why} ${stall.kind}`, ms: stall.ms }); }
    else { FlightRecorder.record({ e: 'unstalled' }); }
    this.onStall?.(stall);
  }
  get stalledNow(): Stall | undefined { return this.stall; }
}
