import { describe, expect, test } from 'bun:test';
import type { Receipt } from '../src/survival/hall-types';
import { HallPlay } from '../web/arenas/hall/hall-play';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { HallRules } from '../web/arenas/hall/hall-rules';
import type { Said, Told, Trod } from '../web/arenas/hall/hall-told';
import { HandWalk } from '../web/arenas/hall/hand-walk';
import { ArenaGround } from '../web/arenas/arena-ground';

// The hand in the plain hall (OR-13983, OR-14205): whoever it walks goes in the frame that reads it, and waits for
// nothing.
class Far {
  onmessage: ((e: MessageEvent<Said>) => void) | null = null;
  readonly told: Told[] = [];
  postMessage(told: Told): void { this.told.push(told); }
  says(said: Said): void { this.onmessage!({ data: said } as MessageEvent<Said>); }
  get trod(): Trod[] { return this.told.flatMap(t => 'trod' in t ? t.trod : []); }
}
const ground = new ArenaGround(HallRoom.arena()), { start } = HallRoom, frame = 1000 / 60,
  full = HandWalk.full * frame / 1000;
const far = ([x, y]: readonly [number, number], [tx, ty]: readonly [number, number]): number => Math.hypot(x - tx,
  y - ty);

describe('the hand in the plain hall', () => {
  test('moves whoever it walks in the first frame, at their full pace, and lets them stand in the first without it',
    () => {
    const walk = new HandWalk(ground, start);
    expect(walk.on(frame, [1, 0])).toBe(true);
    expect(far(walk.at, start)).toBeCloseTo(full, 6);
    walk.on(frame, [1, 1]);
    const at = walk.at;
    expect(walk.on(frame)).toBe(false);
    expect(walk.at).toEqual(at);
  });
  test('goes as far in a second however many frames there are to it', () => {
    for (const rate of [30, 60, 144]) {
      const walk = new HandWalk(ground, start);
      for (let i = 0; i < rate; i++) { walk.on(1000 / rate, [-1, 0]); }
      expect(far(walk.at, start), `${rate} a second`).toBeCloseTo(HandWalk.full, 3);
    }
  });
  test('sends them round a wall to the very place, and never through it', () => {
    const walk = new HandWalk(ground, [36, 12]), to = walk.to([41, 12])!;
    let long = 0;
    for (let i = 0; i < 600 && walk.goal; i++) {
      const was = walk.at;
      walk.on(frame);
      long += far(was, walk.at);
      expect(far(walk.at, ground.stood(walk.at))).toBeLessThan(0.02);
    }
    expect(far(walk.at, to)).toBeLessThan(0.02);
    expect(long).toBeGreaterThan(8);
  });
  test('walks them before the rules are ready, and the rules then hear of each tick once, and of a blow once', () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one'));
    for (let i = 0; i < 30; i++) { play.on(frame, { asked: [], heading: [0, 1] }); }
    expect(far(play.walk.at, start)).toBeCloseTo(HandWalk.full / 2, 3);
    expect(worker.told).toEqual([{ key: 'one', rats: 0 }]);
    worker.says({ ready: { hp: 4 } });
    for (let i = 0; i < 60; i++) { play.on(frame, { asked: i === 10 ? [{ does: 'strike' }] : [], heading: [0, -1] }); }
    expect(worker.trod.length).toBeWithin(29, 31);
    expect(worker.trod.filter(t => t.strikes)).toHaveLength(1);
    for (const [i, { at }] of worker.trod.entries()) { if (i) { expect(at[1]).toBeLessThan(worker.trod[i - 1]!.at[1]);
      } }
  });
  test('uses the straw by walking up to it and striking, and bare floor for nothing', () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one'));
    worker.says({ ready: { hp: 4 } });
    play.on(frame, { asked: [{ does: 'use', at: [34, 22] }] });
    expect(play.walk.goal).toBeUndefined();
    play.on(frame, { asked: [{ does: 'use', at: [30, 13] }] });
    for (let i = 0; i < 120; i++) { play.on(frame, { asked: [] }); }
    expect(play.far).toBeWithin(0.7, 1.31);
    expect(worker.trod.filter(t => t.strikes)).toHaveLength(1);
  });
  test('sees a bolt come to the straw before it tells what the rules said of it, and the straw then rocks', () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one'));
    const event = { type: 'damage', amount: 4, target: 'straw' } as Extract<Receipt, { kind: 'rules' }>['event'];
    worker.says({ ready: { hp: 4 } });
    worker.says({ rats: new Float32Array(), receipts: [
      { kind: 'looses', bolt: 1, ability: 'magic_missile', by: 'you', to: 'straw', at: start, tick: 1 },
      { kind: 'lands', bolt: 1, on: 'straw', at: HallRoom.straw, tick: 9 }, { kind: 'rules', event, tick: 9 }] });
    play.on(frame, { asked: [] });
    expect([play.bolts.all.length, play.done.met]).toEqual([1, 0]);
    for (let i = 0; i < 4; i++) { play.on(frame, { asked: [] }); }
    expect(play.arm).toBe(1);
    for (let i = 0; i < 26; i++) { play.on(frame, { asked: [] }); }
    expect([play.bolts.all.length, play.done.met, play.done.harm]).toEqual([0, 1, 4]);
    expect(play.straw.since).toBeLessThan(400);
  });
  test('asks for the signature once it is rested, and not before', () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one')),
      asked = [{ does: 'signature' }] as const;
    worker.says({ ready: { hp: 4 } });
    worker.says({ rats: new Float32Array(), receipts: [{ kind: 'signs', rests: 10, tick: 1 }] });
    play.on(frame, { asked: [] });
    expect(play.ready).toBeLessThan(0.01);
    for (let i = 0; i < 300; i++) { play.on(frame, { asked }); }
    expect(play.ready).toBeCloseTo(0.5, 1);
    expect(worker.trod.filter(t => t.signs)).toEqual([]);
    for (let i = 0; i < 310; i++) { play.on(frame, { asked }); }
    expect(worker.trod.filter(t => t.signs).length).toBeGreaterThan(0);
  });
  test('carries a rat by the frame from each place it is told at to the next, and lays it dead where it was seen',
    () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one'));
    worker.says({ ready: { hp: 4 } });
    for (const x of [5, 5.1, 5.2]) {
      worker.says({ receipts: [], rats: Float32Array.of(7, x, 6) });
      for (let i = 0; i < 2; i++) { play.on(frame, { asked: [] }); }
    }
    expect(play.rats.where('rat-7')![0]).toBeWithin(5.15, 5.21);
    worker.says({ receipts: [{ kind: 'falls', who: 'rat-7', tick: 9 }], rats: new Float32Array() });
    play.on(frame, { asked: [] });
    expect([play.done.fell, play.rats.all.get(7)!.dead !== undefined]).toEqual([1, true]);
  });
});
