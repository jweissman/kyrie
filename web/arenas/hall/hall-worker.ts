/// <reference lib="webworker" />
import { Kyrie } from '../../../src/Kyrie';
import { HallCast } from '../../../src/survival/hall-cast';
import type { Receipt } from '../../../src/survival/hall-types';
import { WorkerAbilities } from '../../engine/worker-abilities';
import { ArenaGround } from '../arena-ground';
import { HallRoom } from './hall-room';
import type { Said, Told, Trod } from './hall-told';

// The rules of the hall, in a worker of their own (OR-14202): told where whoever plays has been, it says what came of
// it. The page never waits for it: until it is ready they walk, and nothing goes off.
class HallWorker {
  private static readonly scope = self as unknown as DedicatedWorkerGlobalScope;
  private static cast?: HallCast;
  private static say(said: Said, over: Transferable[] = []): void { this.scope.postMessage(said, over); }
  private static opened(key: string, rats: number): HallCast {
    const ground = Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size });
    return new HallCast(key, ground, HallRoom, rats);
  }
  static hear(this: void, { data }: MessageEvent<Told>): void {
    if ('key' in data) { HallWorker.open(data.key, data.rats); return; }
    const { cast } = HallWorker;
    if (!cast) { return; }
    const receipts = data.trod.flatMap(trod => HallWorker.tick(cast, trod)), rats = HallWorker.rats(cast);
    if (receipts.length || rats.length) { HallWorker.say({ receipts, rats }, [rats.buffer]); }
  }
  private static tick(cast: HallCast, { at, ...hand }: Trod): readonly Receipt[] {
    cast.fills();
    return cast.fight.on(at, hand);
  }
  private static rats({ fight: { foes } }: HallCast): Float32Array<ArrayBuffer> {
    const rats = foes.filter(f => f.pace);
    return Float32Array.from(rats.flatMap(({ fighter: { id }, at: [x, y] }) => [Number(id.slice(4)), x, y]));
  }
  // Another is fought first for a few seconds and thrown away, so that the first bolt of this one is not the slowest.
  private static open(key: string, rats: number): void {
    const { start } = HallRoom;
    if (!this.cast) {
      const first = this.opened('first', 10);
      for (let i = 0; i < 90; i++) { this.tick(first, { at: start,
        ...i === 60 && { strikes: true, signs: HallRoom.straw } }); }
    }
    this.cast = this.opened(key, rats);
    this.say({ ready: { hp: this.cast.fight.player.fighter.maxHp } });
  }
  static start(): void {
    WorkerAbilities.given();
    Kyrie.boot({ store: false });
    this.scope.onmessage = HallWorker.hear;
  }
}
HallWorker.start();
