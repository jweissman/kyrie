import { describe, expect, it } from 'bun:test';
import type { Operator } from 'kyr-lang';
import { Curious } from '../../src/autoplay/curious';
import type { Journey } from '../../src/session/journey';

// The curious player's bounds as its words say them (the content-wiring audit's fifth and sixth ranks, 3 December):
// "nothing new in 72 hours" is 72 hours in a row, anything new starting the count again (it had counted every wait,
// so an adventure whose end comes on its fourth day was given up on its third); and it picks no quarrel: an act that
// sets someone on whoever does it is not tried, read from what it does, not its name (Sennet's challenge, a fight the
// census then lost at the Lists).
const act = (id: string, success: Operator['success'], failure: Operator['failure'] = []) =>
  ({ id, name: id, description: '', requires: { kind: 'true' }, success, failure, cost: 0, time: 0 }) as unknown as Operator;
const assails = (who: string) => ({ kind: 'assert' as const, call: { kind: 'call' as const, name: 'assails', args: [who, 'actor'] } });
// A journey of one room where an hour's wait is all there is, but a new room is opened at the given steps.
const journey = (opens: number[], ops: Operator[] = []) => {
  let step = 0, room = 'p__yard';
  const j = {
    campaign: { running: true, world: { module: { actions: ops, entities: [] }, one: () => room } }, taken: [],
    watch: () => step,
    screen: () => ({ clock: `${step}`, place: { id: room }, people: [], observed: [], trade: [] }),
    choices: () => [{ label: 'Wait an hour', full: 'Wait an hour', command: 'wait_hour' },
      ...ops.map(o => ({ label: o.id, full: o.id, command: o.id }))],
    perform: async (command: string) => {
      if (command === 'wait_hour') { step++; if (opens.includes(step)) { room = `p__room_${step}`; } }
    },
  };
  return j as unknown as Journey;
};

describe('the curious player\'s bounds', () => {
  it('stops after so many hours in a row with nothing new, the count starting again on anything new', async () => {
    const reach = await new Curious(journey([50]), new Set(), undefined, { within: 'p__', until: () => false, idle: 72 })
      .play(500);
    expect(reach.ended).toBe('nothing new in 72 hours');
    expect(reach.steps).toBe(50 + 72);
    expect(reach.idle).toBe(50 + 72);
  });
  it('does not try an act that sets someone on it, as it comes off or as it fails', () => {
    expect(Curious.provokes(act('p__challenge', [assails('p__salamander')]))).toBe(true);
    expect(Curious.provokes(act('p__haggle', [], [assails('p__hands')]))).toBe(true);
    expect(Curious.provokes(act('p__look', [{ kind: 'assert', call: { kind: 'call', name: 'seen', args: ['actor'] } }])))
      .toBe(false);
  });
  it('waits rather than step into the ring', async () => {
    const ring = act('p__challenge', [assails('p__salamander')]);
    const reach = await new Curious(journey([], [ring]), new Set(), undefined, { within: 'p__', until: () => false, idle: 3 })
      .play(10);
    expect([...reach.actsTaken]).toEqual([]);
    expect(reach.ended).toBe('nothing new in 3 hours');
  });
});
