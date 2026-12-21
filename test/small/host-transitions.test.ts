import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { World } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { HostTransitions } from '../../src/campaign/host-transitions';

// The host runs transitions (packages/kyr-lang/doc/design/ground-up-kyr.md (archived: docs-prune-2026-12-28) §19, step
// 8; success criteria 1 and 6;
// the language lane's brief, lang4-1201 item 2): the change of a thing by one of its own changes (change_thing, the
// counterweight's) is offered by its transition's plan and committed by its commit, not by its Operator's Requires
// tested and its On success applied. The oracle is the Operator's path, run beside it at every offer and commit
// (HostTransitions.oracle): the acts offered and the world after each are the same. test/host-transitions-golden holds
// it over the golden walk.
const stair = `
  Place top "the stair-head" is room at 0, 0 indoors.
  Thing gear "the portal stone's counterweight" at top {
    State seized "The counterweight hangs jammed in its slot.".
    State turning "The counterweight runs free in its slot.".
    Change free "Lever the jammed counterweight free" from seized to turning needing brawn or crowbar.
  }
  Thing latch "the gate's latch" at top {
    State down "The latch is down.".
    State up "The latch is up.".
    Change lift "Lift the latch" from down to up.
  }
  Initially Assert state(gear, seized). Initially Assert state(latch, down).
  Company party "You" of 1 at top.
  Goal false.`;
const offered = (t: Tiny) => [...t.screen.things].flatMap(r => r.acts ?? []).flatMap(a => [a, ...a.children ?? []]);
const start = (classId: string) => Tiny.start(stair, { party: [{ name: 'Aud', raceId: 'human', classId }],
  horizon: ['probing', 'belongings'] });
const facts = (w: World, thing: string) => [...w.related('state', thing), ...w.related('changedBy', thing)]
  .map(World.format);
describe('the host running a family of its acts through the transition IR', () => {
  beforeEach(() => {
    HostTransitions.oracle = true;
    HostTransitions.checked.offered = HostTransitions.checked.committed = 0;
  });
  afterEach(() => { HostTransitions.oracle = false; });
  it('offers the changes of things by their transitions, as their Operators were offered', async () => {
    const t = await start('warrior');
    t.journey.give('crowbar');
    t.look();
    expect(offered(t).filter(a => !a.disabled).map(a => a.label))
      .toEqual(expect.arrayContaining(['Lever the jammed counterweight free', 'Lift the latch']));
    expect(HostTransitions.checked.offered).toBeGreaterThan(0);
    expect(HostTransitions.of(t.campaign.operators.schema(t.campaign.operator('change_thing(party,t__latch_lift,t__latch,t__down,t__up)')!)!)?.source)
      .toEqual({ form: 'Operator', id: 'change_thing' });
  });
  it('commits each by its transition, to the world its Operator made', async () => {
    const t = await start('warrior');
    for (const label of ['Lift the latch', 'Lever the jammed counterweight free']) {
      await t.perform(offered(t).find(a => a.label === label)!.command!);
    }
    expect(HostTransitions.checked.committed).toBe(2);
    expect(facts(t.world, 't__latch')).toEqual(['state(t__latch, t__up)', 'changedBy(t__latch, party)']);
    expect(facts(t.world, 't__gear')).toEqual(['state(t__gear, t__turning)', 'changedBy(t__gear, party)']);
  });
  it('runs no other family so, and a cleric without brawn or a bar is offered the lever disabled', async () => {
    const t = await start('cleric');
    expect(HostTransitions.of(t.campaign.operators.schema(t.campaign.operator('wait(party)')!)!)).toBeUndefined();
    const brawny = t.world.test({ kind: 'call', name: 'meets', args: ['party', 'brawn'] });
    expect(offered(t).filter(a => a.label === 'Lever the jammed counterweight free').map(a => !a.disabled))
      .toEqual([brawny]);
  });
});
