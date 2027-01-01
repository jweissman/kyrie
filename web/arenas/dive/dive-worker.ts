/// <reference lib="webworker" />
import { Virtues } from '../../../scripts/balance/virtues';
import { Kyrie } from '../../../src/Kyrie';
import { WorkerAbilities } from '../../engine/worker-abilities';
import { DiveRun } from './dive-run';
import type { Said, Told } from './dive-told';

// The rules of the dive, in a worker of their own. The virtues are installed for this worker's fights alone (Virtues):
// they are the laboratory's, and nothing of the game's has them (DR-592, DR-234).
class DiveWorker {
  private static readonly scope = self as unknown as DedicatedWorkerGlobalScope;
  private static run?: DiveRun;
  private static say(this: void, said: Said): void { DiveWorker.scope.postMessage(said); }
  static hear(this: void, { data }: MessageEvent<Told>): void {
    Virtues.within(() => {
      if ('takes' in data) { DiveWorker.run?.takes(data.takes); return; }
      DiveWorker.run = new DiveRun(data.key, DiveWorker.say);
      DiveWorker.run.begins();
    });
  }
  static start(): void {
    WorkerAbilities.given();
    Kyrie.boot({ store: false });
    this.scope.onmessage = DiveWorker.hear;
    this.say({ ready: true });
  }
}
DiveWorker.start();
