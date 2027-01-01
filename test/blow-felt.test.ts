import { describe, expect, test } from 'bun:test';
import { BlowFelt, type Weighed } from '../web/arenas/blow-felt';

const blow = (harm: number, more: Partial<Weighed> = {}): Weighed =>
  ({ harm, share: 0.1, kills: false, with: 'melee', way: [1, 0], ...more });
// For how many milliseconds time stood still, in so many frames.
const stood = (felt: BlowFelt, frames: number, each: (frame: number) => void = () => undefined): number => {
  let ms = 0;
  for (let i = 0; i < frames; i++) { each(i); felt.on(16); ms += felt.held ? 16 : 0; }
  return ms;
};

describe('how heavy a blow is felt to be', () => {
  test('a small one is nothing, and forty at once stop time once, for no longer than a tenth of a second', () => {
    const small = new BlowFelt();
    small.struck(blow(4));
    expect([stood(small, 20), small.shaken()]).toEqual([0, [0, 0]]);
    const many = new BlowFelt();
    for (let i = 0; i < 40; i++) { many.struck(blow(5, { with: 'fireball' })); }
    expect(stood(many, 60)).toBeWithin(40, 100);
  });
  test('the heavier stops it for longer and shakes the view further, along the way that it went', () => {
    const [light, heavy] = [20, 60].map(harm => {
      const felt = new BlowFelt();
      felt.struck(blow(harm));
      felt.on(16);
      return felt;
    }) as [BlowFelt, BlowFelt];
    expect(heavy.shaken()[0]).toBeGreaterThan(light.shaken()[0]);
    expect(light.shaken()[0]).toBeGreaterThan(Math.abs(light.shaken()[1]));
    expect(stood(heavy, 30)).toBeGreaterThan(stood(light, 30));
    expect(Math.hypot(...heavy.shaken())).toBeLessThan(0.01);
  });
  test('blow upon blow does not hold time up: it goes on for the most of every second', () => {
    const felt = new BlowFelt();
    expect(stood(felt, 62, () => { felt.struck(blow(80)); })).toBeWithin(100, 320);
  });
});
