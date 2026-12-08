import { describe, expect, it } from 'bun:test';
import { QuantitySaving, type Saved } from '../../scripts/quantity/saving';
import type { Return } from '../../scripts/economy-loop';
import type { Trip } from '../../scripts/quantity/expeditions';

// The world gate's reading of something worth saving for (OR-6800, OR-5443; scripts/quantity/saving.ts): read on s0
// alone at a fixed return it moved with the dice, so it is read over seven reference lives, a life that fell before
// its fifth return is left out of the medians (read as nothing piled, it had flattered them), and the claim (the same
// trips until the purse holds her price, her hire at the next, the trips after otherwise) is read of each life. On
// hand-built returns: no world.
const ret = (coin: number, at: { hand?: number; earned?: number } = {}): Return => ({ n: 0, coin, rations: 0, afford: 0,
  dear: 0, dearest: ['', 0], earned: { sale: at.earned ?? 0 }, spent: at.hand ? { hand: at.hand } : {}, eaten: 0,
  prepared: [], items: 0, fell: false, deepest: 0, rooms: 0, watches: 0, hungry: 0, ration: 0 });
const trip = (fights: number, avoided: number) => ({ fights, approach: { attacks: 0, avoided, traps: 0, risked: 0,
  deepest: 0, turned: '' } }) as unknown as Trip;
const life = (seed: string, hired: number[], piled: number, spent: number): Saved =>
  ({ seed, hired, alone: hired, held: seed === 'a', why: '', piled, spent });
describe('the saving measure', () => {
  it('reads seven reference lives, the gate\'s and the page\'s', () => {
    expect(QuantitySaving.seeds).toEqual(['s0', 's4', 's7', 'pufopude', 'talirawe', 'nuvabefu', 'tazegoze']);
  });
  it('leaves a life fallen before its fifth return out of the medians, and says it', () => {
    const lives = [life('a', [1, 2, 3, 4, 300], 300, 40), life('b', [1, 2, 3, 4, 100], 100, 80),
      life('c', [1, 2, 3], 0, 350)];
    expect(QuantitySaving.piled(lives).value).toBe(200);
    expect(QuantitySaving.spent(lives).value).toBe(60);
    expect(QuantitySaving.piled(lives).note).toContain('fell before a fifth return: c');
    expect(QuantitySaving.saved(lives).value).toBe(33);
  });
  it('holds the claim only where she is saved for, bought at the next return, and changes the trips after', () => {
    const before = [ret(50, { earned: 50 }), ret(120, { earned: 70 }), ret(210, { earned: 90 })];
    const alone = { returns: [...before, ret(300, { earned: 90 }), ret(400)],
      trips: [0, 0, 0, 1, 1].map(n => trip(n, 1)) };
    const hired = { returns: [...before, ret(150, { hand: 200, earned: 140 }), ret(260)],
      trips: [0, 0, 0, 3, 2].map(n => trip(n, 0)) };
    expect(QuantitySaving.claim(hired, alone)).toEqual({ held: true, why: 'taken on at return 4' });
    // Bought in one trip's takings, she was not saved for.
    const rich = { ...hired, returns: [ret(50, { earned: 250 }), ...hired.returns.slice(1)] };
    const poorer = { ...alone, returns: [ret(50, { earned: 250 }), ...alone.returns.slice(1)] };
    expect(QuantitySaving.claim(rich, poorer).held).toBe(false);
    // With her, no more fights than without: not held.
    expect(QuantitySaving.claim({ ...hired, trips: alone.trips }, alone).why).toBe('no more fights with her');
  });
});
