import { describe, expect, it } from 'bun:test';
import { KnownWays } from '../../src/presentation/known-ways';
import { PresenterNode } from '../../src/presentation/presenter-graph';
import { Tiny } from '../support/tiny';

// OR-8980 (the owner's play of 19 December, night, on pufopude: "I got told to go climb a tower at cloudtower ...
// Golden path still seems to peter out"). Cloudtower's foot reached, its broken stair to the door wanting climbing or a
// coil of rope, the aim to come to the ring-room above: the lead had read the ring-room as beyond and the gold said
// "Nothing here bears on your aim now", the way in said nowhere. At the foot the need is said with who sells what meets
// it, and that seller is the aim's step (AimMeans), where the company knows of them: a chandler keeping shop in the
// town it set out from, the shop never entered (CompanyRecall.shop, OR-881). The rope bought, the foot is the way up
// again, never spent (AimLeads.spent), and the gold goes in and up.
const tower = `
  Place town "Holm" is settlement at 0, 0.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place shop "the chandlery" is room within town at 1, 0 indoors.
  Passage shop_door "the chandlery door" is door between green and shop.
  Place fell "the fell" is wilderness at 0, 2.
  Place foot "the foot of the tower" is room within fell at 0, 2 outdoors.
  Passage track "the fell track" is path between green and foot taking 30 minutes.
  Place spire "the tower" is site within fell at 0, 3.
  Place floor "the floor of the tower" is room within spire at 0, 3 indoors.
  Place top "the ring-room" is room within spire at 0, 4 indoors.
  Passage up "the broken stair to the door" is steps between foot and floor needing climbing or rope.
  Passage spiral "the stair in the wall" is stair between floor and top.
  Person nest "Nest" at shop { Role "a chandler". Peaceable. Pronouns she. Sells rope for 2 coin from 3. }
  Initially Set quantity(party, gold) to 5.
  Objective climb when not been(party, top) toward foot "Climb the tower and see what its makers watched for.".
  Company party "You" of 1 at green.
  Goal false.`;
const party = [{ name: 'Wenna', raceId: 'human' as const, classId: 'fighter' as const }];

describe('a tower whose way in wants climbing or a rope', () => {
  it('keeps the blocked stair across a wait and opens it as soon as the rope is bought', async () => {
    const t = await Tiny.start(tower, { party, horizon: ['belongings', 'services'] });
    await t.perform('go(t__shop_door,t__shop)');
    const { oracle, told } = PresenterNode;
    const stair = () => KnownWays.stand(t.campaign, 't__foot').ways.find(w => w.to === 't__floor');
    let reads = 0;
    try {
      PresenterNode.oracle = true;
      PresenterNode.told = (name, key) => { if (name === 'ways from here' && key.includes('t__foot')) { reads++; } };
      expect(stair()?.barred).toBe(true);
      const before = reads;
      await t.perform('wait');
      expect(stair()?.barred).toBe(true);
      expect(reads).toBe(before);
      await t.perform('buy_item(t__nest_rope_1,t__member_party_1)');
      expect(stair()?.barred).toBe(false);
      expect(reads).toBeGreaterThan(before);
    } finally { PresenterNode.oracle = oracle; PresenterNode.told = told; }
  });
  it('says the need at its foot and leads to whoever sells a rope, then in and up', async () => {
    const t = (await Tiny.start(tower, { party, horizon: ['belongings', 'services'] })).follow('climb');
    await t.perform('go(t__track,t__foot)');
    // The need said at the foot, with who sells what meets it; the seller the step, never "nothing bears on it".
    expect(t.glance.need).toContain('The broken stair to the door: needs climbing or a coil of rope; Nest, a chandler, sells a coil of rope');
    expect(t.glance.lead).toEqual({ aim: 't__climb', source: 'means', next: ['t__nest'] });
    expect(t.gold.map(a => a.label)).toEqual(['Set out for Holm']);
    // Set out on as the journey goes: the fell track to the green, one leg.
    await t.perform('go(t__track,t__green)');
    expect(t.gold.map(a => a.label)).toEqual(['To the chandlery']);
    await t.perform('go(t__shop_door,t__shop)');
    // Her talk led for the rope (the buy inside it, the talk's own: Affordances' means).
    expect(t.gold.map(a => [a.label, a.for])).toEqual([['Talk to Nest', 'buy_item(t__nest_rope_1,t__member_party_1)']]);
    await t.perform('buy_item(t__nest_rope_1,t__member_party_1)');
    // The foot is the way up again, never spent.
    expect(t.glance.lead).toEqual({ aim: 't__climb', source: 'toward', next: ['t__foot'] });
    await t.perform('go(t__shop_door,t__green)');
    expect(t.gold.map(a => a.label)).toEqual(['To the foot of the tower']);
    await t.perform('go(t__track,t__foot)');
    expect(t.gold.map(a => a.label)).toEqual(['Into the tower']);
    await t.perform('go(t__up,t__floor)');
    expect(t.gold.map(a => a.label)).toEqual(['To the ring-room']);
  });
});
