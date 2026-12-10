import type { Frame } from '../../src/creation/protocol';

// How long the player waits: from the choice to the second frame painted after the engine's answer, with the
// engine's own share (the command, the screen, the telling) as it reports it. Kept for the session, for whoever
// measures (kyrieMono.inspect().timings), never shown.
// to, worker, back: the act's request crossing to the worker (sent, cloned, queued), its time there, and its answer
// crossing back (cloned, received): what the engine's own share leaves out (EngineClient's reply times).
export interface Crossing { to: number; worker: number; back: number }
export interface Timing { said: string; total: number; engine?: number; screen?: number; narrative?: number;
  render: number; crossing?: Crossing }
export class Timings {
  static readonly list: Timing[] = [];
  // Keeping the game in this browser after each command: from the engine's message to the page drawn again with it,
  // and how much the page was handed to keep (kyrieMono.inspect().keeps).
  static readonly keeps: { ms: number; size: number }[] = [];
  static kept(ms: number, size: number) {
    this.keeps.push({ ms: Math.round(ms), size });
    if (this.keeps.length > 200) { this.keeps.shift(); }
  }
  private static started?: { said: string; at: number };
  private static crossing?: Crossing;
  static chosen(said: string) { this.started = { said, at: performance.now() }; this.crossing = undefined; }
  // The latest request's crossing: the act's, where it is the one the act waited on.
  static crossed(c: Crossing) {
    this.crossing = { to: Math.round(c.to), worker: Math.round(c.worker), back: Math.round(c.back) };
  }
  static painted(frame: Frame) {
    const started = this.started;
    if (!started) { return; }
    this.started = undefined;
    const committed = performance.now();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const end = performance.now();
      this.list.push({ said: started.said, total: Math.round(end - started.at), ...frame.timing ?? {},
        render: Math.round(end - committed), ...this.crossing ? { crossing: this.crossing } : {} });
      if (this.list.length > 200) { this.list.shift(); }
    }));
  }
}
