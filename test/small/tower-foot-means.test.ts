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
  Place town "Holm" is settlement.
  Place green "the green" is room within town outdoors.
  Place shop "the chandlery" is room within town indoors.
  Passage shop_door "the chandlery door" is door between green and shop.
  Place fell "the fell" is wilderness.
  Place foot "the foot of the tower" is room within fell outdoors.
  Passage track "the fell track" is path between green and foot taking 30 minutes.
  Place spire "the tower" is site within fell.
  Place floor "the floor of the tower" is room within spire indoors.
  Place top "the ring-room" is room within spire indoors.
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
    const t = await Tiny.start(tower, { party, horizon: ['belongings', 'services'], unread: true });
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
    const t = await Tiny.start(tower, { party, horizon: ['belongings', 'services'], follow: 'climb', unread: true });
    await t.perform('go(t__track,t__foot)');
    // The need said at the foot, with who sells what meets it; the seller the step, never "nothing bears on it".
    expect(t.glance.need).toContain('The broken stair to the door: needs climbing or a coil of rope; Nest, a chandler, sells a coil of rope');
    expect(t.glance.lead).toEqual({ aim: 't__climb', source: 'means', next: ['t__nest'] });
    expect(t.gold.map(a => a.label)).toEqual(['Set out for Holm']);
    // Set out on as the journey goes: the fell track to the green, one leg.
    await t.perform('go(t__track,t__green)');
    expect(t.gold.map(a => a.label)).toEqual(['To the chandlery']);
    await t.perform('go(t__shop_door,t__shop)');
    // The rope itself, at one press (OR-12946): it had been her talk, and the buy inside it.
    expect(t.gold.map(a => [a.label, a.command])).toEqual([['Buy a coil of rope from Nest · 2 coin',
      'buy_item(t__nest_rope_1,t__member_party_1)']]);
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
  // Not where the company has not the coin for it, nor will have till it has earned some (OR-12180: her last six coins
  // paid on a friend's debt, pufopude's warrior was led from the tower to the store, out of it and in again, and told
  // that what her aim waits on is still to be found): to the store, and there what is wanted and what it costs.
  it('says what the rope costs where the company has not the coin, and leads to it once it has', async () => {
    const poor = tower.replace('gold) to 5', 'gold) to 0').replace('  Goal false.', `  Relation paid(group).
  Topic wage with nest "Ask Nest for a day's wage" when not paid(actor) once { Says "'There,' says Nest.".
    On discuss { Assert paid(actor). Increase quantity(actor, gold) by 2. } }
$&`);
    const t = await Tiny.start(poor, { party, horizon: ['belongings', 'services', 'inhabitants'], follow: 'climb' });
    // Her shelf's price is known once she has been met, and not before.
    for (const [way, gold] of [['track,t__foot', 'Set out for Holm'], ['track,t__green', 'To the chandlery']] as const) {
      await t.perform(`go(t__${way})`);
      expect(t.gold.map(a => a.label)).toEqual([gold]);
    }
    for (const way of ['shop_door,t__shop', 'shop_door,t__green', 'track,t__foot', 'track,t__green']) {
      await t.perform(`go(t__${way})`);
      expect([t.gold.map(a => a.label), t.glance.continuance?.said]).toEqual([[],
        'The way in wants a coil of rope, which Nest, a chandler, sells at 2 coin: more than the company has.']);
    }
    await t.perform('go(t__shop_door,t__shop)');
    await t.perform('t__wage');
    expect(t.gold.map(a => a.command)).toEqual(['buy_item(t__nest_rope_1,t__member_party_1)']);
  });
  // The chandler asks something of her own across the counter the rope lies on: answering her is the way to it, never
  // "Nothing here bears on your aim now" (a prince on s2, at the store for iron spikes; OR-11640).
  it('answers the chandler first, in gold, where she asks something before she sells', async () => {
    const asks = `Topic nest_why with nest "Nest asks what you want with a tower" when addressed(nest, actor) once {
        Says "'What do you want up there?' says Nest.". }
      Topic nest_look with nest "Say you want to look" answering nest_why when true { Says "'Look, then,' says Nest.". }
      Entity wind: fact "The wind is up on the fell.".
      Topic nest_wind with nest "Ask Nest about the weather" when true once { Says "'Wind,' says Nest.".
        On discuss { Assert knows(actor, wind). } }
      Goal false.`;
    const t = await Tiny.start(tower.replace('Goal false.', asks), { party,
      horizon: ['belongings', 'services', 'inhabitants'], follow: 'climb' });
    for (const id of ['go(t__track,t__foot)', 'go(t__track,t__green)', 'go(t__shop_door,t__shop)', 't__nest_wind']) {
      await t.perform(id);
    }
    // Not in the press that she has answered in (OR-14094): turned to again, she puts it, and it is answered first.
    expect(t.gold.map(a => a.command)).toEqual(['buy_item(t__nest_rope_1,t__member_party_1)']);
    await t.play('Take your leave', 'Talk to Nest');
    expect(t.glance.continuance).toMatchObject({ kind: 'gilded', said: 'Nest waits for your answer first.' });
    expect(t.gold.map(a => a.label)).toEqual(['Talk to Nest']);
    await t.perform('t__nest_look');
    expect(t.gold.map(a => a.command)).toEqual(['buy_item(t__nest_rope_1,t__member_party_1)']);
  });
});
