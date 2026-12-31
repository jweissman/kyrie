import { PlanRelief, type FloorPlan, type Picture } from 'kyr-cartographer';
import { PlanWarm } from './plan-warm';

// What is asked of the painter of floors, and what it answers. key: the same for the same floor drawn.
export interface PlanAsk { id: number; key: string; plan: FloorPlan; unit: number; here: string }
// 'ready': nothing is asked yet, but soon will be.
export type PlanWord = PlanAsk | 'ready';
export interface PlanPainting extends Picture { id: number }

// The painter of floors (PlanPainter), a script by itself beside the page's: run in a worker, so that nothing the page
// does waits for a picture; and from file://, where there is no worker, in the page, by its name on the window. The last
// floor painted is kept, and a step in it is only the lantern hung elsewhere.
class PlansMain {
  static readonly named = 'kyriePlans';
  private static last?: { key: string; relief: PlanRelief };
  private static asked?: PlanAsk;
  static paint(this: void, { id, key, plan, unit, here }: PlanAsk): PlanPainting {
    const drawn = `${key} ${unit}`;
    if (PlansMain.last?.key !== drawn) { PlansMain.last = { key: drawn, relief: new PlanRelief(plan, unit) }; }
    return { id, ...PlansMain.last.relief.picture(here) };
  }
  // Of several asked while one was painted, the last alone is painted.
  static hear(this: void, { data }: MessageEvent<PlanWord>): void {
    if (data === 'ready') { PlansMain.warm(0); return; }
    if (!PlansMain.asked) { setTimeout(PlansMain.answer, 0); }
    PlansMain.asked = data;
  }
  // One at a time, so that a floor asked for meanwhile is painted before the next; and no more once one has been.
  private static warm(done: number): void {
    if (done >= PlanWarm.times || PlansMain.last || PlansMain.asked) { return; }
    PlanWarm.paint(done);
    setTimeout(() => { PlansMain.warm(done + 1); }, 0);
  }
  private static answer(this: void): void {
    const ask = PlansMain.asked!;
    PlansMain.asked = undefined;
    const done = PlansMain.paint(ask);
    (self as unknown as Pick<Worker, 'postMessage'>).postMessage(done, [done.rgba.buffer]);
  }
}
if (typeof document === 'undefined') { self.onmessage = PlansMain.hear; }
else { (globalThis as Record<string, unknown>)[PlansMain.named] = PlansMain.paint; }
