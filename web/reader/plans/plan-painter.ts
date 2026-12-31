import type { PlanAsk, PlanPainting, PlanWord } from './plans-main';

type Paint = (ask: PlanAsk) => PlanPainting;

// The page's side of the painter of floors (plans-main): a floor asked for, and its picture given when it is made. What
// was asked for before and is no longer wanted is never given.
export class PlanPainter {
  static readonly script = 'plans.js';
  private static readonly named = 'kyriePlans';
  private static worker?: Worker;
  private static serial = 0;
  private static waiting?: { ask: PlanAsk; done: (painting: PlanPainting) => void };
  static ask(asked: Omit<PlanAsk, 'id'>, done: (painting: PlanPainting) => void): () => void {
    const ask: PlanAsk = { id: ++this.serial, ...asked };
    this.waiting = { ask, done };
    if (this.here()) { this.within(); } else { this.beside(ask); }
    return this.dropped.bind(this, ask);
  }
  private static dropped(ask: PlanAsk): void { if (this.waiting?.ask === ask) { this.waiting = undefined; } }
  // The painter begun before anything is asked of it, where a floor may be opened soon: it learns its work while nobody
  // waits (PlanWarm). Where there can be no worker, nothing is done: the page would wait for it.
  static ready(): void { if (!this.worker && !this.here() && location.protocol !== 'file:') { this.beside('ready'); } }
  private static beside(word: PlanWord): void {
    try {
      if (!this.worker) {
        this.worker = new Worker(this.script);
        this.worker.onmessage = PlanPainter.heard;
        this.worker.onerror = PlanPainter.failed;
      }
      this.worker.postMessage(word);
    } catch { this.fetched(); }
  }
  private static heard(this: void, { data }: MessageEvent<PlanPainting>): void { PlanPainter.given(data); }
  private static failed(this: void): void {
    PlanPainter.worker?.terminate(); PlanPainter.worker = undefined;
    PlanPainter.fetched();
  }
  private static given(painting: PlanPainting): void {
    const { waiting } = this;
    if (waiting?.ask.id === painting.id) { this.waiting = undefined; waiting.done(painting); }
  }
  private static here(): Paint | undefined {
    return (globalThis as Record<string, unknown>)[this.named] as Paint | undefined;
  }
  // Where no worker may be started, as from file://: the same script read into the page, and the floor painted there
  // once what is asked beside it is drawn.
  private static fetched(): void {
    if (this.here()) { this.within(); return; }
    const tag = document.createElement('script');
    tag.src = this.script; tag.async = true;
    tag.addEventListener('load', () => { tag.remove(); PlanPainter.within(); });
    document.head.append(tag);
  }
  private static within(): void {
    requestAnimationFrame(() => { setTimeout(() => {
      const paint = PlanPainter.here(), ask = PlanPainter.waiting?.ask;
      if (paint && ask) { PlanPainter.given(paint(ask)); }
    }, 0); });
  }
}
