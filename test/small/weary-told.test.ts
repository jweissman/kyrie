import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { LastingTold } from '../../src/presentation/lasting-told';

// Weariness come on is told after what came of the action, not in the middle of it (A Winter in Carth's friction 14:
// "It is a long time since you slept" landed in the middle of the Ash-reeve's visit). A tower to climb, the company
// awake as long as it can be before weariness comes on (OR-7494: kite's shrine had drawn a whole country for it).
const tower = `
  Place yard "the shrine yard" is room at 0, 0 outdoors.
  Company party "You" of 1 at yard.
  Action climb "Climb the tower and look out" at yard {
    Result "The country lies open to the hills. The way down is the stair you came up.".
  }`;
describe('weariness', () => {
  it('is told after the rest of what came of the action', async () => {
    const t = await Tiny.start(tower, { horizon: ['needs'] }), c = t.campaign;
    const watch = c.world.number(ModuleWriter.call('watch', 'clock'));
    c.commitWorld(c.world.apply([{ kind: 'set', call: ModuleWriter.call('lastSlept', 'party'),
      value: ModuleWriter.number(watch - 108) }]));
    await t.perform(t.journey.choices().find(x => x.label.startsWith('Climb the tower'))!.command);
    const lines = t.leaf.exchange!.lines.map(l => l.text);
    expect(lines.join(' ')).toContain('The way down is the stair you came up.');
    expect(lines.at(-1)).toBe(LastingTold.weary(true));
  });
});
