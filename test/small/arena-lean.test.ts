import { expect, test } from 'bun:test';
import { ArenaLean } from '../../web/arenas/arena-lean';

// Somebody who went up to the Rose Terrace with the view near was gone from it (the owner, 1 January 2027).
test('whoever walks is never near the edge of what is seen, whatever a place asks for', () => {
  for (const tall of [8, 16, 57]) {
    for (const asked of [-22, 5, 60]) { expect(Math.abs(new ArenaLean().at('a', asked, tall))).toBeLessThan(tall * 0.28); }
  }
});
test('from one storey to the next it goes evenly, and comes to what that asks for', () => {
  const lean = new ArenaLean(), steps: number[] = [];
  let was = lean.at('below', 5, 40);
  for (const ms of [0, ...Array.from({ length: 300 }, () => 16)]) {
    const now = lean.at('terrace', -8, 40, ms);
    steps.push(Math.abs(now - was));
    was = now;
  }
  expect(steps.every(s => s < 0.6)).toBe(true);
  expect(was).toBeCloseTo(-8, 1);
});
