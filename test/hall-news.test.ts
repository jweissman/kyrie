import { describe, expect, test } from 'bun:test';
import { HallNews } from '../scripts/survival/hall-news';
import { HallRuns } from '../scripts/survival/hall-runs';
import { Pace } from '../src/rules/pace';
import { HallBands } from '../src/survival/hall-bands';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallFight } from '../src/survival/hall-fight';
import type { Body, FoeKind, Ground, Place, Receipt } from '../src/survival/hall-types';

// A run always has something that it has not shown yet, and nothing in it hurts that was not seen coming (OR-14330).
const open: Ground = { stood: at => at, clear: () => true };
const begun = (foes: readonly Body[]): HallFight => new HallFight('one', open, { ...HallCast.you([0, 0]), wards: 1e6 },
  { foes, slots: [] });
const played = (fight: HallFight, seconds: number, hand: (tick: number) => Place = () => [0, 0]): Receipt[] =>
  Array.from({ length: Math.round(seconds * HallClock.ticks) }, (_, i) => fight.on(hand(i))).flat();
const many = (all: readonly Receipt[], kind: Receipt['kind']): number => all.filter(r => r.kind === kind).length;

describe('what a run has to show', () => {
  test('a kind of foe that is new comes at least once in each minute, and a band is not made up past its most', () => {
    const first = new Map<FoeKind, number>();
    for (let tick = 0; tick < 300 * HallClock.ticks; tick++) {
      for (const { kind } of HallBands.come(tick, () => 0)) { if (!first.has(kind)) { first.set(kind, tick / 30); } }
    }
    expect([...first.keys()]).toEqual(['slinger', 'ogre', 'trapper', 'goblin', 'archer', 'wolf',
      'zombie', 'adept', 'gnoll']);
    const at = [...first.values()];
    expect(at.slice(1).every((s, i) => s - at[i]! <= 60)).toBe(true);
    expect(HallBands.come(75 * HallClock.ticks, kind => kind === 'goblin' ? 12 : 99)).toEqual([]);
  });
  test('who runs about for a minute is never half a minute without a foe, a thing or a choice that is new', () => {
    const all = ['go-1', 'go-2'].map(key => HallRuns.played(key, 'circles', undefined, 75));
    // One of the two may be down before it, by ill luck.
    expect(all.filter(r => r.seconds > 60).length).toBeGreaterThan(0);
    for (const { news, seconds } of all) {
      const told = new HallNews();
      told.all.push(...news);
      expect(told.longest(seconds).long).toBeLessThan(HallNews.asked.every);
      if (seconds > 60) { expect(news.length).toBeGreaterThan(7); }
    }
  }, 20000);
});

describe('what hurts', () => {
  const rat = (at: Place): Body => HallCast.foe(0, at);
  test('a rat is seen to gather itself before it bites, and whoever has gone by then is not bitten', () => {
    const stays = played(begun([rat([0.8, 0])]), 0.6), gathers = stays.find(r => r.kind === 'crouches')!;
    expect(stays.find(r => r.kind === 'swings')!.tick - gathers.tick).toBe(Math.round(0.25 * HallClock.ticks));
    const goes = played(begun([rat([0.8, 0])]), 0.6, tick => [-tick * Pace.foot / HallClock.ticks, 0]);
    expect([many(goes, 'crouches') > 0, many(goes, 'swings')]).toEqual([true, 0]);
  });
  test('of many who are about somebody, no two begin at once', () => {
    const ring = Array.from({ length: 12 }, (_, i): Body =>
      ({ ...HallCast.foe(i, [Math.cos(i * 0.52) * 0.8, Math.sin(i * 0.52) * 0.8]) }));
    const at = played(begun(ring), 3).filter(r => r.kind === 'crouches').map(r => r.tick);
    expect(at.length).toBeGreaterThan(3);
    expect(new Set(at).size).toBe(at.length);
  });
  test('whoever strikes with their hands lifts them first, and they come down where whoever plays was', () => {
    for (const kind of ['goblin', 'zombie', 'gnoll'] as const) {
      const foe = (): Body => HallCast.comes(kind, 1, [1, 0]), stays = played(begun([foe()]), 1.2);
      expect([kind, many(stays, 'raises') > 0, many(stays, 'swings') > 0]).toEqual([kind, true, true]);
      const goes = played(begun([foe()]), 0.9, tick => [-tick * Pace.foot / HallClock.ticks, 0]);
      expect([kind, many(goes, 'swings')]).toEqual([kind, 0]);
    }
  });
  test('a wolf springs from further off than a rat, and past whoever steps aside', () => {
    const wolf = HallCast.comes('wolf', 3, [7, 0]), fight = begun([wolf]);
    wolf.pace = 1e-6;
    expect(many(played(fight, 3), 'crouches')).toBeGreaterThan(0);
  });
});
