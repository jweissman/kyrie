import { EntityIndex } from 'kyr-lang';
import { AimAgain } from './aim-again';
import { AimAnswer, type Answer, type Said } from './aim-answer';
import { AimAside } from './aim-aside';
import { AimCare } from './aim-care';
import type { AimCase } from './aim-case';
import { AimFriend } from './aim-friend';
import { AimGold } from './aim-gold';
import { AimGrown } from './aim-grown';
import { AimInstead } from './aim-instead';
import { AimKindle } from './aim-kindle';
import { AimMeanwhile } from './aim-meanwhile';
import { AimRecourses } from './aim-recourses';
import { AimShutNow } from './aim-shut-now';
import { AimStandoff } from './aim-standoff';
import { AimStride } from './aim-stride';
import { AimWaits } from './aim-waits';
import { Guarded } from './guarded';
import { Homeward } from './homeward';
import { Itineraries } from './itinerary';
import { Laden } from './laden';
import { CompanyLodging } from './company-lodging';
import { CompanySenses } from './company-senses';
import { DailyNeeds } from './daily-needs';
import type { Promoted } from './glance-types';
import { HandsSought } from './hands-sought';
import { LightSought } from './light-sought';
import { Outing } from './outing';
import { Outmatched } from './outmatched';
import { Promotion, type Candidate } from './promotion';
import { SiteOutsides } from './site-outsides';
import { WalkRows } from './walk-rows';
import type { Recourse } from '../process';

// What the company needs before its aim's way on, each a rule of the aim's order (AimOrder).
export class AimNeeds {
  // A threat standing the company off (AimStandoff).
  static threat(c: AimCase): Answer | undefined {
    const at = AimStandoff.of(c.screen, { acts: c.acts, cands: c.open, grave: AimAnswer.grave,
      acting: c.bearing, past: c.round.bind(c),
      // A way that will clear of itself is waited for somewhere else, as is said with it (threatened).
      ...c.lead.clears ? {} : { beyond: Guarded.hostile.bind(Guarded, c.campaign, c.here) },
      held: c.stand.stand.ways.some(w => !!w.guarded && w.to === c.lead.next[0]),
      out: WalkRows.out.bind(WalkRows, Itineraries.around.bind(Itineraries, c.campaign)) });
    if (at?.out) { return AimAnswer.stands([Promotion.wayOut(at.out)], at.said); }
    // What would send it off is before a step of the aim's that it will not wait for (AimGold.answering, OR-11709).
    return this.interim(c, at && !at.step ? { said: AimShutNow.threatened(c, at.said) } : at, AimGold.answering(c));
  }
  // One of the company down (AimCare).
  static down(c: AimCase): Answer | undefined {
    const care = this.interim(c, AimCare.of(c.campaign, c.screen, { cands: c.open, ...c.at.s.down ? c.care() : {} }));
    return care && AimAnswer.needed(care);
  }
  private static interim(c: AimCase, at: { step?: Candidate; said: string } | undefined, acts = c.acts):
    Said | undefined {
    return at && (at.step ? AimAnswer.interim(acts, at.step, at.said)
      : AimAnswer.stands(AimAnswer.plain(acts), at.said));
  }
  // Weary with a bed to be had, the bed before the aim's way on (OR-7537).
  static weary(c: AimCase): Answer | undefined { return AimWaits.rested(c.campaign, c.screen, c.at); }
  // Hungry in a town, what feeds it there before the aim's way on (OR-12486).
  static hungry(c: AimCase): Answer | undefined { return AimWaits.fed(c.campaign, c.screen, c.at); }
  // Hurt, what mends them before what the lead has chosen (Outing).
  static hurt(c: AimCase, acts: Promoted[]): Answer | undefined {
    return Outing.first(c.at.turn, c.screen, { acts, cands: c.cands, sited: this.sited.bind(this, c) });
  }
  // The site of the place the aim followed goes on to; none known, undefined; one in no site, null.
  private static site(c: AimCase, to = AimAside.whither(c.campaign)): string | null | undefined {
    return to && (SiteOutsides.siteOf(EntityIndex.of(c.campaign.module.entities).byId, to) ?? null);
  }
  private static sited(c: AimCase): boolean { return !!this.site(c); }
  // In the dark within a site, or with the aim's next step under the ground, the light to hand (AimKindle): never where
  // the aim goes on out of it, back up a shaft's rungs into the daylight (OR-10862), which wants no light; nor under a
  // town where the aim wants hands and somebody is here to ask, who is talked to in the dark as by a light
  // (test/features/world/gold-to-help).
  static kindle(c: AimCase): Answer | undefined {
    const to = this.site(c), here = this.site(c, c.here), inside = !!here && (to === undefined || to === here);
    return inside || (AimKindle.below(c) && !(c.stand.help && this.helper(c))) ? AimKindle.first(c) : undefined;
  }
  // A level earned, the night that takes it before the company sets out (AimGrown).
  static grown(c: AimCase): Answer | undefined {
    return AimGrown.rested(CompanyLodging.earned(c.campaign), c.screen,
      () => CompanyLodging.setting(c.campaign, c.here, c.lead.next), c.at);
  }
  // An aim set aside while it waited, and waiting no longer, taken up again first (AimAgain).
  static again(c: AimCase): Answer | undefined { return AimAgain.led(c); }
  // Help at hand leads first, as the world has it (the lead's ruling on OR-8741; the runtime's record: Recourses). The
  // aim's next step is then the help: the way to whoever would go along, or the talk with them, drawn in the aim's
  // gold, and said (the owner's play, 3 December: the gold had ended at the fallen stones, the way down to Alma at the
  // stair drawn plain, and its successor was nowhere; OR-7350).
  static help(c: AimCase): Answer | undefined {
    const help = c.stand.help;
    if (!help) { return HandsSought.more(c); }
    if (this.ready(c, help)) { return undefined; }
    const said = Outmatched.need(c.campaign, help), step = this.helper(c);
    if (step) { return AimAnswer.first(step, AimAnswer.plain(c.acts, step.choice), said); }
    // With no help here, never the aim's ways on toward the fight beyond the company, even plain: what leads for its
    // own sake, else the way toward the town, where the help is (as besides). The monk's first level had led down to
    // the foot of the stair, the bone hounds beyond it, and straight back up, by its two ways, round (OR-10310's
    // reckoning, the hounds deadly).
    const told = { ...AimInstead.said(c, said), stop: { said, held: true, hands: 'asked' as const },
      ...AimFriend.out(c.acts, AimInstead.nearer(c.acts), () => Homeward.led(c.campaign, c.at)) };
    // And the way to them is the step, gold, wherever one is known, before any other aim (OR-11544): told in the bone
    // hall to ask Dharash, at Fargrim's house, s22's warrior was led to take up another's fall, and never asked him.
    const way = AimMeanwhile.to(c, help.hand);
    return way ? { ...told, ...AimMeanwhile.sent(c, told, way, said) } : told;
  }
  // What the aim waits on can be done here and now, at no danger, and no band is what stands in the way: it is done
  // first, for it needs nobody. The box a map had marked lay dug up, and the page asked for a companion to a fight that
  // was not there (impatient-presser-v3-9, P12; OR-12677).
  private static ready(c: AimCase, help: Recourse): boolean {
    return help.by !== 'band' && help.by !== 'keeper' && AimAnswer.atHand(c.able);
  }
  private static helper(c: AimCase): Promoted | undefined {
    const led = c.acts.find(a => a.why === 'help' || c.cands.some(x => x.choice === a.choice && x.whys.includes('help')));
    const cand = led ? undefined : c.cands.find(x => !x.held && !x.barred && x.whys.includes('help'));
    return led ? AimFriend.asking(led) : cand && Promotion.gild(cand);
  }
  // Set aside while a keeper met bars its way (AimAside): no step, and the need says why. What leads for its own sake
  // stays; with nothing but the bare ways on, the way toward the nearest town, where the notice or the next true lead
  // is (the coordinator's call on OR-411: not to and fro outside; see AimInstead.besides). Never over an act here that
  // moves it on at no danger: a tally-stick found and to be picked up, a cleric had been told for seventeen presses
  // that her aim waited on the rats of the next room (OR-14092).
  static aside(c: AimCase): Answer | undefined {
    if (AimAnswer.atHand(c.able)) { return undefined; }
    return HandsSought.step(c) ?? (c.at.aside ? AimInstead.grown(c, AimInstead.said(c, c.at.aside)) : undefined);
  }
  // In the dark with nothing to see by and nothing to light, no way on into the dark is the aim's step: the way toward
  // the nearest light is (OR-590: on c3 the aim's gold had gone on from room to room under the town, the candle out).
  // Where the company can see and the dark is ahead, whoever sells a light (LightSought).
  static light(c: AimCase): Answer | undefined {
    const { light } = c.stand, dark = light?.why === 'within' && !c.cands.some(x => x.kind === 'light');
    const way = dark ? AimRecourses.row(c.campaign, c.cands, light.act) : undefined;
    if (!way) { return LightSought.step(c); }
    // As far as one walk goes, out of the site whole where the light is on the way out (AimStride).
    const on = c.screen.around?.find(d => d.out)?.stops ?? [];
    const walk = AimStride.of(c.screen, c.stand.ways, { step: way, cands: c.cands, grave: AimAnswer.grave, on });
    // Called what it is for: "Out to the church", and no more, had led a company up out of the second floor at the end
    // of every torch, nine trips in one life of 250 moves (OR-13726).
    const rest = c.acts.filter(a => !a.continues);
    return AimAnswer.gold(rest, DailyNeeds.lit(way), undefined, DailyNeeds.lit(walk ?? way));
  }
  // A demand on the aim's way met first (the runtime's record: Recourses.demand, OR-5903: the toll before the road on
  // past it): met, it is the step, before the way on the page would lead by; one nothing here meets is said only where
  // no keeper beyond nor shut place says more (the weir route's drain: the centipede there, the old buck rat beyond it,
  // is Guarded's to say), so that it is asked of twice.
  static met(c: AimCase): Answer | undefined {
    const step = this.going(c) && AimRecourses.row(c.campaign, c.open.filter(x => !x.barred), c.stand.demand?.act);
    return step ? AimAnswer.interim(c.acts, step) : undefined;
  }
  static unmet(c: AimCase): Answer | undefined {
    const { demand } = c.stand, on = demand && !demand.act ? this.going(c) : undefined;
    return on && AimAnswer.stands(AimAnswer.plain(c.acts, on.choice), `The way on is held by ${
      CompanySenses.label(c.campaign, demand!.what)}, and nothing here would let you past now.`);
  }
  // The aim's way on from here, as the page leads it: a way or a journey gold, else one that acts on the lead's step;
  // never back the way the company came.
  private static going(c: AimCase): Candidate | undefined {
    const on = c.gold ? c.open.find(x => x.choice === c.gold!.choice) : c.bearing.find(x => this.way(x));
    return on && this.way(on) && !on.whys.includes('retreat') ? on : undefined;
  }
  private static way(c: Candidate): boolean {
    return !!c.exit || c.kind === 'travel' || c.choice.startsWith('travel:');
  }
  // Every act that would further it refused now wherever it is done (weary, dark): what stands is said, or the bed
  // leads, never a way toward its place (AimWaits: OR-7986, OR-7537).
  static waits(c: AimCase): Answer | undefined {
    const told = AimWaits.led(c.campaign, c.at);
    return told?.continuance.kind === 'frontier' && AimWaits.hence(c.campaign) ? AimMeanwhile.until(c, told) : told;
  }
  // More carried than can be, the way home to whoever would buy it (Laden.home), before anything of the aim's.
  static full(c: AimCase): Answer | undefined {
    const { turn } = c.at;
    return turn?.why === 'full' && turn.act ? AimAnswer.before(c.acts, turn.act, turn.said) : undefined;
  }
  // Short of coin, the way to whoever would buy what the company carries (Laden).
  static laden(c: AimCase): Answer | undefined { return Laden.step(c); }
}
