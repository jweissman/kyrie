import { describe, expect, it, spyOn } from 'bun:test';
import { Owed } from '../../src/ui/owed';
import { CampaignGrounding } from '../../src/campaign/campaign-grounding';
import { Tiny } from '../support/tiny';

// Who has something for the company, asked as a leg is told (OR-4881), grounds the topics that could pay it alone,
// each as all of the player's acts would find it: not every act of the world for the few that pay. The oracle
// (CampaignGrounding.checking) holds what it found to the whole list. A wagoner whose thanks pay two coin, and a word
// with him that pays nothing.
const causeway = `
  Place causeway "the causeway" is room at 0, 0 outdoors.
  Company party "You" of 1 at causeway.
  Person carter "Hob" at causeway { Role "a wagoner". Ancestry human. Peaceable. Pronouns he. }
  Topic thanks with carter "Tell Hob his cart is out" when true once {
    Says "'Two coin for that,' says Hob.". On discuss { Increase quantity(actor, gold) by 2. }
  }
  Topic weather with carter "Ask Hob about the weather" when true { Says "'Fair,' says Hob.". }
  Goal false.`;

describe('who has something for the company', () => {
  it('is found among the topics that could pay alone, as the whole list finds it', async () => {
    const t = await Tiny.start(causeway, { horizon: ['belongings'] }), c = t.campaign;
    await t.session.leg('wait');
    const operators = c.operators, asked = spyOn(operators, 'applicable');
    CampaignGrounding.checking = true;
    const before = { ...CampaignGrounding.checked, differ: [...CampaignGrounding.checked.differ] };
    try {
      expect([...Owed.of(c)]).toEqual(['t__carter']);
      expect(Owed.topics(c)).toEqual(['t__thanks']);
      expect(CampaignGrounding.checked.asked).toBeGreaterThan(before.asked);
      expect(CampaignGrounding.checked.differ).toEqual(before.differ);
      const only = asked.mock.calls.map(a => a[2]).find(Boolean);
      expect(only && [...only]).toEqual(['t__thanks']);
    } finally { CampaignGrounding.checking = false; asked.mockRestore(); }
  });
});
