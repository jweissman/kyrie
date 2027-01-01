import { describe, expect, it } from 'bun:test';
import type { Point } from 'kyr-cartographer';
import { ArenaBook } from '../scripts/arenas/arena-book';
import { ArenaTellings } from '../scripts/arenas/arena-told';
import { ArenaSheets } from '../src/topology/arenas/arena-sheets';
import { ArenaPerson } from '../web/arenas/arena-person';
import { ArenaPlay } from '../web/arenas/arena-play';
import type { Arena, Standing } from '../web/arenas/arena-types';
import { ArenaUses, type Use } from '../web/arenas/arena-uses';

// The king's chapel (OR-14143): a light is carried by hand from the candle by its door to the lamp by its altar.
class Chapel {
  static readonly hall = ArenaTellings.of(ArenaSheets.sheet(ArenaBook.all.laid('hall-of-the-tree', 'one'))) as unknown as Arena;
  static thing(kind: string): Standing {
    const all = this.hall.pointed!.filter(p => p.kind === kind);
    expect([kind, all.length]).toEqual([kind, 1]);
    return all[0]!;
  }
  static use(person: ArenaPerson, kind: string): Use {
    return ArenaUses.of(this.thing(kind), this.hall, { arenas: [this.hall], person })!;
  }
  static does(person: ArenaPerson, kind: string): void {
    const { act } = this.use(person, kind);
    expect([kind, act?.does]).toEqual([kind, 'errand']);
    if (act?.does === 'errand') { person.does(act.errand); }
  }
  // The middle of a room.
  static in(room: string): Point {
    const { at: [x, y, w, h] } = this.hall.pointed!.find(p => p.what === 'room' && p.name === room)!;
    return [x + w / 2, y + h / 2];
  }
  // Somebody with a light from the candle, who is then at a place.
  static carried(to: Point): { person: ArenaPerson; play: ArenaPlay } {
    const person = new ArenaPerson(), play = new ArenaPlay(this.hall, person);
    play.walk.set(this.in('chapel'));
    this.does(person, 'candlestand');
    play.tick();
    expect(person.flame?.id).toBe('chapel_light');
    play.walk.set(to);
    play.tick();
    return { person, play };
  }
}

describe('the lamp in the king\'s chapel', () => {
  it('is out, and can be lit by nobody who has no light', () => {
    const use = Chapel.use(new ArenaPerson(), 'oillamp');
    expect([use.verb, use.act, use.lines.join(' ')]).toEqual([undefined, undefined, expect.stringContaining('full of oil')]);
  });
  it('is lit with a light from the candle by the door, and wakes the cleric\'s crystal', () => {
    const { person, play } = Chapel.carried(Chapel.in('chapel')), { crystals = [] } = Chapel.hall;
    const stone = Chapel.hall.pointed!.find(p => p.name === crystals.find(c => c.of === 'cleric')!.name)!;
    const says = (): readonly string[] => ArenaUses.of(stone, Chapel.hall, { arenas: [], person })!.lines;
    expect([says(), play.flames.marks(play.bearing).map(m => m.key)]).toEqual([['It is dark yet. No run is made yet for a cleric.'], ['flame']]);
    Chapel.does(person, 'oillamp');
    expect([says(), person.flame, person.gave('chapel_light')]).toEqual([['It has woken. No run is made yet for a cleric.'], undefined, true]);
    expect([Chapel.use(person, 'oillamp').verb, Chapel.use(person, 'candlestand').verb]).toEqual([undefined, undefined]);
  });
  it('is not lit by whoever walks off with the light: it goes out, and the candle is there to take it from again', () => {
    expect(Chapel.carried(Chapel.in('vestry')).person.flame).toBeDefined();
    const { person, play } = Chapel.carried(Chapel.in('hall'));
    expect([person.flame, person.had('chapel_light'), play.flames.lit]).toEqual([undefined, false, false]);
    expect(Chapel.use(person, 'oillamp').act).toBeUndefined();
    Chapel.does(person, 'candlestand');
    Chapel.does(person, 'oillamp');
    expect(person.gave('chapel_light')).toBe(true);
  });
  it('is nothing to the letter on the altar, which is taken with the lamp out and leaves a light as it was', () => {
    const { person } = Chapel.carried(Chapel.in('chapel'));
    Chapel.does(person, 'highaltar');
    expect([person.carries('kings_letter'), person.carries('chapel_light')]).toEqual([true, true]);
    person.out();
    expect([person.carries('kings_letter'), person.carries('chapel_light')]).toEqual([true, false]);
  });
});
