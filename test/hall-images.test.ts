import { describe, expect, test } from 'bun:test';
import { HallBeliefs } from '../src/survival/hall-beliefs';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallSpace } from '../src/survival/hall-space';
import type { Target } from '../src/survival/hall-standing';
import type { Body, FoeKind, Ground, Happening, Likeness, Place, Receipt } from '../src/survival/hall-types';

// Images of whoever plays, and whom each foe takes for them, by the rules of a run with nothing drawn (OR-14387).
class Images {
  private static readonly open: Ground = { stood: at => at, clear: () => true };
  // So many of a kind in a ring about whoever plays, who has images.
  static fight(kind: FoeKind, many: number, { far = 9, ground = Images.open, key = 'images' } = {}): HallFight {
    const you = HallCast.you([0, 0]), foes = Array.from({ length: many }, (_, n): Body => {
      const turn = n / many * 2 * Math.PI, foe = HallCast.comes(kind, n, [Math.cos(turn) * far, Math.sin(turn) * far]);
      Object.assign(foe.fighter, { hp: 400, maxHp: 400 });
      return foe;
    });
    Object.assign(you.fighter, { hp: 9000, maxHp: 9000 });
    const fight = new HallFight(key, ground, you, { foes, slots: [] });
    fight.level = 9;
    fight.slots.holds([], { slots: { aura: 'fork' } });
    return fight;
  }
  static on(fight: HallFight, seconds: number, at: (s: number) => Place = () => [0, 0]): Receipt[] {
    const from = fight.tick, many = Math.round(seconds * HallClock.ticks);
    return Array.from({ length: many }, (_, n) => fight.on(at((from + n + 1) / HallClock.ticks))).flat();
  }
  static of<K extends Happening['kind']>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] {
    return all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
  }
  static seen(fight: HallFight): readonly Likeness[] { return fight.slots.likenesses.filter(l => l.as === 'image'); }
  // Of so many foes, how many take each of them for whoever plays. images: their names.
  static taken(images: readonly string[], stood = 'image/1', many = 100): Record<string, readonly string[]> {
    const you: Target = { at: [0, 0], round: 0.3 }, out: Record<string, string[]> = {};
    const all = images.map((image): Target => ({ image, at: [2, 0], round: 0.3 }));
    const beliefs = new HallBeliefs('crowd', () => ({ all, stood }));
    const one = HallCast.comes('goblin', 0, [5, 0]);
    for (let n = 0; n < many; n++) {
      const foe = { ...one, fighter: { ...one.fighter, id: `goblin-${n}` } }, whom = beliefs.whom(foe, you).image ?? 'you';
      (out[whom] ??= []).push(foe.fighter.id);
    }
    return out;
  }
}
const three = ['image-1', 'image-2', 'image-3'];

describe('whom a foe takes for whoever plays', () => {
  test('with three images, of a hundred foes about one in four comes for whoever plays', () => {
    const taken = Images.taken(three);
    for (const one of ['you', ...three]) {
      expect(taken[one]!.length).toBeGreaterThan(14);
      expect(taken[one]!.length).toBeLessThan(37);
    }
    expect(Images.taken(three, 'image/1', 4000).you!.length / 4000).toBeCloseTo(0.25, 1);
  });
  test('when one is struck away only those who took it for them go for another, and for each of those left', () => {
    const was = Images.taken(three), is = Images.taken(three.slice(1)), lost = was['image-1']!;
    for (const one of ['you', 'image-2', 'image-3']) {
      expect(was[one]!.every(id => is[one]!.includes(id))).toBe(true);
      expect(lost.some(id => is[one]!.includes(id))).toBe(true);
    }
  });
  test('the next time that they stand up, others find whoever plays', () => {
    const was = Images.taken(three).you!, is = Images.taken(['image-4', 'image-5', 'image-6'], 'image/2').you!;
    expect(is.filter(id => was.includes(id)).length).toBeLessThan(is.length / 2);
  });
  test('an image that runs by itself is not gone after from far off', () => {
    const at: Place = [0, 0], runs = (far: number): Target[] => [{ image: 'likeness-1', at: [far, 0], round: 0.3, goes: [1, 0] }];
    const led = (far: number): number => Array.from({ length: 60 }, (_, n) => new HallBeliefs('far',
      () => ({ all: runs(far), stood: '' })).whom(HallCast.comes('rat', n, at), { at, round: 0.3 })).filter(w => w.image).length;
    expect([led(3) > 15, led(9)]).toEqual([true, 0]);
  });
});

describe('a crowd that is deceived', () => {
  test('parts: it stands about each of them, and not about whoever plays alone', () => {
    const fight = Images.fight('zombie', 100), many = { one: 0, all: 0 };
    Images.on(fight, 0.1);
    const images = Images.seen(fight);
    expect(images.length).toBe(4);
    // As they come: which of them each has come nearest to, before any is struck away.
    for (const foe of fight.foes) { foe.fighter.statuses = []; }
    while (!Images.of(fight.on([0, 0]), 'raises').length) { expect(fight.tick).toBeLessThan(900); }
    const ends = Images.seen(fight);
    for (const { at } of fight.foes) {
      const off = Math.min(...ends.map(i => HallSpace.far(i.at, at)));
      many.all++;
      if (HallSpace.far(at, [0, 0]) < off) { many.one++; }
    }
    expect(many.one / many.all).toBeLessThan(0.4);
  });
  test('an image that is struck is gone, and its blow does whoever plays no harm', () => {
    const fight = Images.fight('goblin', 24, { far: 5 });
    let hurt = 0;
    for (let n = 0; n < 6 * HallClock.ticks; n++) {
      const was = Images.seen(fight).map(l => l.id), all = fight.on([0, 0]), struck = Images.of(all, 'shivers');
      for (const { who } of struck) {
        expect(was).toContain(who);
        expect(Images.seen(fight).some(l => l.id === who)).toBe(false);
      }
      hurt += Images.of(all, 'harms').filter(h => h.who === 'you').length;
    }
    expect(hurt).toBeGreaterThan(0);
  });
  test('wolves, and whoever shoots, take an image for them as all others do', () => {
    for (const kind of ['wolf', 'slinger', 'archer', 'adept'] as const) {
      const all = Images.on(Images.fight(kind, 12, { far: 7 }), 8);
      expect([kind, Images.of(all, 'shivers').length > 2]).toEqual([kind, true]);
    }
  });
  test('of those who stand about one and bite by turns, each has its turn, and not the same few', () => {
    const fight = Images.fight('rat', 6, { far: 1.1 });
    fight.slots.holds([]);
    expect(new Set(Images.of(Images.on(fight, 9), 'crouches').map(c => c.who)).size).toBe(6);
  });
  test('the images stand off on every side and go as whoever plays goes', () => {
    const fight = Images.fight('rat', 1, { far: 30 }), off = (at: Place): Place[] => Images.seen(fight)
      .map(l => [l.at[0] - at[0], l.at[1] - at[1]]);
    Images.on(fight, 0.1);
    const was = off([0, 0]);
    expect(was.every(([x, y]) => Math.hypot(x, y) > 2)).toBe(true);
    Images.on(fight, 1, s => [s * 5, 0]);
    for (const [n, [x, y]] of off(fight.player.at).entries()) {
      expect([x, y].map(v => v.toFixed(3))).toEqual(was[n]!.map(v => v.toFixed(3)));
    }
  });
  test('and come in to them where there is a wall', () => {
    const ground: Ground = { stood: at => at, clear: (a, b) => (a[0] < 1.5) === (b[0] < 1.5) };
    const fight = Images.fight('rat', 1, { far: 30, ground });
    Images.on(fight, 0.1);
    expect(Images.seen(fight).every(l => l.at[0] < 1.5)).toBe(true);
  });
  test('others stand up a while after the last is gone', () => {
    const fight = Images.fight('goblin', 24, { far: 4 }), first = Images.on(fight, 1) && Images.seen(fight).map(l => l.id);
    while (Images.seen(fight).length) { fight.on([0, 0]); expect(fight.tick).toBeLessThan(600); }
    const from = fight.tick;
    while (!Images.seen(fight).length) { fight.on([0, 0]); }
    expect((fight.tick - from) / HallClock.ticks).toBeCloseTo(6, 0);
    expect(Images.seen(fight).some(l => first.includes(l.id))).toBe(false);
  });
});
