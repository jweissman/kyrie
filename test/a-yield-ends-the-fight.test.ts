import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleWriter, World, type Operator } from 'kyr-lang';
import { Aftermath } from '../src/campaign/aftermath';
import type { CombatEvent } from '../src/model';

// A bout the company loses ends the fight (the contested opening's yard: "You are beaten, and yield" was told twice,
// the fight going on and then won). The captain had warned the company as it came; beaten, the company yielded, but
// the warning stood, and its patience run out fell on the company again in the same act. A yield spends the warning,
// the halt and the assault with it, for every client: the fragment's relations alone, no world.
const world = (): World => {
  const m = ModuleParser.parse(`Module y "Y" { Kind group. Relation yielded(group, group). Relation assails(group, group).
    Relation warned(group, group). Relation halts(group, group). Entity party: group "You". Entity captain: group "Captain".
    Initially Assert warned(captain, party). Initially Assert halts(captain, party). Initially Assert assails(captain, party). }`);
  return new World(m).apply(m.initial);
};
const attack = { id: 'attack(party,captain)', actor: 'party', resolve: { name: 'combat', args: ['captain'] } } as unknown as Operator;
const end = (outcome: 'fighters' | 'goblins'): CombatEvent[] => [{ type: 'end', turn: 3, outcome, reason: 'yielded' }];
const holds = (w: World, name: string, ...args: string[]) => w.test(ModuleWriter.call(name, ...args));

describe('a bout lost', () => {
  it('is yielded, and the warning, the halt and the assault are spent with it', () => {
    const w = Aftermath.rout(world(), attack, end('goblins'));
    expect(holds(w, 'yielded', 'party', 'captain')).toBe(true);
    for (const r of ['warned', 'halts', 'assails']) { expect([r, holds(w, r, 'captain', 'party')]).toEqual([r, false]); }
  });
  it('won, leaves the company unyielded', () => {
    expect(holds(Aftermath.rout(world(), attack, end('fighters')), 'yielded', 'party', 'captain')).toBe(false);
  });
});
