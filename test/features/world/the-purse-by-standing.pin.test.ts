import { describe, expect, it } from 'bun:test';
import { Wealth } from '../../../src/world/wealth';
import { Standings } from '../../../src/world/standings';
import { ScreenPurse } from '../../../src/ui/screen-purse';
import { ToastWords } from '../../../src/presentation/toast-words';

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
  it('charts a hero five coin, and keeps today\'s start the origin\'s until the hero\'s own comes (OR-7518)', () => {
    expect(Wealth.coin('hero', 0)).toBe(5);
    expect(Start.coin(undefined)).toBe(12);
    expect(Standings.kit({}).charted).toBeUndefined();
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
  it('tells a prince what was paid or got, and never what is left of a purse that is not counted', () => {
    expect(ToastWords.sum({ n: -6, left: Wealth.uncounted - 6 }, 'coin', 'pay')).toBe('You pay 6 coin');
    expect(ToastWords.sum({ n: 66, left: Wealth.uncounted + 60 }, 'coin', 'gain')).toBe('You gain 66 coin');
    expect(ToastWords.sum({ n: -6, left: 0 }, 'coin', 'pay')).toBe('You pay 6 coin (none left)');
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
});
