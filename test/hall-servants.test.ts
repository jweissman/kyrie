import { describe, expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallFilm } from '../src/survival/hall-film';
import { HallShut } from '../src/survival/hall-shut';
import { HallSpace } from '../src/survival/hall-space';
import { HallSword } from '../src/survival/hall-sword';
import type { Body, FoeKind, Ground, Happening, Place, Receipt, SpellId } from '../src/survival/hall-types';

// Things of force that go by themselves, or are set going, by the rules of a run with nothing drawn (DR-737).
class Served {
  private static readonly open: Ground = { stood: at => at, clear: () => true };
  static fight(spell: SpellId, those: readonly (readonly [FoeKind, Place])[], ground = this.open): HallFight {
    const you = HallCast.you([0, 0]), foes = those.map(([kind, at], n): Body => {
      const foe = HallCast.comes(kind, n, at);
      Object.assign(foe.fighter, kind === 'ogre' ? { hp: 300, maxHp: 300 } : {});
      return kind === 'ogre' && spell === 'mages_sword' ? foe : { ...foe, pace: 0 };
    });
    Object.assign(you.fighter, { hp: 900, maxHp: 900 });
    const fight = new HallFight('served', ground, you, { foes, slots: [] });
    fight.level = 13;
    fight.slots.holds([spell]);
    return fight;
  }
  static on(fight: HallFight, seconds: number, at: (s: number) => Place = () => [0, 0]): Receipt[] {
    const many = Math.round(seconds * HallClock.ticks);
    return Array.from({ length: many }, (_, n) => fight.on(at((n + 1) / HallClock.ticks))).flat();
  }
  static of<K extends Happening['kind']>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] {
    return all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
  }
  static films(spell: SpellId): Receipt[] {
    const film = HallFilm.of({ spells: [spell] }, { level: 13, start: [0, 0] }, 0)!;
    return Array.from({ length: film.lasts }, () => film.on()).flat();
  }
}

describe("a mage's sword", () => {
  const those = [['rat', [2, 0]], ['rat', [0, 2]], ['ogre', [6, 0]]] as const;
  test('goes for the greatest and not the nearest, strikes once a round, and throws it back', () => {
    const fight = Served.fight('mages_sword', those), all = Served.on(fight, 5), hews = Served.of(all, 'hews');
    expect(new Set(hews.map(h => h.who))).toEqual(new Set(['ogre-2']));
    for (const [i, { tick }] of hews.entries()) {
      if (i) { expect(tick - hews[i - 1]!.tick).toBe(Math.round(HallSword.is.every * HallClock.ticks)); }
    }
    const harms = Served.of(all, 'harms').filter(h => h.with === 'mages_sword');
    expect([harms.length > 2, harms.every(h => h.who === 'ogre-2' && h.way![0] > 0.9)]).toEqual([true, true]);
    expect(Served.of(all, 'flies').some(f => f.who === 'ogre-2')).toBe(true);
    // And nothing of it is left on them that the rules would strike with again.
    expect(fight.foes.flatMap(f => f.fighter.statuses).filter(s => s.id === 'force_sword')).toEqual([]);
  });
  test('comes to each just when it was said to', () => {
    const all = Served.on(Served.fight('mages_sword', those), 6), aims = Served.of(all, 'aims');
    for (const { tick, who } of Served.of(all, 'hews')) {
      const last = aims.filter(a => a.tick < tick).at(-1)!;
      expect([last.who, last.tick + Math.round(last.lasts * HallClock.ticks)]).toEqual([who, tick]);
    }
  });
  test('goes for the next once one is down, and is gone after as many rounds as they have levels', () => {
    const fight = Served.fight('mages_sword', those), all = Served.on(fight, 40);
    const [first] = Served.of(all, 'hovers'), none = Served.of(all, 'hews').filter(h => h.tick > first!.until
      && h.tick < first!.until + HallSword.is.rests * HallClock.ticks);
    expect([first!.until - first!.tick, none]).toEqual([13 * HallClock.ticks, []]);
    const some = Served.on(Served.fight('mages_sword', [['rat', [2, 0]], ['goblin', [3, 0]]]), 6);
    expect([...new Set(Served.of(some, 'hews').map(h => h.who))]).toEqual(['goblin-1', 'rat-0']);
  });
  test('is filmed', () => { expect(Served.of(Served.films('mages_sword'), 'hews').length).toBeGreaterThan(2); });
});

describe('a resilient sphere', () => {
  const those = [['rat', [2.4, 2]], ['ogre', [4, 0]], ['rat', [8, 0]], ['rat', [9.5, 0.3]]] as const;
  // Who has sprung clear of it is for the dice to say, and so it is given time to try again.
  const shut = (ground?: Ground): HallFight => {
    const fight = Served.fight('resilient_sphere', those, ground);
    for (let i = 0; i < 60 && !fight.slots.shut; i++) { Served.on(fight, 0.5); }
    return fight;
  };
  test('shuts the greatest in, who strikes nobody and is harmed by nobody', () => {
    const fight = shut(), all = Served.on(fight, 5), foe = fight.slots.shut!;
    expect([foe.kind, foe.at]).toEqual(['ogre', [4, 0]]);
    expect(all.filter(r => r.kind === 'harms' && (r.who === foe.fighter.id || r.by === foe.fighter.id))).toEqual([]);
    expect(Served.of(all, 'raises')).toEqual([]);
  });
  test('rolls away from whoever runs at it, over the others, who take the blow of the one within and go into the next', () => {
    const fight = shut(), all = Served.on(fight, 2, s => [Math.min(3, s * 6), 0]), foe = fight.slots.shut!;
    expect(Served.of(all, 'rolls').length).toBe(1);
    expect(foe.at[0]).toBeGreaterThan(8);
    const harms = Served.of(all, 'harms');
    expect(harms[0]).toMatchObject({ by: 'ogre-1', who: 'rat-2', with: 'given' });
    expect(harms.some(h => h.who === 'rat-3')).toBe(true);
  });
  test('comes back off a wall', () => {
    const ground: Ground = { stood: ([x, y], r) => [Math.min(x, 7 - r), y], clear: () => true };
    const fight = shut(ground), all = Served.on(fight, 1.6, s => [Math.min(2.6, s * 6), 0]);
    expect(Served.of(all, 'rolls').length).toBeGreaterThan(0);
    const xs = Array.from({ length: 20 }, () => { fight.on([0, 0]); return fight.slots.shut!.at[0]; });
    expect(Math.max(...xs)).toBeLessThan(7 - HallShut.is.round + 0.01);
  });
  test('has nobody stand in it, and lets whoever is within it out again', () => {
    const fight = shut(), all = Served.on(fight, HallShut.is.stands + 0.2), opens = Served.of(all, 'opens');
    expect([opens.length, fight.slots.shut]).toEqual([1, undefined]);
    const ogre = fight.foes.find(f => f.kind === 'ogre')!;
    expect(ogre.fighter.statuses.some(s => s.id === 'force_sphere')).toBe(false);
    const near = Served.fight('resilient_sphere', [['ogre', [4, 0]], ['rat', [4.5, 0.2]]]);
    for (let i = 0; i < 60 && !near.slots.shut; i++) { Served.on(near, 0.5); }
    Served.on(near, 0.2);
    const [one, other] = near.foes;
    expect(HallSpace.far(one!.at, other!.at)).toBeGreaterThan(HallShut.is.round);
  });
  test('is filmed, rolling', () => {
    const all = Served.films('resilient_sphere');
    expect([Served.of(all, 'shuts').length, Served.of(all, 'rolls').length > 0]).toEqual([1, true]);
  });
});

describe('a mirror image', () => {
  const those = [['rat', [5, -5]], ['rat', [6, -6]]] as const;
  test('goes the other way from whoever plays, as far from the glass as they are', () => {
    const fight = Served.fight('mirror_image', []);
    Served.on(fight, 1);
    const [one] = fight.slots.likenesses, [x, y] = one!.at;
    expect([fight.slots.likenesses.length, one!.as, fight.slots.images]).toEqual([1, 'double', 0]);
    expect(Math.hypot(x, y)).toBeCloseTo(2.4, 5);
    // Away from it by a square, and it goes a square too.
    const away: Place = [-x / 2.4, -y / 2.4], from = { ...one! };
    Served.on(fight, 0.5, s => [away[0] * Math.min(1, s * 4), away[1] * Math.min(1, s * 4)]);
    const [now] = fight.slots.likenesses;
    expect(HallSpace.far(now!.at, from.at)).toBeCloseTo(1, 1);
    expect(HallSpace.far(now!.at, away)).toBeCloseTo(4.4, 1);
  });
  test('draws those who are nearer to it, breaks when it is struck, and is gone when it has no more images', () => {
    const fight = Served.fight('mirror_image', those);
    for (const foe of fight.foes) { Object.assign(foe, { pace: 5 }); }
    const all = Served.on(fight, 14), shivers = Served.of(all, 'shivers');
    expect(shivers.length).toBeGreaterThan(1);
    for (const [i, { left }] of shivers.entries()) { if (i) { expect(left).toBeLessThan(shivers[i - 1]!.left + 1); } }
    expect(shivers.at(-1)!.left).toBe(0);
  });
  test('is filmed', () => { expect(Served.of(Served.films('mirror_image'), 'steps').length).toBe(1); });
});
