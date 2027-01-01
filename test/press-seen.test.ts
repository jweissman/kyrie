import { expect, test } from 'bun:test';
import { Blocks } from '../web/effects/blocks';
import type { Placed } from '../web/effects/figure-sheet';
import { Press } from '../web/effects/press';
import { Callings } from '../web/arenas/figure/callings';

// Whoever plays always finds themselves in a press (OR-14400): told here by where bodies stand, as a painter has them.
const stands = (x: number, y: number, tall = 1.42): Placed => ({ one: { id: `${x}/${y}`, at: [x, y], tall, unit: 45,
  put: [x * 45, y * 45] }, to: [x * 45 - 40, y * 45 - 80, x * 45 + 40, y * 45 + 10], from: [0, 0, 1, 1],
  feet: [40, 80], square: [0.1, 0.1] });
const you = stands(10, 10), press = (): Press => new Press(Blocks.of([{ what: 'thing', kind: 'effigy',
  at: [18, 20, 4, 4], high: 4, outline: [[18, 18], [22, 18], [22, 24], [18, 24]] }]));

test('they are hidden by whoever stands before them, and by nobody behind or beside them', () => {
  const by = press(), hidden = (...all: Placed[]): number => by.hidden(you, [you, ...all]);
  expect(hidden()).toBe(0);
  expect(hidden(stands(10, 9.6), stands(11.5, 10.3))).toBe(0);
  expect(hidden(stands(10.1, 10.5))).toBeGreaterThan(0.4);
  expect(hidden(stands(10, 11.5, 2.75))).toBeGreaterThan(0.5);
  // A rat at their feet hides next to nothing of them.
  expect(hidden(stands(10, 10.1, 0.25))).toBeLessThan(0.1);
});
test('a tall thing before them hides them too', () => {
  const by = press(), behind = stands(20, 21);
  expect(by.hidden(behind, [behind])).toBe(1);
  const before = stands(20, 24.5);
  expect(by.hidden(before, [before])).toBe(0);
});
test('their outline comes at once and goes slowly, and does not flicker as one runs past', () => {
  const by = press(), crowd = [you, stands(10.1, 10.5)], parts: number[] = [];
  let seconds = 1;
  by.now(you, crowd, { seconds, still: false });
  const goes = (all: readonly Placed[], frames: number): void => {
    for (let i = 0; i < frames; i++) { parts.push(by.now(you, all, { seconds: seconds += 1 / 60, still: false })); }
  };
  goes(crowd, 15);
  expect(parts.at(-1)).toBe(1);
  // Now and then nobody is before them for a moment.
  for (let i = 0; i < 20; i++) { goes([you], 5); goes(crowd, 5); }
  expect(Math.min(...parts.slice(15))).toBeGreaterThan(0.8);
  const steps = parts.slice(1).map((n, i) => Math.abs(n - parts[i]!));
  expect(Math.max(...steps)).toBeLessThan(0.15);
  goes([you], 60);
  expect(parts.at(-1)).toBe(0);
});
test('the line is in the light colour of the cloak of each calling', () => {
  const [r, g, b] = Callings.line('warrior'), [x, y, z] = Callings.line('mage');
  expect([r, r > 1.6 * g, r > 1.6 * b]).toEqual([255, true, true]);
  expect([z, z > 1.6 * x, z > y]).toEqual([255, true, true]);
});
