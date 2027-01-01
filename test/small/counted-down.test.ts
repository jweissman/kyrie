import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { CountedDown } from '../../src/campaign/counted-down';
import { CreatureDeclared } from '../../src/campaign/creature-declared';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { OutsideFight } from '../../src/campaign/creature-rules';
import { QuietWatches } from '../../src/campaign/quiet-watches';
import type { ConditionInstance } from '../../src/creature';
import { Tiny } from '../support/tiny';

// A wait with somebody under a condition that only runs down asks again of nobody what nothing has changed (OR-14250):
// from night to noon, 78 watches, a company one of whom was poisoned or warded had been projected again at each of
// them, 250 to 400 ms an act, to write nothing. Held by how often a band is projected, never by the time it takes; and
// by the same waits played both ways (QuietWatches.afresh: every watch computed whole), the same to the letter.
const party = [['Ama', 'human', 'warrior'], ['Odo', 'elf', 'mage'], ['Wen', 'human', 'cleric'],
  ['Kit', 'catfolk', 'thief']].map(([name, raceId, classId]) => ({ name: name!, raceId: raceId!, classId: classId!, level: 3 }));
const yard = () => Tiny.start('Place yard "the yard" is room. Company party "You" of 4 at yard.',
  { party, horizon: ['care', 'belongings', 'canon'], unread: true });
const lay = (t: Tiny, conditions: ConditionInstance[], spellHistory?: Record<string, number>) => {
  const store = t.campaign.tickState.creatures, lease = store.acquire([t.campaign.readout.partyIds[1]!]);
  try {
    Object.assign(lease.creatures[0]!.state,
      { conditions: structuredClone(conditions), ...spellHistory ? { spellHistory } : {} });
    lease.commit(lease.creatures);
  } finally { lease.release(); }
};
const world = (remaining: number, id: string): ConditionInstance => ({ id, remaining, clock: 'world-time' });
// What the field's abilities lay that world declares, each once, with the turns of one that lays it.
const laid = (t: Tiny) => [...new Map(CreatureDeclared.of(t.world.module).field.flatMap(a => a.effects
  .flatMap(e => e.kind === 'apply' ? OutsideFight.lays(a, e.status).map(turns => [e.status, turns] as const) : []))
  .filter(([, turns]) => turns > 3))];

describe('a condition that only runs down', () => {
  afterEach(() => { QuietWatches.afresh = false; });
  it('has nobody projected again at each watch of a wait', async () => {
    const t = await yard(), [ward, turns] = laid(t).find(([, n]) => n >= 12)!;
    lay(t, [world(13, ward)], { light: 40 });
    t.campaign.refreshProjection();
    const spy = spyOn(CreatureFacts, 'project'), at: number[] = [];
    try {
      for (let h = 0; h < 4; h++) {
        const before = spy.mock.calls.filter(c => c[1].length).length;
        await t.perform('wait_hour(party)');
        at.push(spy.mock.calls.filter(c => c[1].length).length - before);
      }
    } finally { spy.mockRestore(); }
    expect(turns).toBeGreaterThan(11);
    // It is half spent and it ends on the way; the other watches, of the 24, ask nothing.
    expect(at.reduce((n, x) => n + x, 0)).toBeLessThan(5);
  });
  it('leaves the same world and the same company as every watch computed whole', async () => {
    const waited = async (afresh: boolean) => {
      const t = await yard(), [ward, turns] = laid(t).find(([, n]) => n >= 12)!, told: string[] = [];
      lay(t, [world(Math.floor(turns / 2) + 4, ward), world(9, 'poisoned')], { light: 11 });
      t.campaign.refreshProjection();
      QuietWatches.afresh = afresh;
      try {
        for (let h = 0; h < 5; h++) {
          await t.perform('wait_hour(party)');
          const { creatures, current } = t.campaign.tickState;
          told.push(JSON.stringify([t.world.describe(), creatures.snapshot, { ...current, world: undefined }]));
        }
      } finally { QuietWatches.afresh = false; }
      return told;
    };
    expect(await waited(false)).toEqual(await waited(true));
  });
  // Every source, whatever it comes to read: where the count is said to be all that changed, no fact is another.
  it('changes no fact of anybody\'s, where it is said to be all that changed', async () => {
    const t = await yard(), { creatures: store, definition } = t.campaign.tickState, { module } = t.world;
    const id = t.campaign.readout.partyIds[1]!, actors = definition.actors.filter(a => a.members.includes(id));
    const wrong: string[] = [], told: string[] = [];
    for (const [status, turns] of laid(t)) {
      const half = Math.floor(turns / 2);
      for (const left of [half + 2, half + 1, half, 2]) {
        lay(t, [world(left, status)]);
        const was = store.peek(id), before = CreatureFacts.project(t.world, actors, store);
        lay(t, [world(left - 1, status)]);
        const same = CreatureFacts.project(before, actors, store) === before;
        const alone = CountedDown.alone(was, store.peek(id), CreatureDeclared.of(module), store.catalog);
        if (alone && !same) { wrong.push(`${status} at ${left}`); }
        if (!same) { told.push(status); }
      }
    }
    expect(wrong).toEqual([]);
    expect(told.length).toBeGreaterThan(0);
  });
});
