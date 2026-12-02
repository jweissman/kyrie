import { describe, expect, it } from 'bun:test';
import { CombatModel } from '../../src/ui/combat-model';

// A fight over says no foe's intent (the contact sheet of 2 December, fight-1202: on the frame that ended a lost fight
// each banshee still said "wait" under its name, as if the fight went on).
type Intent = (f: unknown, state: unknown) => string | undefined;
const intent = (CombatModel as unknown as { intent: Intent }).intent.bind(CombatModel);
describe('a foe\'s intent', () => {
  const foe = { id: 'b1', hp: 9, windup: undefined };
  const state = { order: ['b1'], intents: { b1: { ability: 'wait' } }, combatants: [] };
  it('is said while the fight goes on', () => {
    expect(intent(foe, { ...state, outcome: null })).toBeTruthy();
  });
  it('is said of no foe once the fight is over', () => {
    expect(intent(foe, { ...state, outcome: 'defeat' })).toBeUndefined();
  });
});
