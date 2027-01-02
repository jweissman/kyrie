import { describe, expect, test } from 'bun:test';
import type { Receipt, Standing } from '../src/survival/hall-types';
import { HallMarks } from '../web/arenas/hall/hall-marks';
import { HallTaken } from '../web/arenas/hall/hall-taken';
import { HallPlay } from '../web/arenas/hall/hall-play';
import { HallRats } from '../web/arenas/hall/hall-rats';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { HallRules } from '../web/arenas/hall/hall-rules';
import type { Said, Told, Trod } from '../web/arenas/hall/hall-told';
import { HallUnder } from '../web/arenas/hall/hall-under';
import { HallParts } from '../src/survival/hall-parts';
import { HandWalk } from '../web/arenas/hall/hand-walk';
import { ArenaGround } from '../web/arenas/arena-ground';

// The hand in the plain hall (OR-13983, OR-14205): whoever it walks goes in the frame that reads it, and waits for
// nothing.
class Far {
  onmessage: ((e: MessageEvent<Said>) => void) | null = null;
  readonly told: Told[] = [];
  postMessage(told: Told): void { this.told.push(told); }
  // What happened, in a run that stands so, with rats where they are told to be.
  tells(receipts: readonly Receipt[], rats: readonly number[] = [], how: Partial<Standing> = {}): void {
    this.says({ receipts, rats: Float32Array.from(rats), you: { ...Far.fresh, ...how } });
  }
  static readonly fresh: Standing = { tick: 0, hp: 5, of: 5, level: 1, got: 0, needs: 4, pace: HandWalk.full,
    ready: 0, bleeds: false, panes: [], orbs: [], balls: [], likenesses: [] };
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
    expect(worker.told).toEqual([{ key: 'one', calling: 'mage' }]);
    worker.says({ ready: Far.fresh });
    for (let i = 0; i < 60; i++) { play.on(frame, { asked: i === 10 ? [{ does: 'strike' }] : [], heading: [0, -1] }); }
    expect(worker.trod.length).toBeWithin(29, 31);
    expect(worker.trod.filter(t => t.strikes)).toHaveLength(1);
    for (const [i, { at }] of worker.trod.entries()) { if (i) { expect(at[1]).toBeLessThan(worker.trod[i - 1]!.at[1]);
      } }
  });
  test('sees a bolt come to a rat before the rat falls, and a spark is then where it was', () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one')), at = [30, 14] as const;
    worker.says({ ready: Far.fresh });
    worker.tells([], [3, ...at]);
    worker.tells([{ kind: 'looses', bolt: 1, ability: 'magic_missile', by: 'you', to: 'rat-3', at: start, tick: 1,
      parts: HallParts.none },
      { kind: 'lands', bolt: 1, on: 'rat-3', at, tick: 9 }, { kind: 'falls', who: 'rat-3', at, tick: 9 },
      { kind: 'leaves', spark: 1, at, tick: 9 }]);
    play.on(frame, { asked: [] });
    expect([play.bolts.all.length, play.done.fell]).toEqual([1, 0]);
    for (let i = 0; i < 4; i++) { play.on(frame, { asked: [] }); }
    expect(play.arm).toBe(1);
    for (let i = 0; i < 26; i++) { play.on(frame, { asked: [] }); }
    expect([play.bolts.all.length, play.done.fell]).toEqual([0, 1]);
    expect(play.sparks.all.get(1)!.at).toEqual(at);
    worker.tells([{ kind: 'comes', spark: 1, tick: 40 }]);
    for (let i = 0; i < 30; i++) { play.on(frame, { asked: [] }); }
    expect(play.sparks.all.size).toBe(0);
  });
  test('shows each point that is lost, of a bite or of a wound, and for a moment only', () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one'));
    const lost = (harm: number, by: string): Receipt => ({ kind: 'harms', tick: 3, who: 'you', by, with: by, harm, had: 20,
      most: 20, kills: false });
    worker.says({ ready: Far.fresh });
    worker.tells([lost(1, 'melee'), lost(12, 'bleed')]);
    play.on(frame, { asked: [] });
    expect(play.hurts.all.map(h => [h.digits, h.wound])).toEqual([[[1], false], [[1, 2], true]]);
    // The edge of the page comes up with it, is held by another, and goes again; and it never comes and goes by turns.
    const edge = [play.hurts.edge];
    for (let i = 0; i < 180; i++) {
      if (i < 60 && i % 12 === 0) { worker.tells([lost(1, 'melee')]); }
      play.on(frame, { asked: [] });
      edge.push(play.hurts.edge);
    }
    const most = edge.indexOf(edge.reduce((a, b) => Math.max(a, b)));
    expect(edge[most]).toBeGreaterThan(0.95);
    expect(edge.slice(20, 60).every(e => e > 0.8)).toBe(true);
    expect([play.hurts.all, edge.at(-1)]).toEqual([[], 0]);
  });
  test('stands still with everything else while a spell is chosen, tells the choice once, and goes as quick as it is told',
    () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one'));
    worker.says({ ready: Far.fresh });
    worker.tells([{ kind: 'level', level: 2, offers: { spells: ['web', 'flaming_sphere', 'burning_hands'] }, tick: 1 }]);
    play.on(frame, { asked: [] });
    const { at } = play.walk, told = worker.trod.length;
    for (let i = 0; i < 30; i++) { play.on(frame, { asked: [{ does: 'strike' }], heading: [1, 0] }); }
    expect([play.walk.at, worker.trod.length]).toEqual([at, told]);
    play.takes(3);
    expect(play.still).toBe(true);
    play.takes(0);
    worker.tells([{ kind: 'learns', spell: 'web', tick: 1 }], [], { pace: 9 });
    for (let i = 0; i < 31; i++) { play.on(frame, { asked: [], heading: [1, 0] }); }
    expect(worker.trod.filter(t => t.takes === 0)).toHaveLength(1);
    expect([play.taken, far(play.walk.at, at) > HandWalk.full / 2 + 0.5]).toEqual([['Web'], true]);
  });
  test('ends with the run, and begins another from the same place', () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one'));
    worker.says({ ready: Far.fresh });
    for (let i = 0; i < 9; i++) { play.on(frame, { asked: [], heading: [1, 0] }); }
    worker.tells([{ kind: 'ends', by: 'blow', who: 'rat-1', about: 1, tick: 5 }], [1, 9, 9]);
    play.on(frame, { asked: [] });
    expect([play.over?.who, play.rats.all.size]).toEqual(['rat-1', 1]);
    play.opens('two');
    expect([play.over, play.rats.all.size, play.walk.at]).toEqual([undefined, 0, ground.stood(start)]);
    expect(worker.told.at(-1)).toEqual({ key: 'two', calling: 'mage' });
    // What was still said of the run before is let go.
    worker.tells([{ kind: 'ends', by: 'blow', who: 'rat-1', about: 1, tick: 6 }]);
    play.on(frame, { asked: [] });
    expect(play.over).toBeUndefined();
  });
  test('asks for the signature once its ring is full, and not before', () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one')),
      asked = [{ does: 'signature' }] as const;
    worker.says({ ready: Far.fresh });
    worker.tells([], [], { ready: 0.9 });
    for (let i = 0; i < 600; i++) { play.on(frame, { asked }); }
    expect([play.ready, worker.trod.filter(t => t.signs)]).toEqual([0.9, []]);
    worker.tells([], [], { ready: 1 });
    for (let i = 0; i < 4; i++) { play.on(frame, { asked }); }
    expect(worker.trod.filter(t => t.signs).length).toBeGreaterThan(0);
  });
  test('carries a rat by the frame from each place it is told at to the next, and lays it dead where it was seen',
    () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one'));
    worker.says({ ready: Far.fresh });
    for (const x of [5, 5.1, 5.2]) {
      worker.tells([], [7, x, 6]);
      for (let i = 0; i < 2; i++) { play.on(frame, { asked: [] }); }
    }
    expect(play.rats.where('rat-7')![0]).toBeWithin(5.15, 5.21);
    worker.tells([{ kind: 'falls', who: 'rat-7', at: [5.2, 6], tick: 9 }]);
    play.on(frame, { asked: [] });
    expect([play.done.fell, play.rats.all.get(7)!.dead !== undefined]).toEqual([1, true]);
  });
});
describe('a run in the hall as a painter is told of it', () => {
  test('tells whoever draws it whether a rat runs or stands, and how far down one is that has fallen', () => {
    const rats = new HallRats();
    const told = (x: number): void => { rats.told(new Float32Array([7, x, 6, 0, 0])); rats.on(frame * 2); };
    for (const x of [5, 5.1, 5.2]) { told(x); }
    const rat = rats.all.get(7)!, seen = [HallRats.runs(rat), HallRats.down(rat)];
    for (let i = 0; i < 6; i++) { told(5.2); }
    seen.push(HallRats.runs(rat));
    rats.falls('rat-7');
    rats.on(100);
    const falling = HallRats.down(rat);
    rats.on(300);
    expect([...seen, falling > 0 && falling < 1, HallRats.down(rat)]).toEqual([true, 0, false, true, 1]);
  });
  test('keeps where a bolt broke and how the rat it met was struck, for whoever draws effects', () => {
    const worker = new Far(), play = new HallPlay(new HallRules(worker, 'one')), [x, y] = start;
    worker.says({ ready: Far.fresh });
    const loosed = { kind: 'looses', bolt: 1, ability: 'magic missile', by: 'you', to: 'rat-7', at: start, tick: 1,
      parts: HallParts.none };
    worker.tells([loosed as Receipt], [7, x + 3, y]);
    play.on(frame, { asked: [] });
    worker.tells([{ kind: 'lands', bolt: 1, on: 'rat-7', at: [x + 3, y], tick: 9 }], [7, x + 3, y]);
    for (let i = 0; i < 20 && !play.bolts.broken.length; i++) { play.on(frame, { asked: [] }); }
    const rat = play.rats.all.get(7)!;
    worker.tells([{ kind: 'harms', who: 'rat-7', by: 'you', with: 'magic_missile', way: [1, 0], harm: 1, had: 2, most: 2,
      kills: false, tick: 10 }], [7, x + 3, y]);
    play.on(frame, { asked: [] });
    const { over, lights } = HallTaken.shown(play, false);
    expect([over.some(p => p.of === 'bit'), lights.length]).toEqual([true, 1]);
    expect(rat.struck!.way[0]).toBeGreaterThan(0.9);
    play.on(50, { asked: [] });
    expect(HallMarks.hurt(rat)).toBeWithin(0.1, 0.9);
    for (let i = 0; i < 100; i++) { play.on(frame, { asked: [] }); }
    expect([HallTaken.shown(play, false).over, HallMarks.hurt(rat)]).toEqual([[], 1]);
  });
  // There are leaves over all that is past the ninth square; the mage stands at the fifth.
  test('has the leaves thinned for each living rat that is near, and its line drawn over them (OR-14059)', () => {
    const rats = new HallRats(), lines = Array.from({ length: 16 }, () => ({}) as HTMLCanvasElement);
    rats.told(new Float32Array([1, 8, 6, 0, 0, 2, 10, 6, 0, 0, 3, 10, 6, 0, 0, 4, 30, 6, 0, 0]));
    rats.falls('rat-3');
    rats.all.get(4)!.facing = -5.25 * 2 * Math.PI;
    const leaves = { laid: () => ({ tiles: [], over: [], things: [] }),
      hides: ([x]: readonly [number, number]) => x > 9 };
    expect(HallUnder.near(rats, [5, 6])).toEqual([[8, 6], [10, 6]]);
    const all = [[0, 0], [40, 40]] as const;
    expect(HallUnder.lines(rats, leaves, { unit: 40, lines }, [[0, 0], [20, 40]])).toHaveLength(1);
    expect(HallUnder.lines(rats, leaves, { unit: 40, lines }, all).map(({ at, key }) => [at[0] + at[2] / 2, key]))
      .toEqual([[10, 'hall/line/0/40'], [30, 'hall/line/12/40']]);
    expect(HallUnder.lines(rats, { laid: leaves.laid }, { unit: 40, lines }, all)).toEqual([]);
  });
});
