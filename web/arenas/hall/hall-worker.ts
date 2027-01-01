/// <reference lib="webworker" />
import { Kyrie } from '../../../src/Kyrie';
import { HallRun } from '../../../src/survival/hall-run';
import { WorkerAbilities } from '../../engine/worker-abilities';
import { HallRats } from './hall-rats';
import { HallRoom, type Floor } from './hall-room';
import type { Said, Told } from './hall-told';

// The rules of the hall, in a worker of their own (OR-14202): told where whoever plays has been, it says what came of
// it. The page never waits for it: until it is ready they walk, and nothing goes off.
class HallWorker {
  private static readonly scope = self as unknown as DedicatedWorkerGlobalScope;
  private static run?: HallRun;
  // The hall, and its ground, kept for the next run there.
  private static floor: Floor = HallRoom.room();
  private static ground = HallRoom.ground(HallWorker.floor);
  private static say(said: Said, over: Transferable[] = []): void { this.scope.postMessage(said, over); }
  private static opened(key: string): HallRun {
    return new HallRun(key, this.ground, this.floor);
  }
  static hear(this: void, { data }: MessageEvent<Told>): void {
    if ('key' in data) { HallWorker.open(data.key, data.floor); return; }
    const { run } = HallWorker;
    if (!run) { return; }
    const receipts = data.trod.flatMap(({ at, ...hand }) => run.on(at, hand)), rats = HallWorker.rats(run);
    HallWorker.say({ receipts, you: run.standing, rats }, [rats.buffer]);
  }
  private static rats({ fight: { foes } }: HallRun): Float32Array<ArrayBuffer> {
    return Float32Array.from(foes.flatMap(foe => HallRats.telling(foe)));
  }
  // Another is begun first for a few seconds and thrown away, so that the first bolt of this one is not the slowest.
  private static open(key: string, floor?: Floor): void {
    if (floor) { [this.floor, this.ground] = [floor, HallRoom.ground(floor)]; }
    const { start } = this.floor;
    if (!this.run) {
      const first = this.opened('first');
      for (let i = 0; i < 120; i++) { first.on(start, i === 60 ? { strikes: true, signs: [start[0], 0] } : {}); }
    }
    this.run = this.opened(key);
    this.say({ ready: this.run.standing });
  }
  static start(): void {
    WorkerAbilities.given();
    Kyrie.boot({ store: false });
    this.scope.onmessage = HallWorker.hear;
  }
}
HallWorker.start();
