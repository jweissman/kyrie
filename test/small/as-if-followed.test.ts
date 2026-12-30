import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';
import { Undertakings } from '../../src/presentation/undertakings';
import { GlancePage } from '../../src/presentation/glance-page';
import type { CampaignView } from '../../src/campaign-view';

// A campaign read as if another aim were followed (Undertakings.as) takes its rows and what is perceived from the
// campaign itself, but for which aim that is (OR-13587). Held here to both worked out whole for it, on a view nothing
// has been told of, at each page of a short walk.
describe('a campaign read as if another aim were followed', () => {
  const start = () => Tiny.start(`Place shop "the shop" is room indoors. Place lane "the lane" is room outdoors.
    Passage door "the door" is door between shop and lane. Company party "You" of 1 at shop.
    Person mabel "Mabel" at shop { Role "a chandler". Peaceable. Pronouns she. }
    Person osric "Osric" at lane { Role "a carter". Peaceable. Pronouns he. }
    Relation asked(group). Relation paid(group).
    Objective cart when not asked(party) toward osric "Ask Osric about the cart.".
    Objective candle when not paid(party) toward mabel "Pay Mabel for the candle.". Goal false.`, { horizon: [] });
  const whole = (campaign: CampaignView, id: string): CampaignView =>
    Object.create(campaign, { following: { value: { id, chosen: true } } }) as CampaignView;
  it('has the rows and the sight of the campaign itself, and its own aim', async () => {
    const t = await start(), { campaign } = t;
    let compared = 0;
    for (const act of [undefined, 'go(t__door,t__lane)', 'talk_to(party,t__osric,t__lane)', 'go(t__door,t__shop)']) {
      if (act) { await t.perform(act); }
      for (const { id } of Undertakings.held(campaign)) {
        const as = Undertakings.as(campaign, id), own = whole(campaign, id);
        expect(PlayerView.frameRows(as)).toEqual(PlayerView.frameRows(own));
        expect(PlayerView.observe(as)).toEqual(PlayerView.observe(own));
        expect(PlayerView.observe(as).followed).toBe(id);
        compared++;
      }
    }
    expect(compared).toBe(8);
  });
  it('is one view for an aim while the world stands, and another once it is written', async () => {
    const t = await start(), { campaign } = t, [aim] = Undertakings.held(campaign);
    const before = Undertakings.as(campaign, aim!.id);
    expect(Undertakings.as(campaign, aim!.id)).toBe(before);
    expect(Undertakings.under(before)).toBe(campaign);
    expect(Undertakings.under(campaign)).toBeUndefined();
    await t.perform('go(t__door,t__lane)');
    expect(Undertakings.as(campaign, aim!.id)).not.toBe(before);
  });
  it('has the page the campaign would have, though handed what turns on no aim', async () => {
    const t = await start(), telling = { kept: [], known: false, changed: [] };
    for (const act of [undefined, 'go(t__door,t__lane)']) {
      if (act) { await t.perform(act); }
      const { campaign, screen } = t, page = new GlancePage(campaign, screen, undefined, telling);
      for (const { id } of Undertakings.held(campaign)) {
        const aims = screen.aims?.map(a => a.id === id ? { ...a, followed: true as const } : a);
        const own = new GlancePage(whole(campaign, id), { ...screen, ...aims ? { aims } : {} }, undefined, telling);
        const { rows, leads, s, lines } = page.following(id);
        expect({ rows, leads, s, lines }).toEqual({ rows: own.rows, leads: own.leads, s: own.s, lines: own.lines });
      }
    }
  });
});
