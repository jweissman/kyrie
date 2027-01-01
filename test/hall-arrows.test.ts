import { describe, expect, test } from 'bun:test';
import { HallArrows } from '../src/survival/hall-arrows';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import { HallFilm } from '../src/survival/hall-film';
import { HallSelf } from '../src/survival/hall-self';
import type { Ground, FoeKind, Receipt } from '../src/survival/hall-types';

// Protection from Arrows, by the rules of a run with nothing drawn (DR-735).
class Warded {
  private static readonly open: Ground = { stood: at => at, clear: () => true };
  static fight(kinds: readonly FoeKind[], ward = true): HallFight {
    const you = HallCast.you([0, 0]), foes = kinds.map((kind, n) => HallCast.comes(kind, n, [7, n]));
    Object.assign(you.fighter, { hp: 400, maxHp: 400 });
    const fight = new HallFight('arrows', this.open, you, { foes, slots: [] });
    fight.level = 3;
    if (ward) { fight.slots.holds(['protection_from_arrows']); }
    return fight;
  }
  static on(fight: HallFight, seconds: number): Receipt[] {
    return Array.from({ length: Math.round(seconds * HallClock.ticks) }, () => fight.on([0, 0])).flat();
  }
  static left({ player: { fighter } }: HallFight): number {
    return fighter.statuses.find(s => s.id === HallArrows.is.lays)?.amount ?? 0;
  }
  static harm(all: readonly Receipt[]): number {
    return all.flatMap(r => r.kind === 'harms' && r.who === 'you' ? [r.harm] : []).reduce((a, b) => a + b, 0);
  }
}

describe('protection from arrows', () => {
  test('has every stone and arrow stop in the air before them, and they are not harmed', () => {
    const kinds = ['archer', 'slinger', 'trapper'] as const, fight = Warded.fight(kinds), all = Warded.on(fight, 5);
    const hung = all.flatMap(r => r.kind === 'hangs' ? [r] : []);
    expect(hung.length).toBeGreaterThan(3);
    for (const { at } of hung) { expect(Math.hypot(...at)).toBeCloseTo(HallArrows.is.far, 3); }
    expect([Warded.harm(all), all.some(r => r.kind === 'breaks')]).toEqual([0, false]);
    expect(Warded.harm(Warded.on(Warded.fight(kinds, false), 5))).toBeGreaterThan(0);
  });
  test('is worn by the harm that it stops, and is a while in coming again', () => {
    const fight = Warded.fight(['archer', 'archer', 'archer', 'archer']), at: number[] = [];
    Warded.on(fight, 0.1);
    expect(Warded.left(fight)).toBe(30);
    for (let s = 0; s < 60; s++) { Warded.on(fight, 1); at.push(Warded.left(fight)); }
    const gone = at.indexOf(0), again = at.findIndex((left, s) => s > gone && left > 0);
    expect(at.slice(0, gone).every((left, i) => i === 0 || left <= at[i - 1]!)).toBe(true);
    expect([gone > 3, again - gone >= HallArrows.is.rests - 1]).toEqual([true, true]);
  });
  test('is no help against a spell', () => {
    const all = Warded.on(Warded.fight(['adept']), 8);
    expect([all.some(r => r.kind === 'hangs'), Warded.harm(all) > 0]).toEqual([false, true]);
  });
  test('is learned early, stands in the aura, and is filmed with archers', () => {
    const self = new HallSelf(HallCast.you([0, 0]));
    for (let level = 2; level <= 3; level++) { self.rises(); }
    expect(self.lessons).toContain('protection_from_arrows');
    self.learns('protection_from_arrows');
    expect(self.standing).toContainEqual({ slot: 'aura', spell: 'protection_from_arrows' });
    const film = HallFilm.of({ spells: ['protection_from_arrows'] }, { level: 3, start: [0, 0] }, 0)!;
    const all = Array.from({ length: film.lasts }, () => film.on()).flat();
    expect(all.filter(r => r.kind === 'hangs').length).toBeGreaterThanOrEqual(4);
  });
});
