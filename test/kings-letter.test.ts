import { describe, expect, it } from 'bun:test';
import { PlanChecks, PlanStops, PlanWalked, Reach, StructureWalked, type Point } from 'kyr-cartographer';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { ArenaTellings } from '../scripts/arenas/arena-told';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { KingsRoad } from '../src/topology/arenas/kings-road';
import { ArenaPerson } from '../web/arenas/arena-person';
import { ArenaPlay } from '../web/arenas/arena-play';
import type { Arena } from '../web/arenas/arena-types';
import { ArenaUses, type Use } from '../web/arenas/arena-uses';

// The king's first letter (DR-689, OR-14146): from the altar behind his throne, by the great gate, to the stone that
// his riders take their letters from.
class Letter {
  static readonly laid = ['hall-of-the-tree', KingsRoad.kind, 'under-the-hall', 'gatehouse-over'].map(kind => ArenaBook.all.laid(kind, 'one'));
  static readonly arenas = this.laid.map(l => ArenaTellings.of(ArenaSheets.sheet(l)) as unknown as Arena);
  static readonly hall = this.arenas[0]!;
  static readonly road = this.arenas[1]!;
  static readonly under = this.arenas[2]!;
  static readonly over = this.arenas[3]!;
  // What is to be done with the one thing of a kind, or with a way, in an arena.
  static use(arena: Arena, person: ArenaPerson, kind: string): Use {
    const at = arena.pointed!.filter(p => p.kind === kind || p.of === kind);
    // A gate is pointed at as what hangs in it, and as the way through.
    expect([kind, at.length, new Set(at.map(p => p.of)).size]).toEqual([kind, at[0]?.of ? 2 : 1, 1]);
    return ArenaUses.of(at[0]!, arena, { arenas: this.arenas, person })!;
  }
  static does(use: Use, person: ArenaPerson): void { if (use.act?.does === 'errand') { person.does(use.act.errand); } }
  // Walked from a way's own place at a gate, for a second; where that leads.
  static through(person: ArenaPerson, arena = this.hall, way = 'great_gate', to: Point = [0, 1]): unknown {
    const play = new ArenaPlay(arena, person);
    play.walk.set(arena.spawns!.find(s => s.id === way)!.at);
    play.head(to);
    for (let i = 0; i < 60; i++) { play.tick(); }
    return play.leads?.to;
  }
}

describe('the king\'s letter', () => {
  it('lies on the altar, says on its cover whom it is for, and is taken by a press that does nothing else', () => {
    const { hall } = Letter, person = new ArenaPerson(), use = Letter.use(hall, person, 'highaltar');
    expect([use.verb, use.act?.does]).toEqual(['Take the letter', 'errand']);
    expect(use.lines.join(' ')).toMatch(/warden of the city.*great gate.*whoever carries this/);
    // The lamp that wakes the cleric's crystal is another thing, with a press of its own (test/kings-chapel).
    const { thing } = hall.errands!.find(e => e.id === 'kings_letter')!, lamp = hall.errands!.find(e => e.wakes)!;
    expect([lamp.wakes, lamp.thing === thing]).toEqual(['cleric', false]);
    expect(hall.crystals!.some(c => c.name === thing)).toBe(false);
    Letter.does(use, person);
    expect([person.carries('kings_letter'), Letter.use(hall, person, 'highaltar')]).toEqual([true, undefined as never]);
  });
  it('opens the great gate to whoever has had it, and to nobody else', () => {
    const { hall } = Letter, person = new ArenaPerson(), shut = Letter.use(hall, person, 'great_gate');
    expect([shut.act, shut.lines.join(' ')]).toEqual([undefined, expect.stringContaining('whoever carries the king\'s letter')]);
    expect(Letter.through(person)).toBeUndefined();
    Letter.does(Letter.use(hall, person, 'highaltar'), person);
    const open = Letter.use(hall, person, 'great_gate');
    expect([open.verb, open.act?.does, open.lines]).toEqual(['Go through', 'through', ['The bar is drawn back for the king\'s letter.']]);
    expect(Letter.through(person)).toEqual({ arena: KingsRoad.kind, way: 'great_gate' });
  });
  it('is left at the riders\' stone, which says then that it is on its way, and the gate is open still', () => {
    const { hall, road } = Letter, person = new ArenaPerson();
    expect(Letter.use(road, person, 'obelisk').act).toBeUndefined();
    Letter.does(Letter.use(hall, person, 'highaltar'), person);
    const use = Letter.use(road, person, 'obelisk');
    expect(use.verb).toBe('Leave the letter');
    Letter.does(use, person);
    const after = Letter.use(road, person, 'obelisk');
    expect([after.act, after.lines.join(' ')]).toEqual([undefined, expect.stringContaining('on its way')]);
    expect([person.carries('kings_letter'), person.had('kings_letter')]).toEqual([false, true]);
    expect(Letter.through(person)).toEqual({ arena: KingsRoad.kind, way: 'great_gate' });
  });
  it('goes by a road that is whole, all of which can be walked, and goes on down the hill to the gatehouse', () => {
    const [, { plan, start, spawns }] = Letter.laid as [unknown, typeof Letter.laid[number]];
    const reach = new Reach(PlanStops.of(plan), 1), far = reach.from(start);
    expect([...StructureWalked.wrong(KingsRoad.of('one').record), ...PlanChecks.wrong(plan), ...PlanWalked.wrong(plan)]).toEqual([]);
    expect([Reach.lost(reach.fits, far), spawns.map(s => far[reach.point(s.at)]! >= 0)]).toEqual([0, [true, true]]);
    expect(spawns.map(s => [s.id, !!s.to, s.shut])).toEqual([['great_gate', true, undefined], ['city_road', true, undefined]]);
  });
  it('is followed by one that was never sent, which opens the road down the hill and is left on the captain\'s table', () => {
    const { under, road, over } = Letter, person = new ArenaPerson();
    const bar = Letter.use(road, person, 'city_road');
    expect([bar.act, bar.lines.join(' ')]).toEqual([undefined, expect.stringContaining('written under the hall, and never sent')]);
    expect(Letter.through(person, road, 'city_road', [-1, 0])).toBeUndefined();
    const use = Letter.use(under, person, 'throne');
    expect([use.verb, use.lines.join(' ')]).toEqual(['Take the letter', expect.stringContaining('captain over the lower gate')]);
    Letter.does(use, person);
    expect(Letter.through(person, road, 'city_road', [-1, 0])).toEqual({ arena: 'gatehouse', way: 'way_to_the_hall' });
    // It is the captain's table alone that it is left on: there is another in the winch's room.
    const { thing } = over.errands![0]!, tables = over.pointed!.filter(p => p.kind === 'table');
    expect([over.errands!.length, thing.split('/')[0], tables.length]).toEqual([1, 'captains_room', 2]);
    const gives = ArenaUses.of(tables.find(t => t.name === thing)!, over, { arenas: Letter.arenas, person })!;
    expect(gives.verb).toBe('Leave the letter');
    Letter.does(gives, person);
    expect([person.carries('captains_letter'), person.had('captains_letter'), person.had('kings_letter')]).toEqual([false, true, false]);
    expect(Letter.through(person, road, 'city_road', [-1, 0])).toEqual({ arena: 'gatehouse', way: 'way_to_the_hall' });
  });
});
