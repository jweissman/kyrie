import { describe, expect, it } from 'bun:test';
import { FourWhys } from '../../src/presentation/four-why';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { Sent } from '../support/sent';
import { Tiny } from '../support/tiny';

// Whoever holds a place against the aim's way on, and the act that meets them: one record of the runtime's (Recourses,
// OR-8751, OR-5903), read by the gold, by what is said where nothing meets it, by the reasons and by the client. The
// page had looked through its own rows for them.
const row = `
  Place holm "Holm" is settlement.
  Place green "the green" is room within holm outdoors.
  Place bridge "the bridge" is room within holm outdoors.
  Place far "the far bank" is room within holm outdoors.
  Passage near_road "the road to the bridge" is road between green and bridge taking 10 minutes.
  Passage far_road "the road on" is road between bridge and far taking 10 minutes.
  Person reeve "the reeve" at bridge { Role "a toll-reeve". Ancestry human. Level 3. }
  Person bess "Bess" at green { Role "who keeps geese". Ancestry human. Peaceable. Pronouns she. }
  Objective onward when not been(party, far) toward far "Go on to the far bank.".
  Objective home when not rung(green) toward green "Bring the bell's news home to the green.".
  Company party "You" of 1 at green.
  Relation rung(place).
  Relation cross(group).
  Action ring(actor: group) "Ring the bridge bell" { Requires able(actor) and at(actor, bridge).
    On success { Assert rung(bridge). } }
  Action jeer(actor: group) "Jeer at the reeve" { Requires able(actor) and at(actor, bridge).
    On success { Assert cross(reeve). } }
  Action plead(actor: group) "Ask to be let over" { Requires able(actor) and at(actor, bridge)
    and not cross(reeve) and not tolerates(reeve, actor). Resolve check(actor, persuasion, dc_easy).
    On success { Assert tolerates(reeve, actor). } }
  Action pay(actor: group) "Pay the reeve four coin" { Requires able(actor) and at(actor, bridge)
    and not tolerates(reeve, actor) and quantity(actor, gold) >= 4.
    On success { Decrease quantity(actor, gold) by 4. Assert tolerates(reeve, actor). } }
  Goal false.`;
const begun = async (coin: number) => {
  const t = await Tiny.start(row, { horizon: ['conflict', 'people'], party: [{ name: 'Alma', raceId: 'human',
    classId: 'warrior' }] });
  t.journey.coin(coin);
  await t.follow('onward');
  return t.perform('go(t__near_road,t__bridge)');
};
const demand = (t: Tiny) => t.glance.recourses?.find(r => r.by === 'demand');
const gold = (t: Tiny) => t.gold.map(a => PlayerFrame.of(t.campaign).row(a.for ?? a.command ?? a.choice)?.action.id);
const held = { of: 't__onward', by: 'demand', what: 't__reeve', why: 'held' };

describe('whoever holds a place against the aim', () => {
  it('is one record, with the act that meets them: the gold, the reasons, the client', async () => {
    const t = await begun(10), at = demand(t)!;
    expect(at).toEqual({ ...held, act: 't__pay(party)' } as typeof at);
    expect(gold(t)).toEqual([at.act]);
    expect(t.glance.why!.recourses).toContain(at);
    expect(FourWhys.lines(t.glance.why!)[0]).toBe('> the aim\'s demand t__reeve [held] met by t__pay(party)');
    expect((await Sent.glance(t.session)).recourses).toEqual([at]);
    await t.perform('t__pay');
    expect(demand(t)).toBeUndefined();
    expect(gold(t)).toEqual(['go(party,t__far_road,t__bridge,t__far)']);
  }, 60000);
  it('stands as it was after a change it does not turn on, and is made again for one that it does', async () => {
    const t = await begun(10), was = demand(t)!;
    await t.perform('t__ring');
    expect(demand(t)).toBe(was);
    // The purse short of the toll, the word on a chance is the act; and with neither, what stands is said.
    t.journey.coin(3);
    expect(demand(t.look())).toEqual({ ...was, act: 't__plead(party)' });
    expect(gold(t)).toEqual(['t__plead(party)']);
    await t.perform('t__jeer');
    expect(demand(t)).toEqual(held as typeof was);
    expect(gold(t)).toEqual([]);
    expect(t.glance.continuance).toEqual({ kind: 'frontier', need: true,
      said: 'The way on is held by the reeve, and nothing here would let you past now.' });
  }, 60000);
  it('is none where the aim\'s way is back the way the company came', async () => {
    const t = await begun(10);
    await t.follow('home');
    expect(demand(t)).toBeUndefined();
    expect(gold(t)).toEqual(['go(party,t__near_road,t__bridge,t__green)']);
  }, 60000);
});
