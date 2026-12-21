import { describe, expect, it } from 'bun:test';
import { Reach, k } from './support/skeel';

// Fair Weather (doc/adventures/fair-weather (archived: docs-compact-2026-12-28)), played by the labels a player sees;
// its own specs are in data/adventures/skeel/specs, and this one stays here, setting the company down by fiat (the
// dialect plays only as a player does). Each test is one way the three days can go. The company comes down the coast
// road at eight on the first morning (watch 0); the Wreck Court sits at four on the third (watch 336); the third ebb
// gives back the drowned before dawn on the fourth; and the ending is told when Ferrar's packet sails, at six on the
// fourth evening (watch 492).
describe('Fair Weather', () => {
  // What the boy wants is a reason Ewan takes (OR-233: asking it had changed nothing): a company Ewan does not yet
  // trust (the boy found by the dog) may ask him to bring the boy to the Court once Nye has said he wants to see the
  // man's face. The boy and what he saw are made known; the company is put where each is.
  it('Ewan brings the boy to the Court because the boy wants to see the man\'s face', async () => {
    const g = await Reach.start('data/campaigns/skeel.campaign.json', 's1');
    for (const f of ['nye_known', 'nye_saw']) { g.j.assert('knows', 'party', k(f)); }
    g.j.put('party', k('skerry_landing'));
    expect(g.measure('ewanTrust', 'ewan')).toBe(0);
    expect(g.j.offers('Ask Ewan Marrock to bring the boy to the Wreck Court')).toBe(false);
    g.j.put('party', k('bothy'));
    await g.play('Ask Nye Gallow what he wants', '?^Take your leave');
    g.j.put('party', k('skerry_landing'));
    await g.play('Ask Ewan Marrock to bring the boy to the Wreck Court', '?^Take your leave');
    expect(g.holds('nyeComing', 'nye')).toBe(true);
  }, 120000);

});
