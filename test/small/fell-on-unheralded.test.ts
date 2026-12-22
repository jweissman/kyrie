import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Engagement, type EngagementHost } from '../../src/campaign/engagement';
import { CommandRecord } from '../../src/campaign/command-record';
import { CommandResult } from '../../src/campaign/command-result';
import type { CampaignEvent } from '../../src/campaign/campaign-types';

// The company that falls on a band is not told the band came at it (OR-10024; the careful reader's second run, P93):
// Morrow warned the company in the yard, the company attacked him, his warning ran out in the same command, and his
// onslaught ("Morrow comes at you across the cobbles") was told over the cellar the company had fled down to, no
// fight following it. The fight's page says how it began. The line had been looked for by the band's name, and
// Morrow's own words name him without his role ("Captain Morrow"), so it was neither found nor let go: it is found
// by the rule's actual assertion of assails, regardless of binding order or how the band is named.
const yard = `
  Place yard "the yard" is room at 0, 0 outdoors.
  Person sentry "Captain Rook, a sentry" at yard { Role "a sentry". Ancestry human. Calling warrior. Level 1.
    Temperament territorial. Lair yard. Warns "Rook turns, his spear already out.".
    Comes "Rook comes at you across the cobbles.". }
  Company party "You" of 1 at yard.
  Goal false.`;
const record = () => new CommandRecord({ actKey: id => id });
const comes = 'Rook comes at you across the cobbles.';
describe('a band the company fell on', () => {
  it('is not told to come at it, whatever its words name it', async () => {
    const t = await Tiny.start(yard, { horizon: ['inhabitants', 'canon'],
      party: [{ name: 'Odile', raceId: 'human', classId: 'warrior' }] });
    const c = t.campaign;
    const said = { id: 'a_charge', text: comes, kind: 'event' as const, assailants: ['t__sentry'] };
    const rumor = { id: 'a_rumor', text: 'Captain Rook watches the ford.', assailants: ['another'] };
    expect(Engagement.announced(c, 't__sentry', [rumor, said])).toEqual({ text: comes, quotes: 'a_charge' });
    expect(Engagement.announced(c, 't__sentry', [rumor])).toEqual({ text: 'Captain Rook comes at you!' });
    // The company's own attack, its warning run out in the same command: the onslaught is no line of it.
    const attack = { action: 'attack(party,t__sentry,t__yard)', result: 'success', combat: [{ type: 'end' }],
      perceptions: [said, { id: 'yard_1', text: 'The yard is swept.', kind: 'observation' }] } as unknown as CampaignEvent;
    const result = new CommandResult(record(), attack);
    Engagement.assault(c as unknown as EngagementHost, result);
    expect(result.kept!.perceptions!.map(p => p.text)).toEqual(['The yard is swept.']);
    // Fallen on by the band, the company is told it came.
    const assailed = { ...attack, action: 'wait(party,t__yard)' } as CampaignEvent, fallen = new CommandResult(record(), assailed);
    Engagement.assault(c as unknown as EngagementHost, fallen);
    expect(fallen.kept!.perceptions!.map(p => p.text)).toContain(comes);
  });
});
