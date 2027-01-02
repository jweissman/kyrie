import { expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallRun } from '../src/survival/hall-run';
import { HallSpace } from '../src/survival/hall-space';
import type { Place, Receipt } from '../src/survival/hall-types';
import { ArenaGround } from '../web/arenas/arena-ground';
import { HallPlay } from '../web/arenas/hall/hall-play';
import { HallRats } from '../web/arenas/hall/hall-rats';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { HallRules, type Far } from '../web/arenas/hall/hall-rules';
import type { Said, Told, Trod } from '../web/arenas/hall/hall-told';

// A run as the page plays it is the run that is played with no page: one that went wrong there can be gone through
// again from its key and what the page told.
const begun = (key: string): HallRun =>
  new HallRun(key, Object.assign(new ArenaGround(HallRoom.arena()), { size: HallRoom.size }), HallRoom);
// The rules by the page's side, answering as their worker does (HallWorker).
class Near implements Far {
  onmessage: ((e: MessageEvent<Said>) => void) | null = null;
  readonly trod: Trod[] = [];
  readonly receipts: Receipt[] = [];
  private run?: HallRun;
  postMessage(told: Told): void {
    if ('key' in told) { this.run = begun(told.key); this.says({ ready: this.run.standing }); return; }
    if (!('trod' in told)) { return; }
    const run = this.run!, receipts = told.trod.flatMap(({ at, ...hand }) => run.on(at, hand));
    this.trod.push(...told.trod);
    this.receipts.push(...receipts);
    this.says({ receipts, you: run.standing,
      rats: Float32Array.from(run.fight.foes.flatMap(HallRats.telling)) });
  }
  private says(data: Said): void { this.onmessage!({ data } as MessageEvent<Said>); }
}

test('a run of uneven frames, some of them late, goes by even ticks, and is the same when it is played back', () => {
  const near = new Near(), play = new HallPlay(new HallRules(near, 'run-5')), frames = [17, 16, 50, 7, 33, 17, 50, 50];
  for (let i = 0; i < 2400 && !play.over; i++) {
    const turn = i < 1200 ? i / 40 : 1;
    play.on(frames[i % frames.length]!, { asked: i % 200 ? [] : [{ does: 'signature' }],
      heading: [Math.cos(turn), Math.sin(turn)] });
    if (play.offers && i % 9 === 0) { play.takes(0); }
  }
  const { trod, receipts } = near, steps = trod.slice(1).map(({ at }, i) => HallSpace.far(at, trod[i]!.at));
  expect(receipts.length).toBeGreaterThan(200);
  // A wall that puts them out of itself may add a hundredth to a step.
  const level = receipts.filter(r => r.kind === 'level').length + 1;
  const pace = HallCast.pace(level, HallCast.you([0, 0]).fighter);
  expect(steps.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(pace * 1.01 / HallClock.ticks);
  // A rat bites no more than once in a round, however many frames there are to it.
  const bites = new Map<string, number>();
  for (const r of receipts) {
    if (r.kind !== 'swings') { continue; }
    expect(r.tick - (bites.get(r.who) ?? -Infinity)).toBeGreaterThanOrEqual(HallClock.ticks);
    bites.set(r.who, r.tick);
  }
  expect(bites.size).toBeGreaterThan(0);
  const again = begun('run-5');
  expect(trod.flatMap(({ at, ...hand }: { at: Place }) => again.on(at, hand))).toEqual(receipts);
});
