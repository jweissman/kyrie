import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Processes } from '../../src/process/processes';

// The rule of a lock opened by art (probing.kyr) is of any thing a lockwork change is of. Asked of a wheel that takes a
// governor and no lockwork, every state the wheel can be put in had been a step of the aim to set it right, and the
// wheel's own page led with watching it go round, the governor in the company's hands.
const wheel = (takes: string) => `
  Place cut "The foot of the cut" is room.
  Company party "You" of 1 at cut.
  Thing wheel "the wheel in the wall" at cut {
    State knocking "It knocks as it turns.". State watched "It knocks at every seventh turn.".
    State true_count "It turns true.".
    Change watch "Watch the wheel go round" from knocking to watched.
    Change govern "Set the governor in the hub" from watched to true_count${takes}.
  }
  Objective home when not state(wheel, true_count) toward wheel "Set the wheel right.".
  Goal state(wheel, true_count).`;
const waits = async (takes: string) => {
  const t = await Tiny.start(wheel(takes), { horizon: ['services', 'probing'] });
  return Processes.held(t.campaign)[0]!.waitsOn!.calls.map(c => c.name);
};
describe('a rule asked of a thing it could never come to hold of', () => {
  it('gives an aim nothing to wait on', async () => {
    expect(await waits('')).toEqual(['state']);
  });
  it('is asked where one change of the thing is all the rule wants', async () => {
    expect(await waits(' needing lockwork')).toEqual(expect.arrayContaining(['state', 'tried']));
  });
});
