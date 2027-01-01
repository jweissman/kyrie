import { describe, expect, test } from 'bun:test';
import { ArenaRests } from '../../web/arenas/arena-rests';

// A late frame is made good by one in which nothing is drawn (OR-14205), and by no more than one.
class Screen {
  // The frames rested in, of so many at sixty a second. late: how long after its time each came that did.
  static rests(frames: number, late: Readonly<Record<number, number>>, took = 2): number[] {
    const rests = new ArenaRests(), out: number[] = [];
    let now = 1000;
    for (let i = 0; i < frames; i++) {
      now += 16.7 + (late[i] ?? 0);
      if (rests.due(now)) { out.push(i); } else { rests.done(took, true); }
    }
    return out;
  }
}
describe('the frame rested in', () => {
  test('comes once after one that was late, when three have been in time, and never where all are', () => {
    expect(Screen.rests(400, {})).toEqual([]);
    expect(Screen.rests(400, { 50: 17 })).toEqual([53]);
    expect(Screen.rests(400, { 50: 17, 52: 40 })).toEqual([55]);
  });
  test('is not taken again within a second, nor where every frame is late', () => {
    const [first, second, ...more] = Screen.rests(400, { 50: 17, 70: 17 });
    expect([first, second! > 53 + 55, more]).toEqual([53, true, []]);
    expect(Screen.rests(400, {}, 15)).toEqual([]);
  });
  test('comes too after one that only began late, something before it having run over', () => {
    const rests = new ArenaRests();
    expect([1, 2, 3, 4, 5, 6].map(i => rests.due(1000 + i * 16.7, i === 2 ? 6 : 0.5)))
      .toEqual([false, false, false, false, true, false]);
  });
  test('is not owed by one who has been still since', () => {
    const rests = new ArenaRests();
    for (const now of [100, 117, 180]) { rests.due(now); }
    rests.done(2, false);
    expect([500, 517, 534, 551, 568].map(now => rests.due(now))).toEqual([false, false, false, false, false]);
  });
});
