/// <reference lib="webworker" />
import { Kyrie } from '../../../src/Kyrie';
import { BuildTelling, type BuildAsked } from '../../../src/presentation/build-told';
import { HallPack } from '../../../src/survival/hall-pack';
import { WorkerAbilities } from '../../engine/worker-abilities';
import type { BuildSaid } from './build-page';

// The engine's end of the pack's page (OR-14294), in a worker of its own: the creature, the game's own acts upon it,
// and how it stands after each.
class PackWorker {
  private static readonly scope = self as unknown as DedicatedWorkerGlobalScope;
  private static pack?: BuildTelling;
  private static say(not?: string): void {
    this.scope.postMessage({ told: this.pack!.told, ...not && { not } } satisfies BuildSaid);
  }
  static hear(this: void, { data }: MessageEvent<BuildAsked>): void { PackWorker.say(PackWorker.pack!.does(data)); }
  static start(): void {
    WorkerAbilities.given();
    Kyrie.boot({ store: false });
    this.pack = new BuildTelling(HallPack.mage());
    this.scope.onmessage = PackWorker.hear;
  }
}
PackWorker.start();
