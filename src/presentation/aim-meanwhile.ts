import type { CampaignView } from '../campaign-view';
import { EntityIndex } from 'kyr-lang';
import { AimBesides } from './aim-besides';
import { AimCare } from './aim-care';
import { AimContinuity, type Continuance } from './aim-continuity';
import { AimGrown } from './aim-grown';
import { CompanyBed } from './company-bed';
import { CompanySenses } from './company-senses';
import type { Promoted, Why } from './glance-types';
import { HeldLead } from './held-lead';
import { LedAgain, type Stop } from './led-again';
import { Outmatched } from './outmatched';
import { Promotion, type Candidate } from './promotion';
import type { Screen } from './screen-types';
import { WayPast } from './way-past';

// A company told that what its aim goes to is beyond it as it stands, "more hands, or more seasoning, first", is led to
// the one or the other (OR-11106). Of sixteen led lives a quarter of the moves had stood so, with an aim and nothing
// led toward it: s4's mage, the goblins in the adit beyond her, went forty moves about the woods by whatever was near,
// the empty carts at Myriil's house held all the while and offered her third or fourth of the four. In turn:
// - someone here who would come along, whom the company can pay: the hands;
// - another aim held that has a step to take now (HeldLead.open): the seasoning, taken up in its place, the one that
//   waits set aside and gone back to after (Pursuit.follow);
// - from out in the country or a site with nothing further on in it, the way to the first town, where either is to be
//   looked for: never from the town, nor while a way on not yet taken is led here, which is work to do; nor straight
//   back by the way the gold has just led in (said, and led from the next place).
// What was said is said still, and what each is for after it.
// Only where that was said: as a need, or as what stops the aim here (AimContinuity.grown's callers); a way past the
// keeper, at a risk, is a step, and stands.
export class AimMeanwhile {
  // The reasons of rows that go on from here to something not yet seen.
  private static readonly on = new Set<Why>(['deeper', 'onward', 'leads', 'opened']);
  static led(campaign: CampaignView, screen: Screen, cands: Candidate[],
    told: { acts: Promoted[]; continuance?: Continuance; stop?: Stop }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const said = told.continuance?.said;
    if (!said || !(told.stop ?? told.continuance?.need)) { return undefined; }
    const hand = this.hand(campaign, screen, cands);
    if (hand) { return AimGrown.led(told.acts, hand.step, `${said} ${hand.name} might come along.`); }
    const other = HeldLead.instead(campaign, screen);
    if (other) {
      const rest = AimBesides.of(told.acts).filter(a => a.choice !== other.choice);
      return { acts: [{ ...other, continues: true as const }, ...rest].slice(0, Promotion.all),
        continuance: { kind: 'gilded', witness: other.choice, need: true,
          said: `${said} There is other work in hand meanwhile.` } };
    }
    if (told.continuance?.kind !== 'frontier' || told.acts.some(a => this.on.has(a.why))) { return undefined; }
    const home = this.home(campaign, screen, cands);
    if (!home) { return undefined; }
    const look = `${said} Look for either at ${home.name}.`;
    // Said, and not led, where the way home is straight back out by the way the gold has just brought the company in.
    return LedAgain.of(campaign).back(campaign, screen.place.id, home.step.command)
      ? { acts: told.acts, continuance: { ...told.continuance, said: look } }
      : AimGrown.led(told.acts, home.step, look);
  }
  // Someone the company stands beside who could go with it, by their talk's row.
  private static hand(campaign: CampaignView, screen: Screen, cands: Candidate[]):
    { step: Candidate; name: string } | undefined {
    const help = Outmatched.helper(campaign);
    const step = help?.at === screen.place.id ? cands.find(c => !c.barred && !c.exit && c.subject === help!.who
      && c.whys.some(w => w === 'companion' || w === 'help')) : undefined;
    return step && { step, name: CompanySenses.label(campaign, help!.who) };
  }
  private static home(campaign: CampaignView, screen: Screen, cands: Candidate[]):
    { step: Candidate; name: string } | undefined {
    if (WayPast.townly(campaign)(screen.place.id)) { return undefined; }
    const { byId } = EntityIndex.of(campaign.module.entities), town = CompanyBed.home(campaign, byId);
    const { grave } = AimContinuity;
    const step = town ? AimCare.bed(campaign, screen, cands, { grave, cures: false }).bed : undefined;
    return step && { step, name: byId.get(town!)?.name ?? town! };
  }
}
