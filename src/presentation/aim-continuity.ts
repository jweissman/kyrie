import type { CampaignView } from '../campaign-view';
import { AimAnswer, type Aimed, type Led } from './aim-answer';
import { AimAside } from './aim-aside';
import { AimCare } from './aim-care';
import { AimCase } from './aim-case';
import { AimErrand } from './aim-errand';
import { AimHurt } from './aim-hurt';
import { AimKindle } from './aim-kindle';
import { AimLeading } from './aim-lead';
import { AimMeans } from './aim-means';
import { AimOrder } from './aim-order';
import { AimRecourses } from './aim-recourses';
import { CompanyRecall } from './company-recall';
import { Guarded } from './guarded';
import { HeldLead } from './held-lead';
import type { Screen } from './screen-types';
import type { Shut } from './shut';
import { SnareRound } from './snare-round';
import { Undertakings } from './undertakings';
import { WayPast } from './way-past';

export type { Continuance } from './aim-answer';

// How the aim followed goes on from here, as the page leads (Continuance): the case read (AimCase), and the rules of
// it asked in their order (AimOrder).
export class AimContinuity {
  static readonly grave = AimAnswer.grave;
  // A light to kindle in the dark is the step before the lead is read: where it is dark the way on is not seen, so no
  // lead is had (AimKindle).
  static of(campaign: CampaignView, screen: Screen, at: Led): Aimed {
    const led = AimKindle.led(campaign, screen, at) || this.aimed(campaign, screen,
      SnareRound.unstayed(screen, at, Guarded.besets.bind(Guarded, campaign)));
    // Its way beyond the company, the hurt are led home as they are with no aim followed (AimHurt.homeward): s0's
    // warrior, at six of fourteen at the foot of the stair, was led on into the hall of the bones, and all three fell.
    return AimErrand.said(campaign, screen, at, led.continuance?.kind !== 'frontier' ? led
      : { ...led, acts: this.homeward(campaign, screen, at, led.acts) });
  }
  private static homeward(campaign: CampaignView, screen: Screen, at: Led, acts: Led['acts']): Led['acts'] {
    const actor = campaign.playerActor;
    return AimHurt.homeward(actor, screen, acts, () => AimHurt.tended(actor, screen, at.cands)
      ?? AimCare.bed(campaign, screen, at.cands.filter(c => !c.held), { grave: AimAnswer.grave }).bed);
  }
  private static aimed(campaign: CampaignView, screen: Screen, at: Led): Aimed {
    const lead = AimLeading.at(campaign, screen);
    if (!Undertakings.followed(campaign) || !lead) { return this.unaimed(campaign, screen, at); }
    const rest = this.aimed.bind(this, campaign, screen);
    const answer = AimOrder.answer(new AimCase(campaign, screen, at, { lead, rest }));
    return 'again' in answer ? this.of(campaign, screen, answer.again) : answer;
  }
  // With no aim followed, one of the company down is cared for all the same, and the care is gold (AimCare:
  // their wounds bound, a rest that rests, else the way to a healer or a bed): the gold never lies with one of the
  // company down, aim or none (the lead's ruling, 2 December). With no aim, Wenna bound and senseless in the
  // barrow's recess, no way was led while she was down (Promotion.allowed) and none back, and a company that
  // followed the page waited in the dark for twenty turns (the repetition census's s0 gold-follower).
  // Else, with an aim held and none followed, offered to be taken up (HeldLead.pull), that is what stands, said,
  // and never gold (the owner, 12 November: gold comes only with an aim chosen): a life whose errand was seen through
  // (the sister's cloak-pin taken up at the wood's top) had been led nothing gold and told nothing (OR-9649).
  // And the one who plays badly hurt, a way on what leads: the way toward a healer or a bed first (AimHurt.homeward).
  // Nor to and fro over ground already walked: with nothing to lead by but bare ways into places been to, the way
  // toward a town, where the next aim is (OR-11106: the drover's oxen avenged, a cleric of kite went from a fell to a
  // den and back till every way had been taken, and the page led nowhere).
  private static unaimed(campaign: CampaignView, screen: Screen, at: Led): Aimed {
    const cands = at.cands.filter(c => !c.held), grave = AimAnswer.grave;
    const care = at.s.down ? AimCare.of(campaign, screen, { cands, ...AimCare.bed(campaign, screen, cands, { grave }) })
      : undefined;
    if (care?.step) { return AimAnswer.interim(at.acts, care.step, care.said); }
    const on = SnareRound.led(this.homeward(campaign, screen, at, at.acts),
      SnareRound.past(screen, at.cands, grave, Guarded.hostile.bind(Guarded, campaign)));
    const to = new Map(screen.exits.map(e => [e.id, e.destination.id])), recall = CompanyRecall.of(campaign);
    const walked = on.length > 0 && on.every(a => a.why === 'way' && recall.been(to.get(a.exit ?? '') ?? ''));
    const acts = walked ? WayPast.townward(campaign, { ...at, acts: on }) : on;
    return HeldLead.pull(campaign, screen) ? AimAnswer.stands(acts, this.unfollowed, {}) : { acts };
  }
  static readonly unfollowed = 'No aim is followed. One you hold is yours to take up.';
  static readonly unmapped = AimAside.unmapped;
  // Whether the aim's place is closed to the company from here, for now (a keeper beyond it, a way shut, what it
  // waits on there not to be read): what the first quarter's walker reads as the need says.
  static closed(campaign: CampaignView, from: string, to: string): boolean {
    return !!Guarded.beyond(campaign, to) || !!this.shutFrom(campaign, from, to)
      || !!AimRecourses.unread(campaign, from);
  }
  // Whether a place is shut to the company from another (see AimMeans.shutFrom).
  static shutFrom(campaign: CampaignView, from: string, to: string): ReturnType<typeof Shut.of> {
    return AimMeans.shutFrom(campaign, from, to);
  }
}
