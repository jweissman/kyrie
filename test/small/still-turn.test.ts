import { afterEach, beforeAll, describe, expect, it, mock, spyOn } from 'bun:test';
import { KyrObservations, type Operator } from 'kyr-lang';
import { Operators } from '../../src/campaign/operators';
import { PresenceGate } from '../../src/campaign/presence-gate';
import { AimAdvances } from '../../src/presentation/aim-advances';
import { Tiny } from '../support/tiny';

// A turn in which nothing is changed but the hour works little out again (the golden walk's fifty-two such turns took
// 87 ms at the median, the night of 28 December, against the 30 aimed at): counted here by what is asked again, never
// by the milliseconds. Four and twenty carters stand in a far barn, each with a word to say to whoever comes.
const folk = Array.from({ length: 24 }, (_, i) => `n${i}`);
const world = `Place green "the green" is room outdoors. Place barn "the barn" is room.
  Passage gate "the gate" is path between green and barn.
  ${folk.map((id, i) => `Person ${id} "Nan ${i}" at barn { Role "a carter". Ancestry human. Peaceable. }
    Topic ${id}_word with ${id} "the road" when been(party, green) { Says "It is long.". }`).join('\n')}
  Relation found(group). Objective ring when not found(party) toward barn "Find the ring.".
  Company party "You" of 2 at green. Goal false.`;
// A list, and how many of its lines have been read since it was counted from nothing.
const counted = <T extends object>(list: readonly T[]) => {
  const at = { reads: 0 };
  return { at, list: new Proxy(list as T[], { get(of, key, on): unknown {
    if (typeof key === 'string' && /^\d+$/.test(key)) { at.reads++; }
    return Reflect.get(of, key, on);
  } }) };
};

describe('a turn in which nothing is changed but the hour', () => {
  let t: Tiny;
  const wait = async () => { await t.perform('wait(party)'); t.look(); };
  beforeAll(async () => {
    t = (await Tiny.start(world, { party: ['Wynn', 'Thea'].map(name => ({ name, raceId: 'human', classId: 'warrior' })),
      seed: 'b', horizon: ['inhabitants', 'conflict'] })).follow('ring');
    await wait();
  });
  afterEach(() => { mock.restore(); });
  it('asks nothing of the acts of whoever is elsewhere, which are open again once they are come to', async () => {
    const asked = spyOn(PresenceGate as unknown as { gated(schema: Operator): unknown }, 'gated');
    await wait();
    const words = () => asked.mock.calls.filter(([s]) => s.id.endsWith('_word')).length;
    expect([asked.mock.calls.length > 0, words()]).toEqual([true, 0]);
    const legal = (of: { id: string }[]) => of.map(a => a.id).sort(), { campaign } = t;
    await t.perform('go(t__gate,t__barn)');
    const there = campaign.operators.applicable(campaign.world, 'party');
    expect(there.filter(a => /_word/.test(a.id))).toHaveLength(folk.length);
    expect(legal(there)).toEqual(legal(new Operators(campaign.module).applicable(campaign.world, 'party')));
    await t.perform('go(t__gate,t__green)');
    expect(legal(campaign.operators.applicable(campaign.world, 'party')).filter(id => id.includes('_word'))).toEqual([]);
  });
  it('goes through neither the rules nor the lines of a place to find those it told of', async () => {
    const module = t.campaign.module as { rules: object[]; observations: object[] }, was = { ...module };
    const rules = counted(was.rules), lines = counted(was.observations);
    Object.assign(module, { rules: rules.list, observations: lines.list });
    try {
      await wait();
      rules.at.reads = lines.at.reads = 0;
      await wait();
    } finally { Object.assign(module, { rules: was.rules, observations: was.observations }); }
    expect([rules.at.reads < was.rules.length / 2, lines.at.reads]).toEqual([true, 0]);
  });
  it('reads what is seen there no more, and works out once what would further the aim', async () => {
    const seen = spyOn(KyrObservations, 'read'), further = spyOn(AimAdvances, 'of');
    await wait();
    expect([seen.mock.calls.length, further.mock.calls.filter(([, rows]) => rows.length).length]).toEqual([0, 1]);
  });
});
