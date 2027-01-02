import { describe, expect, test } from 'bun:test';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { HallCast } from '../src/survival/hall-cast';
import { HallFight } from '../src/survival/hall-fight';
import { HallLeft } from '../src/survival/hall-left';
import { HallSpace } from '../src/survival/hall-space';
import type { Body, Happening, Place } from '../src/survival/hall-types';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import type { Frame, Thing } from '../web/arenas/arena-painter';
import { HallHigh } from '../web/arenas/hall/hall-high';
import { HallRoom } from '../web/arenas/hall/hall-room';
import { WebGrounds } from '../web/arenas/hall/web-grounds';
import { WebHung } from '../web/effects/spells/web-hung';

// The king's court and his gardens over it, as the one floor that a fight is had on (DR-772, OR-14437).
const floor = (kind: string): ReturnType<typeof HallRoom.sheet> =>
  HallRoom.sheet(kind, k => ArenaSheets.sheet(ArenaBook.all.laid(k, 'one')));
const court = floor('kings-court'), ground = HallRoom.ground(court), high = ground.high!;
let many = 1;
const foe = (at: Place, { hp = 9000, pace = 0 } = {}): Body => {
  const one = HallCast.foe(many++, at);
  return { ...one, ...pace ? {} : { pace }, fighter: { ...one.fighter, hp, maxHp: hp } };
};
const begun = (foes: readonly Body[], at: Place, signs = true): HallFight => {
  const fight = new HallFight('one', ground, HallCast.you(at), { foes, slots: [],
    signature: HallCast.spells().signature });
  if (signs) { fight.slots.holds([], { signs: 'fireball' }); }
  return fight;
};
const gardens: Place = [7.6, 17];

describe('a fight on the terraces', () => {
  test('a web is hung in every place where there are fights, whether its floor is of one height or of several', () => {
    for (const kind of ['hall-of-the-tree', 'harbour-bay', 'wending-cross', 'kings-court', 'kings-court-gardens', 'grove-corner']) {
      const room = floor(kind), here = HallRoom.ground(room), [x, y] = room.start;
      for (const [i, by] of [0, 1, 2, 3].entries()) {
        const at: Place = [x + 3 * Math.cos(by * Math.PI / 2), y + 3 * Math.sin(by * Math.PI / 2)];
        expect(WebHung.hung(`web/${kind}/${i}`, new WebGrounds(here, at, 4)).ropes.length).toBeGreaterThan(6);
      }
    }
  });
  test('a web lies on the floor as high as it is there, and no rope of it goes over an edge or what stands', () => {
    for (const [i, at] of [gardens, [8.6, 11], [18, 11.5]].entries()) {
      const { ropes } = WebHung.hung(`web/${i}`, new WebGrounds(ground, at as Place, 4));
      expect([ropes.length > 12, ropes.every(r => r.laid)]).toEqual([true, true]);
      for (const { from, to, frays } of ropes) {
        for (let n = 0; n <= 20; n++) {
          const part = n / 20, on = (k: 0 | 1): number => from.at[k] + (to.at[k] - from.at[k]) * part;
          expect(!ground.stopped([on(0), on(1)]) || frays && part > 0.8).toBe(true);
        }
      }
    }
  });
  test('is on both floors, begun from either, and a stair goes evenly from the one to the other', () => {
    const above = floor('kings-court-gardens');
    expect([above.step, above.doors]).toEqual([court.step, court.doors]);
    expect([high(court.start), high(above.start), high([12, 20])]).toEqual([0, 2.4, 0]);
    expect(high([18, 11.5])).toBeWithin(0.9, 1.5);
    expect(ground.slows!([18, 11.5])).toBeLessThan(1);
  });
  test('has edges that nobody steps over, and that a bolt goes over from far enough', () => {
    expect(HallSpace.treads(ground, gardens, [11, 17])).toBe(false);
    expect(HallSpace.treads(ground, [18, 9], [18, 14.2])).toBe(true);
    expect(ground.clear([12, 17], gardens)).toBe(true);
    expect(ground.clear([9.5, 17], [8.3, 17])).toBe(false);
    // Over the fountain's rim, which is walked round.
    expect(HallSpace.treads(ground, [13, 19], [23, 19])).toBe(false);
  });
  test('whoever is up there comes down by the steps', () => {
    const one = foe(gardens, { pace: 1 }), you: Place = [11, 19], fight = begun([one], you, false);
    const stairs: number[] = [];
    for (let i = 0; i < 600 && HallSpace.far(one.at, you) > 1.5; i++) {
      fight.on(you, {});
      if (high(one.at) > 0.2 && high(one.at) < 2.2) { stairs.push(high(one.at)); }
    }
    expect(HallSpace.far(one.at, you)).toBeLessThan(1.5);
    expect(stairs.length).toBeGreaterThan(10);
  });
  for (const [how, hp] of [['living', 9000], ['dead', 1]] as const) {
    test(`whoever is thrown over an edge comes down a terrace, ${how} or not, and is hurt by it`, () => {
      const one = foe([8.2, 17], { hp }), you: Place = [6.4, 17], fight = begun([one], you);
      const all = Array.from({ length: 90 }, (_, i) => fight.on(you, i ? {} : { signs: [1, 0] })).flat();
      const of = (kind: Happening['kind']): typeof all => all.filter(r => r.kind === kind);
      expect(of('tumbles')).toMatchObject([{ who: one.fighter.id, deep: expect.closeTo(2.4) }]);
      expect(high(one.at)).toBe(0);
      expect(of('falls').length).toBe(hp === 1 ? 1 : 0);
      if (hp > 1) { expect(of('harms').some(h => 'with' in h && h.with === 'thrown')).toBe(true); }
    });
  }
  test('what they leave lies on one floor or the other, and never in the wall between', () => {
    for (let i = 0; i < 24; i++) {
      const at = new HallLeft(ground, [8.6, 17], 0.2).at({ turn: i * Math.PI / 12, aside: 2 });
      expect([ground.stopped(at), [0, 2.4].includes(high(at))]).toEqual([false, true]);
    }
  });
  test('is seen from as high as whoever plays stands, and each keeps the row they are on', () => {
    const arena = { storeyed: { up: 0, all: [], beside: true, ground: court.ground } };
    const view = { view: ([x, y]: Place): Place => [x * 50, y * 50], scale: 50 };
    const things = [gardens, [12, 17]].map(at => ({ at }));
    const frame = { arena, view, things, rings: [], points: 1, size: [1600, 1000], storeys: { up: 0 } };
    const [up, level] = HallHigh.of(frame as unknown as Frame).things as Thing[];
    expect(up!.at).toEqual(gardens);
    expect(up!.on![1]).toBeLessThan(gardens[1] - 0.5);
    expect(level!.on).toBeUndefined();
  });
});
