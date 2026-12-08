import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ScreenModel } from '../../src/ui/screen-model';
import { Membership } from '../../src/campaign/membership';

// The company's limit held (OR-8095; the owner, 9 December: "I don't feel like the party limit is strictly enforced";
// the limit the owner's of 5 December: the one who plays and three companions). Each way someone joins (hired, asked,
// a captive cut loose, an adventure's companion won over) is refused with a word where the company has no room for
// all who would join, never taken: a company begun at four had been offered a fifth (companyFull kept only as members
// came and went), and a band of two asked to join a company of three had made it five (companyFull said only whether
// one more might come). The engine holds it (Membership.fits), whether or not the author's act asks for room.
const member = (n: string) => ({ name: n, raceId: 'human' as const, classId: 'warrior' as const });
const ways = (numbers: number, company: number) => `
  Place taproom "the taproom" is room at 0, 0.
  Company party "You" of ${company} at taproom.
  Person hired "the sellsword" at taproom { Role "a sword for hire". Ancestry human. Calling warrior. Peaceable. Numbers ${numbers}. }
  Initially Assert willing(hired, party). Initially Set hire(hired) to 2. Initially Set quantity(party, gold) to 10.
  Person asked "the drover" at taproom { Role "a drover going your way". Ancestry human. Calling warrior. Peaceable. Numbers ${numbers}. }
  Initially Assert willing(asked, party). Initially Set hire(asked) to 0.
  Person captive "the prisoner" at taproom { Role "a prisoner in irons". Ancestry human. Calling warrior. Peaceable. Numbers ${numbers}. }
  Action free_captive(actor: group) "Strike the prisoner's irons off" {
    Requires able(actor) and at(actor, taproom). Time 1 minute. Resolve enlist(captive, actor).
    On success { Assert travelsWith(captive, actor). Retract at(captive, taproom). }
  }
  Person won "the stranger" at taproom { Role "a stranger with a grudge". Ancestry human. Calling warrior. Peaceable. Numbers ${numbers}. }
  Action win_over(actor: group) "Tell the stranger whose grudge it is" {
    Requires able(actor) and at(actor, taproom). Time 1 minute. Resolve enlist(won, actor).
    On success { Assert travelsWith(won, actor). Retract at(won, taproom). }
  }`;
const joins = ['recruit(party,t__hired,', 'recruit(party,t__asked,', 't__free_captive(', 't__win_over('];
const offered = (t: Tiny) => joins.filter(j => t.campaign.offered().some(o => o.id.startsWith(j)));
const refused = (t: Tiny) => [ScreenModel.build(t.campaign)].flatMap(s => [...s.people.flatMap(p => p.acts), ...s.camp])
  .filter(a => a.disabled && /company (is full|has room)/i.test(a.disabled)).length;
describe('the company\'s limit, held whichever way someone joins', () => {
  it('offers none of the four ways to a company begun full, and draws each as refused, with a word', async () => {
    const t = await Tiny.start(ways(1, 4), { horizon: [], party: ['A', 'B', 'C', 'D'].map(member) });
    expect(t.campaign.readout.partyIds).toHaveLength(Membership.most);
    expect(offered(t)).toEqual([]);
    expect(refused(t)).toBeGreaterThanOrEqual(2);
  });
  it('offers none that would join more than there is room for, and each that fits', async () => {
    const t = await Tiny.start(ways(2, 3), { horizon: [], party: ['A', 'B', 'C'].map(member) });
    expect(offered(t)).toEqual([]);
    const roomy = await Tiny.start(ways(2, 2), { horizon: [], party: ['A', 'B'].map(member) });
    expect(offered(roomy)).toEqual(joins);
    for (const j of joins.slice(0, 1)) {
      await roomy.perform(roomy.campaign.offered().find(o => o.id.startsWith(j))!.id);
    }
    expect(roomy.campaign.readout.partyIds).toHaveLength(Membership.most);
    expect(offered(roomy)).toEqual([]);
  });
});
