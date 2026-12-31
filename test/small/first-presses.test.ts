import { describe, expect, it } from 'bun:test';
import { QualityBands } from '../../scripts/quality/bands';
import { FirstPresses } from '../../scripts/quality/first-presses';
import { type Pressed, PressedMeasures, type World } from '../../scripts/quality/pressed-measures';
import { Quality } from '../../scripts/quality/quality';

// How a new life's first four presses are read (OR-14009); the presses themselves are the night's, minutes of them. Its
// reading took up all that a world held back before the first act, so that a press waiting for less, or for more, was
// one no night could tell from another.
class Lives {
  static pressed(world: World, atOnce: number[], read: number[], unlike: string[] = []): Pressed {
    const four = (xs: number[]) => xs.map(x => ({ ms: { least: x, median: x * 2 }, frame: { least: x / 2, median: x },
      held: 0 }));
    return { world, labels: [], rounds: 4, by: 20, unlike, ways: { atOnce: four(atOnce), read: four(read),
      whole: four([100, 100, 100, 100]) } };
  }
  static all(more: Partial<Record<World, Pressed>> = {}): Pressed[] {
    return PressedMeasures.worlds.map(w => more[w] ?? this.pressed(w, [600, 120, 160, 240], [200, 100, 100, 100]));
  }
}
describe('the first four presses of a life, as the night reads them', () => {
  it('are the first, and the slowest of the three after it, at once and after a reader\'s pause', () => {
    const read = PressedMeasures.read(Lives.all());
    expect([read.kiteFirstAtOnce, read.kiteNextAtOnce, read.kiteFirstRead, read.kiteNextRead].map(r => r.value))
      .toEqual([30, 12, 10, 5]);
    expect(Object.keys(read).sort()).toEqual([...PressedMeasures.names].sort());
    // The milliseconds of all four are said with each, and what a press costs by itself.
    expect(read.kiteNextAtOnce.note).toContain('600, 120, 160, 240 ms (the middle 1200, 240, 320, 480)');
    expect(read.kiteNextAtOnce.note).toEndWith('with nothing held at all 100, 100, 100, 100');
  });
  // The first made half and the third doubled had been one sum, and no slower.
  it('tell a press made slower from one made quicker beside it', () => {
    const before = PressedMeasures.read(Lives.all());
    const after = PressedMeasures.read(Lives.all({ kite: Lives.pressed('kite', [300, 120, 480, 220], [200, 100, 100, 100]) }));
    const slower = PressedMeasures.timed.filter(m => !QualityBands.holds(m, after[m].value, before[m].value!));
    expect(slower).toEqual(['kiteNextAtOnce']);
  });
  it('hold no night on which a life has another page or another record than the first, however quick', () => {
    const [a, b] = [{ rows: ['x', 'y'], record: 'r' }, { rows: ['x', 'z'], record: 'r' }];
    expect(FirstPresses.unlike(a, { ...a })).toBeUndefined();
    expect(FirstPresses.unlike(a, b)).toBe('the page after press 1 has other rows\ny\nz');
    expect(FirstPresses.unlike(a, { ...a, record: 's' })).toBe('the record is another\'s');
    const { pressedUnlike } = PressedMeasures.read(Lives.all({ a1: Lives.pressed('a1', [1, 1, 1, 1], [1, 1, 1, 1],
      ['a1, read, round 2: the page after press 1 has other rows\ny\nz']) }));
    expect(pressedUnlike).toEqual({ value: 1, note: 'a1, read, round 2: the page after press 1 has other rows' });
    expect(Quality.holds('pressedUnlike', 1, 0)).toBe(false);
  });
  it('are begun by another of the three ways each round, so that none is always read cold', () => {
    expect([0, 1, 2, 3].map(n => FirstPresses.order(n))).toEqual([['atOnce', 'read', 'whole'],
      ['read', 'whole', 'atOnce'], ['whole', 'atOnce', 'read'], ['atOnce', 'read', 'whole']]);
  });
  // A world left out is no reading, and does not pass for a good one.
  it('are not held where a world was pressed by nobody', () => {
    const read = PressedMeasures.read([Lives.pressed('s0', [1, 1, 1, 1], [1, 1, 1, 1])]);
    expect(read.a1FirstRead).toEqual({ value: null, note: 'not read' });
    expect(QualityBands.holds('a1FirstRead', read.a1FirstRead.value, 10)).toBe(false);
  });
});
