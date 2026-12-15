import { describe, expect, it } from 'bun:test';
import type { MemberRow } from '../../../src/presentation/screen-types';
import { CharacterSheets } from '../../../src/presentation/character-sheet';
import { QualityWords } from '../../../src/presentation/quality-words';
import { ZxSides } from '../../../web/reader/spectrum/zx-sides';
import { ZxGrids } from '../../../web/reader/spectrum/zx-grid';
import { ZxScreen } from '../../../web/reader/spectrum/zx-screen';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's statbox says every name
// whole (OR-2544, the lookbook's character frame at 390×844: HEAL, LEVE, STRE, DEXT, INTE, WISD, CONS, CHAR, where a
// desk said them whole). Each quality is one line, its name, its bar, its modifier and its word (OR-8189). At a desk
// its name is whole and its bar eight cells; on a phone it is the engine's short name for it (STR, DEX:
// CharacterSheets.shorts, as a stat block says them), the rest whole (HEALTH, LEVEL), and its bar four, so that the
// longest name beside the bar and the longest word fits the box's line: the whole width of a phone's narrowest grid
// (fifteen cells, at one or two device pixels to one; seventeen at three), a desk's twenty beside the painting, less a
// character's padding each side and one for the face's measure. Two lines a quality on a phone (tried first) said the
// names whole but pushed Wisdom and below out of the box; short names with a bar of eight still cut HEALTH on the
// narrowest grid.
class Statbox {
  // A member at their longest: every quality said by its longest word, after its modifier ("+4").
  static member(): MemberRow {
    const qualities = (Object.keys(QualityWords.scales) as (keyof typeof QualityWords.scales)[]).map(id => ({ id,
      name: CharacterSheets.names[id], short: CharacterSheets.shorts[id], score: 18,
      word: [...QualityWords.scales[id]].sort((a, b) => b.length - a.length)[0]! }))
      .map(q => ({ ...q, said: q.word, mod: 4 }));
    return { hp: 14, maxHp: 14, level: 1, sheet: { qualities } } as unknown as MemberRow;
  }
  // Characters a line of the box is sure to hold.
  static line(cells: number): number { return cells * 2 - 3; }
  // The statbox's columns are shared by its lines: the longest name, the bar, the longest value, a character apart.
  static widest(phone: boolean): number {
    const gauges = ZxSides.stats(Statbox.member());
    return Math.max(...gauges.map(g => ZxScreen.named(g, phone).length)) + 1 + ZxScreen.bar(phone) + 1
      + Math.max(...gauges.map(g => g.value.length));
  }
}

describe('Interface › The Spectrum\'s statbox says every name whole', () => {
  it('says each quality by the engine\'s short name and a bar of four on a phone, fitting its narrowest line', () => {
    const phone = ZxGrids.of(390, 844, 1), gauges = ZxSides.stats(Statbox.member());
    expect([phone.cols, ZxGrids.of(390, 844, 2).cols, ZxGrids.of(390, 844, 3).cols]).toEqual([15, 15, 17]);
    expect(gauges.map(g => ZxScreen.named(g, true))).toEqual(['HEALTH', 'LEVEL', 'STR', 'DEX', 'CON', 'INT', 'WIS',
      'CHA']);
    expect(Statbox.widest(true)).toBeLessThanOrEqual(Statbox.line(phone.cols));
  });
  it('says each name whole at a desk, fitting its line beside the bar and the longest word', () => {
    const desk = ZxGrids.of(1280, 800, 1), gauges = ZxSides.stats(Statbox.member());
    expect(gauges.map(g => ZxScreen.named(g, false))).toContain('CONSTITUTION');
    expect(Statbox.widest(false)).toBeLessThanOrEqual(Statbox.line(ZxGrids.place(desk, true, 10).width));
    expect(ZxScreen.short(gauges, desk)).toBe(false);
  });
  // A desk's narrower box (OR-8748: sixteen cells at 1024 by 768, eighteen at 820 by 1180, where the names whole had
  // been cut): the short names and a bar of four, as on a phone.
  it('says each quality short at a desk whose box is too narrow for the names whole', () => {
    const gauges = ZxSides.stats(Statbox.member());
    for (const grid of [ZxGrids.of(1024, 768, 1), ZxGrids.of(820, 1180, 1)]) {
      expect(ZxScreen.short(gauges, grid)).toBe(true);
      expect(Statbox.widest(true)).toBeLessThanOrEqual(Statbox.line(ZxGrids.place(grid, true, 10).width));
    }
  });
});
