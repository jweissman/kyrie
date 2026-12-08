import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { AimSaid } from '../../src/presentation/aim-said';
import { Stakes } from '../../src/presentation/stakes';

// Earning a living (OR-8040; the gold-follower's cold round, 7 December, P37 and P46–P47): the commoner's aim ends at
// twenty wages, and at five nothing said how far it had come; its words name two acts, "hire on at the store, or
// split wood at the house", but the gold led to the store alone, and in the dark, the store's hire refused, it led to
// a store that would not take the company on. A small town of the same shape: the store's hire only while it is open
// (as the commoner's is only by day), the house's wood at any hour.
const town = `
  Place town "Ash" is settlement.
  Place square "the square" is room within town at 0, 0 outdoors.
  Place shop "the store" is room within town at 1, 0 indoors.
  Place taproom "the house" is room within town at 0, 1 indoors.
  Passage shop_door "the store door" is door between square and shop.
  Passage house_door "the house door" is door between square and taproom.
  Relation hiring(place). Measure wages(group).
  Action hire_store(actor: group, site: place) "Hire on at the store for the day, 3 coin" {
    Requires at(actor, site) and at(actor, shop) and hiring(shop).
    On success { Increase wages(actor) by 3. }
    Result "You carry sacks in from the cart.".
  }
  Action split_wood(actor: group, site: place) "Split wood for the house's fire, 2 coin" {
    Requires at(actor, site) and at(actor, taproom).
    On success { Increase wages(actor) by 2. }
    Result "You split a stack of logs and carry them in.".
  }
  Objective living when wages(party) < 20 toward shop, taproom "Earn your living in Ash: hire on at the store, or split wood at the house.".
  Company party "You" of 1 at square.
  Goal false.`;
const living = (t: Tiny) => t.campaign.module.objectives!.find(o => o.id === 't__living')!;
describe('earning a living', () => {
  it('leads to the act that can be done now: the house\'s wood while the store will not take the company on', async () => {
    const t = (await Tiny.start(town, { horizon: ['probing'] })).follow('living');
    // The store shut: the house alone is where the aim can be gone on with, and the gold goes there.
    expect([...Stakes.named(t.campaign, living(t))]).toEqual(['t__taproom']);
    expect(t.glance.aimed).toEqual(['exit:t__taproom']);
    // Open, both are: the aim's two acts, either of them.
    t.campaign.commitWorld(t.campaign.world.apply([{ kind: 'assert', call: { kind: 'call', name: 't__hiring',
      args: ['t__shop'] } }]));
    t.look();
    expect([...Stakes.named(t.campaign, living(t))].sort()).toEqual(['t__shop', 't__taproom']);
  });
  it('says how far it has come where it is followed, quietly beside it: 4 of 20 after two afternoons\' wood', async () => {
    const t = (await Tiny.start(town, { horizon: ['probing'] })).follow('living');
    expect(t.screen.aims?.find(a => a.followed)?.progress).toBe('0 of 20');
    await t.play('To the house', 'Split wood for the house\'s fire, 2 coin', 'Split wood for the house\'s fire, 2 coin');
    expect(t.screen.aims?.find(a => a.followed)?.progress).toBe('4 of 20');
    expect(AimSaid.of(t.screen)?.progress).toBe('4 of 20');
    // Said beside the aim, never in the telling.
    expect(JSON.stringify([t.leaf.situation, t.leaf.presence, t.leaf.changed])).not.toContain('of 20');
  });
});
