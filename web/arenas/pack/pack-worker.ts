/// <reference lib="webworker" />
import { Kyrie } from '../../../src/Kyrie';
import { PackTelling, type PackAsked } from '../../../src/presentation/pack-told';
import { HallPack } from '../../../src/survival/hall-pack';
import { WorkerAbilities } from '../../engine/worker-abilities';
import type { PackSaid } from './pack-page';

// The engine's end of the pack's page (OR-14294), in a worker of its own: the creature, the game's own acts upon it,
// and how it stands after each.
class PackWorker {
  private static readonly scope = self as unknown as DedicatedWorkerGlobalScope;
  private static pack?: PackTelling;
  private static say(not?: string): void {
    this.scope.postMessage({ told: this.pack!.told, ...not && { not } } satisfies PackSaid);
  }
  static hear(this: void, { data }: MessageEvent<PackAsked>): void { PackWorker.say(PackWorker.pack!.does(data)); }
  static start(): void {
    WorkerAbilities.given();
    Kyrie.boot({ store: false });
    this.pack = new PackTelling(HallPack.mage());
    this.scope.onmessage = PackWorker.hear;
  }
}
PackWorker.start();
