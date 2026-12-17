import { afterEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PresenterNode } from '../../src/presentation/presenter-graph';
import { Shut } from '../../src/presentation/shut';
import { KnownWays } from '../../src/presentation/known-ways';

// The presenter's queries moved onto the presenter graph one at a time (OR-9743, the architecture review of 24
// December): a thing barring a way (Shut's node), and a search of the known ways (KnownWays' node). Each is held from
// one world to the next while nothing it read is written, and is the query worked out whole (the eager oracle). A
// green, a lane off it and a corn-store whose padlock wants lockwork, which no one has.
const store = `
  Place green "the green" is room at 0, 0 outdoors.
  Place lane "the lane" is room at 0, 1 outdoors.
  Place store "the corn-store" is room at 1, 0 indoors.
  Passage track "the track" is path between green and lane.
  Passage door "the corn-store door" is door between green and store.
  Thing lock "the corn-store padlock" on door {
    State locked blocking "".
    State open "The padlock hangs open on its hasp.".
    Change pick "Pick the padlock" from locked to open needing lockwork.
  }
  Initially Assert state(lock, locked).
  Company party "You" of 1 at green.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
// The times each node is worked out, by its name.
const counted = (): Map<string, number> => {
  const times = new Map<string, number>();
  PresenterNode.told = (node: string) => { times.set(node, (times.get(node) ?? 0) + 1); };
  return times;
};
afterEach(() => { PresenterNode.told = undefined; PresenterNode.oracle = false; });

describe('the presenter\'s queries on the presenter graph', () => {
  it('works out a thing barring a way once, and holds it across a step somewhere new', async () => {
    const t = await Tiny.start(store, { party, horizon: ['probing'] }), times = counted();
    PresenterNode.oracle = true;
    expect(Shut.told(t.campaign)).toBe(false);
    expect(times.get('barred')).toBe(1);
    await t.perform('go(t__track,t__lane)');
    expect(t.world.one('at', 'party')).toBe('t__lane');
    expect(Shut.told(t.campaign)).toBe(false);
    expect(times.get('barred')).toBe(1);
  });
  it('holds a search of the known ways where an act writes nothing it read, and checks it once a world', async () => {
    const t = await Tiny.start(store, { party, horizon: ['probing'] }), times = counted();
    PresenterNode.oracle = true;
    const tree = KnownWays.tree(t.campaign, 't__green');
    expect(tree.order).toEqual(['t__green', 't__lane']);
    expect(KnownWays.tree(t.campaign, 't__green')).toBe(tree);
    expect(times.get('ways searched')).toBe(1);
    await t.perform('wait');
    expect(KnownWays.tree(t.campaign, 't__green')).toBe(tree);
    expect(times.get('ways searched')).toBe(1);
  });
});
