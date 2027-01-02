import { describe, expect, test } from 'bun:test';
import { HallNews } from '../scripts/survival/hall-news';
import { HallRuns } from '../scripts/survival/hall-runs';
import { HallCast } from '../src/survival/hall-cast';
import { HallClock } from '../src/survival/hall-clock';
import { HallDraws } from '../src/survival/hall-draws';
import { HallFight } from '../src/survival/hall-fight';
import type { Body, FoeKind, Ground, Place, Receipt } from '../src/survival/hall-types';
import { HallWaves } from '../src/survival/hall-waves';

// A run always has something that it has not shown yet, and nothing in it hurts that was not seen coming (OR-14330).
const open: Ground = { stood: at => at, clear: () => true };
const begun = (foes: readonly Body[]): HallFight => new HallFight('one', open, { ...HallCast.you([0, 0]), wards: 1e6 },
  { foes, slots: [] });
const played = (fight: HallFight, seconds: number, hand: (tick: number) => Place = () => [0, 0]): Receipt[] =>
  Array.from({ length: Math.round(seconds * HallClock.ticks) }, (_, i) => fight.on(hand(i))).flat();
const many = (all: readonly Receipt[], kind: Receipt['kind']): number => all.filter(r => r.kind === kind).length;

describe('what a run has to show', () => {
  test('every wave brings a kind of foe that is new, for as long as there are any', () => {
    for (const key of ['one', 'two', 'three', 'four']) {
      const waves = new HallWaves(new HallDraws(key)), known = new Set<FoeKind>(), fresh: number[] = [];
      for (let n = 2; n <= 7; n++) {
        const kinds = waves.faces(n).flatMap(f => HallWaves.faces[f].own.map(c => c.kind));
        fresh.push(kinds.filter(k => !known.has(k)).length);
        for (const kind of kinds) { known.add(kind); }
      }
      expect([fresh.every(n => n > 0), known.size]).toEqual([true, 9]);
    }
  });
  test('who runs about for a minute is never half a minute without a foe, a thing or a choice that is new', () => {
    const { news, seconds } = HallRuns.played('go-1', 'circles', undefined, 75);
    expect(seconds).toBeGreaterThan(60);
    expect(news.length).toBeGreaterThan(7);
    const told = new HallNews();
    told.all.push(...news);
    expect(told.longest(seconds).long).toBeLessThan(HallNews.asked.every);
  });
});

describe('what hurts', () => {
  const rat = (at: Place): Body => HallCast.foe(0, at);
  test('a rat is seen to gather itself before it bites, and whoever has gone by then is not bitten', () => {
    const stays = played(begun([rat([0.8, 0])]), 0.6), gathers = stays.find(r => r.kind === 'crouches')!;
    expect(stays.find(r => r.kind === 'swings')!.tick - gathers.tick).toBe(Math.round(0.25 * HallClock.ticks));
    const goes = played(begun([rat([0.8, 0])]), 0.6, tick => [-tick * 6.75 / HallClock.ticks, 0]);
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
      const goes = played(begun([foe()]), 0.9, tick => [-tick * 6.75 / HallClock.ticks, 0]);
      expect([kind, many(goes, 'swings')]).toEqual([kind, 0]);
    }
  });
  test('a wolf springs from further off than a rat, and past whoever steps aside', () => {
    const wolf = HallCast.comes('wolf', 3, [7, 0]), fight = begun([wolf]);
    wolf.pace = 1e-6;
    expect(many(played(fight, 3), 'crouches')).toBeGreaterThan(0);
  });
});
