import { expect } from 'bun:test';
import type { Journey } from '../../src/session/journey';

// The two ways through the mill grate and the company the player takes up to the yard.
export const pit = (j: Journey) => j.holds('at', 'party', 'region__s1_oubliette_pit');
export const grate = (j: Journey, state: string) => j.holds('state', 'oubliette__pitgrate', `oubliette__${state}`);
export const aledFree = (j: Journey) => j.holds('freedBy', 'oubliette__miller', 'party');
export const has = (j: Journey, flag: string) => j.holds(`oubliette__${flag}`, 'party');
// A check's outcome forced for the steps that need it (Journey.roll), the die let fall again after.
export const rolled = async (j: Journey, outcome: 'pass' | 'fail', ...steps: string[]): Promise<void> => {
  j.roll(outcome);
  try { await j.play(...steps); } finally { j.roll(); }
};
// Three matches struck against the draught (none can beat twenty-five unsheltered), and Wenna's flint lights it.
export const dark = ['Strike a match, three left', 'Strike a match, two left', 'Strike a match, one left'];
// Lit, and Wenna asked how to get out: her plan is hers to tell when she is asked, the pit lit (OR-8721).
export const lit = [...dark, 'Ask Wenna how to get out'];
// Lit (Wenna tells her plan through the bars), the fire banked and Kell taken off the ladder, the grate open.
export const freed = async (j: Journey): Promise<void> => {
  await j.play(...lit, 'Bank the fire under the straw');
  await rolled(j, 'pass', 'Take Kell as he steps off the ladder');
};
// Out of the pit into the cellar, the gear taken back, the rats fought (OR-8733: the first fight, Wenna still below).
export const below = async (j: Journey): Promise<void> => {
  await freed(j);
  await j.play('To the wheel-race cellar', 'Gather up what lies here');
  for (let n = 0; n < 12 && j.offers('Attack'); n++) { await j.play('Attack'); }
};
// And Wenna freed from under the race-grating by Aled's iron bar.
export const armed = async (j: Journey): Promise<void> => {
  await below(j);
  expect(j.holds('recovered', 'oubliette__bar')).toBe(false);
  await j.play('Take the iron bar off the wheel-shaft', 'Lever up the race-grating');
  expect(j.holds('recovered', 'oubliette__bar')).toBe(true);
};
