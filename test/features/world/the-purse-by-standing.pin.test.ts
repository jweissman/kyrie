import { describe, expect, it } from 'bun:test';
import { Wealth } from '../../../src/world/wealth';
import { Standings } from '../../../src/world/standings';
import { Hires } from '../../../src/world/hires';
import { ScreenPurse } from '../../../src/ui/screen-purse';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The purse by standing (OR-7451; the owner's
// play, 4 December: "commoner should start with literally nothing. Hero has maybe 5gp at level 0 ... Aristocrat can
// start with 10k gp ... Prince should not have monetary constraints"). A new life's coin is the wealth chart's
// (data/generation/tables/wealth.json) by its standing and level, whatever its origin's or its trade's; every client
// begins a life through Standings.started, so every client sets out with it. No world is started: the chart and the
// start's seam are the semantics under test.
class Start {
  static coin(standing: string | undefined, level?: number): number | undefined {
    return Standings.started({ start: 'green', coin: 12 }, { ...standing ? { standing } : {}, ...level ? { level } : {} })
      .coin;
  }
}

describe('World › The purse by standing', () => {
  it('sets a commoner out with nothing at level 0 or 1', () => {
    expect(Start.coin('commoner')).toBe(0);
    expect(Start.coin('commoner', 1)).toBe(0);
    expect(Standings.kit({ standing: 'commoner' }).charted).toBe(true);
  });
  it('sets a hero out with five coin, the origin\'s purse not added', () => {
    expect(Start.coin(undefined)).toBe(5);
    expect(Start.coin('hero', 1)).toBe(5);
  });
  it('sets an aristocrat out with ten thousand', () => {
    expect(Start.coin('aristocrat')).toBe(10_000);
  });
  it('counts no purse for a prince: the world holds more than anything costs, said as uncounted', () => {
    expect(Wealth.purse('prince', 0)).toBe('uncounted');
    expect(Start.coin('prince')).toBe(Wealth.uncounted);
    expect(Wealth.uncounted).toBeGreaterThanOrEqual(ScreenPurse.uncounted);
    expect(Wealth.coin('aristocrat', 20)).toBeLessThan(ScreenPurse.uncounted);
  });
  it('rises by level as the Dungeon Master\'s Guide\'s starting wealth does', () => {
    for (const s of ['commoner', 'hero', 'aristocrat']) {
      const by = Array.from({ length: 21 }, (_, l) => Wealth.coin(s, l));
      expect(by.every((c, l) => l === 0 || c >= by[l - 1]!)).toBe(true);
    }
    expect(Wealth.coin('hero', 5)).toBe(637);
    expect(Wealth.coin('hero', 11)).toBe(6375);
    expect(Wealth.coin('hero', 17)).toBe(21_375);
  });
  it('lets a commoner or hero hire one mediocre companion after a first expedition, and not two', () => {
    // The one waiting on the deep's ledge comes for a share of the take, owed, not coin before going down: a lone hero
    // is not sent down alone (talirawe's first descent had fallen).
    expect(Hires.share).toBeLessThan(Hires.mediocre);
    // The first level holds more than seventy-five on every page seed (the-first-level-pays); the median first return
    // the world gate reads is about eighty.
    const firstReturn = 80;
    for (const s of ['commoner', 'hero']) {
      expect(Start.coin(s)).toBeLessThan(Hires.mediocre);
      expect(Start.coin(s)! + firstReturn).toBeGreaterThanOrEqual(Hires.mediocre);
      expect(Start.coin(s)! + firstReturn).toBeLessThan(2 * Hires.mediocre);
    }
  });
});
