import { describe, expect, it } from 'bun:test';
import { LooseMade, PointedAt } from 'kyr-cartographer';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { GroveCorner } from '../src/topology/city/grove-corner';
import { HarbourBay } from '../src/topology/city/harbour-bay';
import { KingsCourt } from '../src/topology/city/kings-court';
import { PalaceCourt } from '../src/topology/city/palace-court';
import { WendingCross } from '../src/topology/village/wending-cross';
import { ArenaPerson } from '../web/arenas/arena-person';
import { ArenaPlay } from '../web/arenas/arena-play';
import type { Arena } from '../web/arenas/arena-types';
import { Standing } from './support/standing';

// The record of a place comes first, and the drawing is made from it (DR-756), in every place of solids there is.
const floors = [HarbourBay, PalaceCourt, KingsCourt, GroveCorner, WendingCross].flatMap(p =>
  p.kinds.map(kind => p.laid('one', kind)));

// How many squares of each of the older places are still gone through: theirs to mend, and never more (OR-14428).
const owed: Readonly<Record<string, number>> = { 'harbour-bay': 4, 'palace-court': 9, 'palace-court-terrace': 8,
  'kings-court': 52, 'kings-court-gardens': 10, 'grove-corner': 44, 'grove-terrace': 12, 'grove-spring': 17 };

describe('what stands in a place of solids', () => {
  for (const laid of floors) {
    it(`is gone through by nobody, or by no more than is owed: ${laid.kind}`, () => {
      const through = Standing.through(laid), least = owed[laid.kind] ?? 0;
      expect(through.length > least ? through : []).toEqual([]);
    });
  }
  it('can be pointed at, each thing of its record by its own name, and seen from one\'s own eyes', () => {
    const lost = floors.flatMap(laid => {
      const play = new ArenaPlay(ArenaSheets.sheet(laid) as unknown as Arena, new ArenaPerson());
      return laid.plan.fixtures.filter(f => {
        const name = PointedAt.named(laid.plan, f), at = play.pointed.find(p => p.name === name);
        if (!at) { return true; }
        const [x, y, w, h] = at.at, to = [x + w / 2, y + h / 2] as const;
        // From a square above its middle, straight down on it: nothing else of the record is over a thing.
        return play.before([to[0], to[1], 4], [0, 0, -1]) === undefined;
      }).map(f => `${laid.kind} ${PointedAt.named(laid.plan, f)}`);
    });
    expect(lost).toEqual([]);
  });
  it('is moved by a blow as in the hall, where it is of a kind that is loose there', () => {
    for (const laid of floors) {
      const sheet = ArenaSheets.sheet(laid) as unknown as Arena, { loose } = new ArenaPlay(sheet, new ArenaPerson());
      const kinds = laid.plan.fixtures.filter(f => LooseMade.of[f.kind]), by = { hp: 9, ac: 12, hit: 5, die: 8,
        plus: 3 };
      expect([laid.kind, loose.all.length]).toEqual([laid.kind, kinds.length]);
      const [one] = loose.all;
      if (!one) { continue; }
      const at = [...one.at], name = one.name;
      expect(loose.struck([one.at[0] - 0.7, one.at[1]], 0, by)).toBe(true);
      expect(loose.all.find(t => t.name === name)?.at ?? [0, 0]).not.toEqual(at);
    }
  });
});
