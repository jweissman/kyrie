import { expect, test } from 'bun:test';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { HallWeaver } from '../scripts/survival/hall-weaver';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallSpace } from '../src/survival/hall-space';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { HallRoom } from '../web/arenas/hall/hall-room';

// The hand by which a place is measured goes round in it, and is not caught in the recess of a door (OR-14437): on the
// quay it stood in one for most of every run, until a club came down on it there.
test.each(['hall-of-the-tree', 'harbour-bay'])('who looks and turns is never still for long in %s', kind => {
  const room = HallRoom.sheet(kind, k => ArenaSheets.sheet(ArenaBook.all.laid(k, 'one')));
  const ground = HallRoom.ground(room), you = HallCast.you(room.start), by = you.pace / HallClock.ticks;
  const fight = new HallFight(kind, ground, you, { foes: [], slots: [] }), hand = new HallWeaver(ground, room.start);
  let at = room.start, aim = 0, still = 0, longest = 0;
  for (let i = 0; i < 40 * HallClock.ticks; i++) {
    if (i % 3 === 0) { aim = hand.aims(fight, at, you.pace); }
    const to = ground.stood([at[0] + Math.cos(aim) * by, at[1] + Math.sin(aim) * by], you.round);
    still = HallSpace.far(at, to) < by / 10 ? still + 1 : 0;
    longest = Math.max(longest, still);
    at = to;
  }
  expect(longest).toBeLessThan(HallClock.ticks / 2);
});
