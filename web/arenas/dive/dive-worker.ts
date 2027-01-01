/// <reference lib="webworker" />
import { Virtues } from '../../../src/virtues/virtues';
import { Kyrie } from '../../../src/Kyrie';
import { WorkerAbilities } from '../../engine/worker-abilities';
import { DiveTale } from '../../../src/dive/dive-tale';
import type { Said, Told } from '../../../src/dive/dive-told';

// The rules of the dive, in a worker of their own. The virtues are installed for this worker's fights alone (Virtues):
// they are the laboratory's, and nothing of the game's has them (DR-592, DR-234).
class DiveWorker {
  private static readonly scope = self as unknown as DedicatedWorkerGlobalScope;
  private static tale?: DiveTale;
  private static trying = false;
  private static say(this: void, said: Said): void { DiveWorker.scope.postMessage(said); }
  static hear(this: void, { data }: MessageEvent<Told>): void {
    Virtues.within(() => {
      if ('takes' in data) { DiveWorker.tale?.takes(data.takes); return; }
      DiveWorker.tale = new DiveTale(data.key, DiveWorker.say);
      DiveWorker.tale.begins();
    });
    if (!DiveWorker.trying) { DiveWorker.trying = true; setTimeout(DiveWorker.tries); }
  }
  // What is tried with other dice, one throw at a time, so that an answer is heard between any two.
  private static tries(this: void): void {
    DiveWorker.trying = Virtues.within(() => !!DiveWorker.tale?.tried());
    if (DiveWorker.trying) { setTimeout(DiveWorker.tries); }
  }
  static start(): void {
    WorkerAbilities.given();
    Kyrie.boot({ store: false });
    this.scope.onmessage = DiveWorker.hear;
    this.say({ ready: true });
  }
}
DiveWorker.start();
