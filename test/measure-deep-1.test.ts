import { expect, test } from 'bun:test';
import '../src/boot/preload';
import { HallClock } from '../src/survival/hall-clock';
import { HallDraws } from '../src/survival/hall-draws';
import { HallRun } from '../src/survival/hall-run';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { HallHand } from '../scripts/survival/hall-hand';
test('deep 1', () => {
  const room = HallRoom.told(ArenaSheets.sheet(ArenaBook.all.laid('hall-of-the-tree', 'one'))), ground = HallRoom.ground(room);
  for (let i = 1 * 24; i < 1 * 24 + 24; i++) {
    const run = new HallRun(`run-${i}`, ground, room), hand = new HallHand('weaves', run, ground, room.start), d = new HallDraws(`run-${i}:hand`);
    hand.home = room.start;
    while (!run.over && run.fight.tick < 330 * HallClock.ticks) { const { at, hand: h } = hand.next(() => d.of('takes', run.level)); run.on(at, h); }
    console.log('DEEP', i, run.level, Math.round(run.fight.tick / HallClock.ticks), JSON.stringify(run.pack.creature.state.charms), run.pack.sockets.map(s => s.spell ?? '-').join());
  }
  expect(1).toBe(1);
}, 3000000);
