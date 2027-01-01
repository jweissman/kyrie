import { beforeAll, describe, expect, it, spyOn } from 'bun:test';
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
const party = [{ name: 'Odo', raceId: 'elf', classId: 'mage', level: 3 }];
const yard = () => Tiny.start('Place yard "the yard" is room. Company party "You" of 1 at yard.',
  { party, horizon: ['care'], unread: true });
const lay = (t: Tiny, conditions: ConditionInstance[], spellHistory?: Record<string, number>) => {
  const store = t.campaign.tickState.creatures, lease = store.acquire([t.campaign.readout.partyIds[0]!]);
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

// Two hours waited under a ward short of half its time and a fever, by either way, with what each hour left; and how
// often anybody's facts were projected meanwhile.
const waited = async (afresh: boolean) => {
  const t = await yard(), [ward, turns] = laid(t).find(([, n]) => n >= 12)!, told: string[] = [];
  lay(t, [world(Math.floor(turns / 2) + 3, ward), world(9, 'filth_fever')], { light: 7 });
  t.campaign.refreshProjection();
  const spy = spyOn(CreatureFacts, 'project');
  QuietWatches.afresh = afresh;
  try {
    for (let h = 0; h < 2; h++) {
      await t.perform('wait_hour(party)');
      const { creatures, current } = t.campaign.tickState;
      told.push(JSON.stringify([t.world.describe(), creatures.snapshot, { ...current, world: undefined }]));
    }
    return { t, told, projected: spy.mock.calls.filter(c => c[1].length).length };
  } finally { QuietWatches.afresh = false; spy.mockRestore(); }
};

describe('a condition that only runs down', () => {
  let kept: Awaited<ReturnType<typeof waited>>, whole: typeof kept;
  beforeAll(async () => { [kept, whole] = [await waited(false), await waited(true)]; });
  it('has nobody projected again at each watch of a wait', () => {
    // The ward half spent, the fever's toll and its end, the spell forgotten: the others of the twelve ask nothing.
    expect(kept.projected).toBeLessThan(5);
    expect(whole.projected).toBeGreaterThan(11);
  });
  it('leaves the same world and the same company as every watch computed whole', () => {
    expect(kept.told).toEqual(whole.told);
  });
  // Every source, whatever it comes to read: where the count is said to be all that changed, no fact is another.
  it('changes no fact of anybody\'s, where it is said to be all that changed', () => {
    const { t } = whole, { creatures: store, definition } = t.campaign.tickState, { module } = t.world;
    const id = t.campaign.readout.partyIds[0]!, actors = definition.actors.filter(a => a.members.includes(id));
    const wrong: string[] = [], told: string[] = [];
    for (const [status, turns] of laid(t)) {
      const half = Math.floor(turns / 2);
      for (const left of [half + 2, half + 1]) {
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
