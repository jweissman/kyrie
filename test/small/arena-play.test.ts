import { describe, expect, test } from 'bun:test';
import { Runs, type Point } from 'kyr-cartographer';
import { ArenaPerson, type Rules } from '../../web/arenas/arena-person';
import { ArenaPlay } from '../../web/arenas/arena-play';
import type { Arena, Loose } from '../../web/arenas/arena-types';
import { ArenaUses } from '../../web/arenas/arena-uses';

// What goes on in an arena (OR-14145), with nothing drawn: a blow, rats, and what flies when it is struck, the same
// from the same key and the same presses. A floor of 30 squares by 20 with walls two squares thick.
class Hall {
  static readonly rules: Rules = { rat: { hp: 1, ac: 14, hit: 4, die: 3, plus: -4 },
    commoner: { hp: 4, ac: 10, hit: 0, die: 6, plus: 0 } };
  static barrel(name: string, at: Point, of = 'wood', weight = 70): Loose {
    return { name, kind: 'barrel', at, turn: 0, foot: 0.3, high: 0.64, of, weight };
  }
  static of(more: Partial<Arena> = {}): Arena {
    const fine = 8, grid = new Uint8Array(30 * 20 * fine * fine).map((_, s) => {
      const [x, y] = [s % (30 * fine) / fine, Math.floor(s / 30 / fine) / fine];
      return x < 2 || y < 2 || x >= 28 || y >= 18 ? 1 : 0;
    });
    const loose = more.loose ?? [];
    return { key: 'one', kind: 'hall', name: 'The hall', asks: '', box: [0, 0, 30, 20], picture: { units: [12], tile: 480, over: 2 },
      start: { at: [15, 10] }, wide: 30, tall: 20, fine, step: Runs.of(grid) as number[], ...more,
      pointed: [...loose.map(l => ({ name: l.name, what: 'thing' as const, kind: l.kind,
        at: [l.at[0] - 0.5, l.at[1] - 0.5, 1, 1] as const, outline: [l.at] })), ...more.pointed ?? []] } as Arena;
  }
  static ran(play: ArenaPlay, ticks: number): ArenaPlay {
    for (let i = 0; i < ticks; i++) { play.tick(); }
    return play;
  }
  // A while of walking about and striking, the same each time.
  static played(arena: Arena): ArenaPlay {
    const play = new ArenaPlay(arena, new ArenaPerson(this.rules));
    for (let i = 0; i < 400; i++) {
      if (i % 40 === 0) { play.head([[1, 0], [0, 1], [-1, 0], [0, -1]][i / 40 % 4] as [number, number]); }
      if (i % 15 === 0) { play.strike(); }
      play.tick();
    }
    return play;
  }
  static told(play: ArenaPlay): unknown {
    return [play.left, play.killed, play.walk.at, play.rats.all.map(r => [r.at, r.doing]),
      play.loose.all.map(t => [t.name, t.at, t.left])];
  }
}
const far = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('what goes on in an arena', () => {
  test('the same presses leave the same hall, its rats and its barrels where they were', () => {
    const arena = Hall.of({ rats: 8, loose: [Hall.barrel('a', [17, 10]), Hall.barrel('b', [18, 12]), Hall.barrel('c', [14, 14], 'clay', 15)] });
    expect(Hall.told(Hall.played(arena))).toEqual(Hall.told(Hall.played(arena)));
  });
  test('rats come out, keep by the walls, and run from whoever comes at them', () => {
    const play = Hall.ran(new ArenaPlay(Hall.of({ rats: 8 }), new ArenaPerson(Hall.rules)), 200), out = play.rats.about;
    expect(out.length).toBeGreaterThan(4);
    for (const { at: [x, y] } of out) { expect(Math.min(x - 2, 28 - x, y - 2, 18 - y)).toBeLessThan(6); }
    const rat = out.find(r => far(r.at, play.walk.at) > 5)!;
    play.walk.set([rat.at[0] + (rat.at[0] > 15 ? -2.5 : 2.5), rat.at[1]]);
    const was = far(rat.at, play.walk.at);
    play.head([rat.at[0] > 15 ? 1 : -1, 0]);
    Hall.ran(play, 12);
    play.head([0, 0]);
    expect(far(rat.at, play.walk.at)).toBeGreaterThan(was - 1);
    expect(['flees', 'home', 'still', 'bites']).toContain(rat.doing);
  });
  test('whoever stands among rats is bitten at last, falls, and wakes whole where the arena says', () => {
    const play = new ArenaPlay(Hall.of({ rats: 8, wakes: { arena: 'hall', way: 'throne' } }), new ArenaPerson(Hall.rules));
    for (let i = 0; i < 20_000 && !play.down; i++) { play.tick(); }
    expect([play.left, play.down]).toEqual([0, true]);
    for (let i = 0; i < 100 && !play.wakes; i++) { play.tick(); }
    expect([play.wakes, play.left]).toEqual([{ arena: 'hall', way: 'throne' }, 4]);
  });
  test('a barrel struck flies off, comes to rest inside the walls, and is then gone through no more', () => {
    const play = new ArenaPlay(Hall.of({ loose: [Hall.barrel('a', [16, 10]), Hall.barrel('b', [20, 3])] }), new ArenaPerson(Hall.rules));
    play.turns([16, 10]);
    play.strike();
    Hall.ran(play, 90);
    const [a, b] = play.loose.all;
    expect(far(a!.at, [16, 10])).toBeGreaterThan(1.5);
    expect([play.loose.awake.length, b!.at]).toEqual([0, [20, 3]]);
  });
  test('a clay urn breaks to pieces that are neither pointed at nor in the way', () => {
    const lies = [0.3, 0.1] as const, piece = { file: '', size: [1, 1], unit: 48, foot: [0, 0], turns: 16, lies, high: 0.1, weight: 2 } as const;
    const play = new ArenaPlay(Hall.of({ loose: [Hall.barrel('urn', [16, 10], 'clay', 15)],
      kinds: { barrel: { file: '', size: [1, 1], unit: 48, foot: [0, 0], turns: 1, broken: [piece, piece] } } }), new ArenaPerson(Hall.rules));
    for (let i = 0; i < 30 && play.thing('urn'); i++) {
      play.walk.set([play.thing('urn')!.at[0] - 1, play.thing('urn')!.at[1]]);
      play.turns(play.thing('urn')!.at);
      play.strike();
      Hall.ran(play, 40);
    }
    expect([play.thing('urn'), play.pointed.length, play.loose.all.length]).toEqual([undefined, 0, 2]);
  });
  test('a way names where it goes as an act, and is gone through by whoever walks half way along it, and not by one who stops before', () => {
    const gate = { name: 'north', what: 'way', kind: 'passage', at: [14, 1, 2, 2], outline: [], of: 'north' } as const;
    const arena = Hall.of({ pointed: [gate as never], spawns: [
      { id: 'north', at: [15, 3], facing: 1, through: [13, 1, 4, 3], to: { arena: 'cellar', way: 'up' } }] });
    const play = new ArenaPlay(arena, new ArenaPerson(Hall.rules)), cellar = Hall.of({ kind: 'cellar', name: 'The cellar' });
    play.head([0, -1]);
    for (let i = 0; i < 80 && play.walk.at[1] > 2.9; i++) { Hall.ran(play, 1); }
    expect([play.leads, play.faced?.name]).toEqual([undefined, 'north']);
    expect(ArenaUses.of(play.faced!, arena, { arenas: [cellar], person: play.person })).toEqual({ verb: 'Go through', lines: ['To the cellar'],
      act: { does: 'through', thing: 'north', to: { arena: 'cellar', way: 'up' } } });
    Hall.ran(play, 80);
    expect(play.leads?.to).toEqual({ arena: 'cellar', way: 'up' });
    play.enters('north');
    expect([play.walk.at, play.walk.facing]).toEqual([[15, 3], Math.PI / 2]);
  });
  test('a way says besides to whoever has no calling what it would make of them, and to nobody else', () => {
    const told = { title: 'The stair', says: 'Down.', nobody: 'As a mage.' };
    const person = new ArenaPerson({ ...Hall.rules, mage: ArenaPerson.nobody });
    const arena = Hall.of({ spawns: [{ id: 'stair', at: [15, 3], facing: 1, told, to: { arena: 'cellar', way: 'up' } }] });
    const says = (): readonly string[] => ArenaUses.of({ name: 'stair', of: 'stair', what: 'stair' } as never, arena,
      { arenas: [Hall.of({ kind: 'cellar' })], person })!.lines;
    expect(says()).toEqual(['Down.', 'As a mage.']);
    person.becomes('mage');
    expect(says()).toEqual(['Down.']);
  });
  test('one who stands has gone on by the first frame after a key is pressed', () => {
    const play = new ArenaPlay(Hall.of()), [x] = play.bearing.at;
    play.on(20);
    play.head([1, 0]);
    play.on(8);
    expect(play.bearing.at[0]).toBeGreaterThan(x);
  });
  test('one who turns or stops does so from the very next frame, and is seen to leap nowhere', () => {
    for (const to of [[0, 1], [0, 0]] as Point[]) {
      const play = new ArenaPlay(Hall.of()), steps: Point[] = [];
      let [was, pace] = [play.bearing.at, 0];
      play.head([1, 0]);
      for (let i = 0; i < 80; i++) {
        if (i === 41) { pace = steps[40]![0]; play.head(to); }
        play.on(8);
        const { at } = play.bearing;
        steps.push([at[0] - was[0], at[1] - was[1]]);
        was = at;
      }
      const after = steps[41]!;
      if (to[1]) { expect(after[1]).toBeGreaterThan(0); } else { expect(after[0]).toBeLessThan(pace * 0.8); }
      for (const [x, y] of steps) { expect(Math.hypot(x, y)).toBeLessThan(pace * 1.5); }
      for (const [x] of steps.slice(41)) { expect(x).toBeGreaterThan(to[1] ? -pace / 4 : -1e-9); }
    }
  });
  test('a crystal awake makes whoever takes it somebody, and one whose class cannot be played yet is dark', () => {
    const crystals = [{ name: 'a', of: 'mage', cut: 'spire', at: [16, 10], reach: 0.4 },
      { name: 'b', of: 'thief', cut: 'fan', at: [3, 3], reach: 0.4 }] as const;
    const mage = { hp: 4, ac: 10, hit: -1, die: 6, plus: -1, holds: 'staff', says: 'A staff, and one spell' } as const;
    const person = new ArenaPerson({ ...Hall.rules, mage }), arena = Hall.of({ crystals });
    const [awake, dark] = crystals.map(c => ArenaUses.of({ ...c, what: 'thing', kind: 'gem' } as never, arena, { arenas: [], person }));
    expect(awake).toMatchObject({ verb: 'Try its light', lines: ['A staff, and one spell'],
      act: { does: 'become', thing: 'a', of: 'mage' } });
    expect([dark?.verb, dark?.act, dark?.lines]).toEqual([undefined, undefined, ['It is dark yet. No run is made yet for a thief.']]);
    person.becomes('thief');
    expect(person.of).toBe('commoner');
    person.becomes('mage');
    expect([person.name, person.figures.die, person.look.holds]).toEqual(['A mage', 6, 'staff']);
    // It is lent, until it is kept; and can be given back before that and after.
    expect(person.tried).toBe(true);
    person.keeps();
    const own = ArenaUses.of({ ...crystals[0], what: 'thing', kind: 'gem' } as never, arena, { arenas: [], person });
    expect([person.tried, own?.act]).toEqual([false, { does: 'gives back' }]);
    person.gives();
    expect([person.of, person.tried, person.left]).toEqual(['commoner', false, person.figures.hp]);
  });
});
