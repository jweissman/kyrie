import { describe, expect, test } from 'bun:test';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallFilm } from '../src/survival/hall-film';
import { HallGlobe } from '../src/survival/hall-globe';
import { HallSelf } from '../src/survival/hall-self';
import type { Body, FoeKind, Ground, Place, Receipt } from '../src/survival/hall-types';

// A globe that spells die on, and a goblin adept whose spells it stops (DR-735, OR-14363), by the rules of a run with
// nothing drawn.
class Globed {
  private static readonly open: Ground = { stood: at => at, clear: () => true };
  static fight(foes: readonly Body[], globe: boolean): HallFight {
    const you = HallCast.you([0, 0]);
    Object.assign(you.fighter, { hp: 400, maxHp: 400 });
    const fight = new HallFight('globe', this.open, you, { foes, slots: [] });
    fight.level = 11;
    if (globe) { fight.slots.holds(['invulnerability']); }
    return fight;
  }
  static foe(kind: FoeKind, n: number, at: Place): Body { return HallCast.comes(kind, n, at); }
  static on(fight: HallFight, seconds: number): Receipt[] {
    return Array.from({ length: Math.round(seconds * HallClock.ticks) }, () => fight.on([0, 0])).flat();
  }
  static of<K extends Receipt['kind']>(all: readonly Receipt[], kind: K): Extract<Receipt, { kind: K }>[] {
    return all.filter((r): r is Extract<Receipt, { kind: K }> => r.kind === kind);
  }
}

describe('a goblin adept', () => {
  test('casts a spell of the books from afar, each its own, after a while that is seen', () => {
    const all = Globed.on(Globed.fight([0, 1, 2].map(n => Globed.foe('adept', n, [8, n])), false), 5);
    const thrown = Globed.of(all, 'throws');
    expect(new Set(thrown.map(t => t.ability)).size).toBe(3);
    expect(thrown[0]!.tick - Globed.of(all, 'draws')[0]!.tick).toBeGreaterThanOrEqual(HallClock.ticks);
    expect(Globed.of(all, 'harms').some(h => h.who === 'you' && h.with === thrown[0]!.ability)).toBe(true);
  });
});
describe('a globe of invulnerability', () => {
  test('stands for a round for each level, and another is a while in coming', () => {
    const [first, second] = Globed.of(Globed.on(Globed.fight([], true), 24), 'globes');
    expect((first!.until - first!.tick) / HallClock.ticks).toBe(11);
    expect(second!.tick).toBeGreaterThan(first!.until + HallClock.ticks);
  });
  test('has every spell die on it that is cast from outside, at the round of it, and does no harm', () => {
    const all = Globed.on(Globed.fight([0, 1, 2].map(n => Globed.foe('adept', n, [8, n])), true), 9);
    const dies = Globed.of(all, 'dies');
    expect(dies.length).toBeGreaterThan(2);
    for (const { at } of dies) { expect(Math.hypot(...at)).toBeCloseTo(HallGlobe.is.far, 1); }
    expect([Globed.of(all, 'breaks').length, Globed.of(all, 'harms').filter(h => h.who === 'you').length]).toEqual([0, 0]);
  });
  test('is no help against arrows, nor against whoever walks in', () => {
    const fight = Globed.fight([Globed.foe('archer', 1, [8, 0]), Globed.foe('goblin', 2, [3, 0])], true);
    const by = new Set(Globed.of(Globed.on(fight, 9), 'harms').filter(h => h.who === 'you').map(h => h.by.split('-')[0]));
    for (const kind of ['archer', 'goblin']) { expect(by).toContain(kind); }
  });
  test('is learned at the level that the books give it, and stands in the aura', () => {
    const self = new HallSelf(HallCast.you([0, 0])), at: number[] = [];
    for (let level = 2; level <= 12; level++) {
      self.rises();
      if (self.lessons.includes('invulnerability')) { at.push(level); }
    }
    expect(at[0]).toBe(11);
    self.learns('invulnerability');
    expect(self.standing).toContainEqual({ slot: 'aura', spell: 'invulnerability' });
  });
  test('is filmed with adepts casting at it, before it is chosen', () => {
    const film = HallFilm.of({ spells: ['invulnerability'] }, { level: 11, start: [0, 0] }, 0)!;
    const all = Array.from({ length: film.lasts }, () => film.on()).flat();
    expect([Globed.of(all, 'globes').length, Globed.of(all, 'dies').length >= 3]).toEqual([1, true]);
  });
});
