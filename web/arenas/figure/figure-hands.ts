import { Drawn, type Done, type Wanted } from './drawn';

// Those who draw the figures: a few workers, each with one picture at a time, so that what is asked for next is always
// what is wanted most by then. Where there are no workers the page draws one itself between two frames.
export class FigureHands {
  private readonly free: Worker[] = [];
  private readonly busy: Record<number, { done(d: Done): void; by?: Worker }> = {};
  private own = false;
  private next = 0;
  constructor(script = 'figure-worker.js', many = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 2))) {
    try {
      for (let i = 0; i < many; i++) { this.free.push(this.worker(script)); }
    } catch { this.own = true; }
  }
  private worker(script: string): Worker {
    const w = new Worker(script);
    w.addEventListener('message', ({ data: { id, done } }: MessageEvent<{ id: number; done: Done }>) => {
      const asked = this.busy[id];
      delete this.busy[id];
      this.free.push(w);
      asked?.done(done);
    });
    // One that cannot be had leaves the page to draw for itself.
    w.addEventListener('error', () => {
      this.own = true;
      this.free.length = 0;
      for (const id of Object.keys(this.busy)) { delete this.busy[Number(id)]; }
    });
    return w;
  }
  // Whether anybody can begin one now.
  get ready(): boolean { return this.own ? !Object.keys(this.busy).length : this.free.length > 0; }
  // Whether none is being drawn.
  get still(): boolean { return !Object.keys(this.busy).length; }
  ask(wanted: Wanted, done: (d: Done) => void): void {
    const id = this.next++, by = this.free.pop();
    this.busy[id] = { done, by };
    if (by) { by.postMessage({ id, wanted }); return; }
    setTimeout(() => { delete this.busy[id]; done(Drawn.of(wanted)); });
  }
}
