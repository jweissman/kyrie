import type { CampaignView } from '../campaign-view';
import { Knowing } from './knowing';
import type { Screen } from './screen-types';
import type { Candidate, Situation } from './promotion';
import { Promotion } from './promotion';
import { AimBesides } from './aim-besides';
import { PlayerFrame } from './player-frame';
import { EntityIndex } from 'kyr-lang';
import { SiteOutsides } from './site-outsides';
import { Undertakings } from './undertakings';
import { CompanyLight } from './company-light';
import { AimLeading, type AimLead } from './aim-lead'; import { AimAside } from './aim-aside'; import type { Promoted } from './glance-types';
import { KnownWays } from './known-ways';
import { AimActing } from './aim-acting';
import { AimAdvances } from './aim-advances';
import { Outmatched } from './outmatched';
import { Guarded } from './guarded';
import { Shut } from './shut';
import { Unread } from './unread';
import { AimMeans } from './aim-means';
import { CompanyRecall } from './company-recall';
import { AimDemand } from './aim-demand';
import { AimCare } from './aim-care';
import { CompanyBed } from './company-bed';
import { AimStandoff } from './aim-standoff'; import { AimHurt } from './aim-hurt';
import { MapEarned } from './map-earned';
import { AimWaits } from './aim-waits';
import { WayPast } from './way-past';
import { AimKindle } from './aim-kindle';
import { AimFriend } from './aim-friend'; import { AimStride } from './aim-stride'; import { AimStops } from './aim-stops'; import type { Stop } from './led-again';
import { SnareRound } from './snare-round';
import { HeldLead } from './held-lead'; import { HeldActs } from './held-acts'; import { Processes } from '../process';
import { CompanySenses } from './company-senses';
import type { AimStand } from './aim-stand';

// How the aim followed goes on from here (the owner's trust contracts, 18 November, B: "Gold must not vanish silently
// because the route planner and local opportunity projection interpret an objective differently"). Gold had been an
// act's reasons (what the aim names, as the route planner reads it) and the lead (AimLeading, the resolved
// ProcessView.target) said the step apart; where they parted (inside a site the aim names whole, at a bar nothing here
// opens, where a search found nothing) the lead named a step and nothing was gold. Now the lead decides, and one of
// four is always so, said with the glance (Glance.continuance):
//   step:     an act of the four is the step, gold (Promotion.continued);
//   gilded:   none was, but one offered here acts on the lead's step: it is led with, gold;
//   led:      the step is here and grave (a fight, a trap, a one-way drop): led with, never gold (PB-16b), and said;
//   frontier: nothing offered acts on it: what stands is said (what bars the way, that the place has given what it
//             had), never a silent nothing; need: said with the needs too (a keeper beyond the way: Guarded).
// need: said with the needs as well, where what stands is the company's own need (AimWaits: a bed, weary).
export type Continuance = { kind: 'step' | 'gilded' | 'led'; witness: string; said?: string; need?: true }
  | { kind: 'frontier'; said: string; need?: true };

// What was led with, what could be, and, where the aim's fight would end the one who goes alone, who to take along.
// out: the ways out of what the aim is about (Threshold.leaving), each a retreat; ended: what stands where its way
// comes to a stop (AimStops).
// stop: where the aim goes no further from here, that it does not, and why (AimStops).
type Said = { acts: Promoted[]; continuance: Continuance; stop?: Stop };
type Led = { acts: Promoted[]; cands: Candidate[]; s: Situation; aside?: string; out?: Set<string>;
  risked?: true; ended?: string };

interface Aimed { acts: Promoted[]; continuance?: Continuance; stop?: Stop }
export class AimContinuity {
  static readonly grave = ['grave', 'fight', 'trap', 'one-way'];
  static readonly dark = 'Your aim\'s way goes into the dark, and you have nothing to see by.';
  // A light to kindle in the dark is the step before the lead is read: where it is dark the way on is not seen, so no
  // lead is had (AimKindle).
  static of(campaign: CampaignView, screen: Screen, at: Led): Aimed {
    return AimKindle.led(campaign, screen, at) || this.aimed(campaign, screen,
      SnareRound.unstayed(screen, at, Guarded.hostile.bind(Guarded, campaign)));
  }
  private static aimed(campaign: CampaignView, screen: Screen, at: Led): Aimed {
    const { acts, cands } = at, lead = AimLeading.at(campaign, screen);
    if (!Undertakings.followed(campaign) || !lead) { return this.unaimed(campaign, screen, at); }
    // Where the aim's fight would end the one who goes alone (Outmatched's help), the aim's way is no step: someone to
    // take along is led, and said (OR-412: thorn's lone warrior had been led down to the she-bear and the keeper).
    // A demand met is the step; one nothing here meets is said only where no keeper beyond nor shut place says more
    // (the weir route's drain: the centipede there, the old buck rat beyond it, is Guarded's to say).
    const world = AimAside.standing(campaign, screen, lead), led = { ...at, lead, world };
    const demand = this.demand(campaign, screen, led);
    const early = this.first(campaign, screen, led, demand) ?? this.forked(campaign, at); if (early) { return early; }
    // A way gold by the glance's reading is the step only where it goes on the lead's way, when it goes back to a
    // place already been to (AT-14: from the back-stone the gold had led back to the chamber the lead had come from,
    // and the two pointed at each other) or where another way offered here does go on it (AT-15: from the chamber,
    // the back-stone and the stair down from it known, the gold had gone into a side recess); taken off, the lead
    // decides. Toward a place, or by the author's route or the means, the glance's ways are the lead's; a way toward
    // where what the aim waits on lies hidden, a way into what is not yet seen with nothing else known, and an act done
    // here (the ruts followed, the search), are the glance's to gild, as before.
    // A wait is led with only in the dark, except where the aim's step is to stand here until the day (AimPlaced).
    const dawn = lead.source === 'placed' && lead.next[0] === screen.place.id;
    const stops = new AimStops(screen, world.ways);
    const able = cands.filter(c => !c.barred && !c.held && (Promotion.eligible(c, at.s) || (dawn && c.kind === 'wait')));
    const eligible = able.filter(c => !stops.said(c));
    const gold = acts.find(a => a.continues), candidate = gold && cands.find(c => c.choice === gold.choice);
    const back = candidate?.exit ? screen.exits.find(e => e.id === candidate.exit) : undefined;
    // The way on into a keeper met there, that the company reckons beyond it, as the world has it (AimAside.guarded):
    // no step of the aim's, and said (the vault's stair had been gold and back again forty times on the first quarter
    // hour's walk). Nor led at all: the page leads into no fight that could end the one who plays (OR-412); unless it
    // is the only way on from here, which is led plain, never gold (OR-411: a lone warrior at Windtower's
    // well-chamber, its one way out past the lookouts, had been led nothing at all). The keeper at the step's own
    // place, the gold elsewhere, is said with what else shuts it (below).
    const guard = world.guard, into = back?.destination.id === guard?.room;
    if (guard && (into || !guard.step)) {
      return this.kept(campaign, { ...at, screen, guard, gold, back: into ? back : undefined });
    }
    // What shuts the company out of the aim's place, met and with nothing to open it, or a keeper beyond the company
    // at the aim's place itself, from further off than the way in: no step either (see Shut; OR-171).
    // Or nothing of the site the aim goes to left open to the company (AimLeading.rest): no way into it, nor further
    // in, is its step, and what else there is to do leads, or the way out toward the town (OR-2430).
    const going = !gold || !!back || !!gold.command?.startsWith('travel:');
    // Never of the rooms only still to be seen, beside an act here that moves the aim on (OR-10841: on the gatehouse
    // leads, the three to be cut down there, the page had said that the gate-ward's door barred the way, offered no
    // word of the rail, and led down to the bank and up again, round).
    const shut = (going || lead.source !== 'deeper' ? world.shut : undefined) ?? (going ? world.spent : undefined);
    if (shut) { return this.besaid(campaign, { acts, cands }, shut); }
    if (world.far && !at.risked) { return this.risked(campaign, screen, { ...at, risked: true }, world.far); }
    if (demand) { return demand; }
    // Where what the aim waits on lies here to be found or learned (AimLeading.lies), no way out is its step: in the
    // ossuary, the lettered flag's ring to be found there, the way on into the crypt had been gold, and in the crypt
    // nothing, and the way back (OR-168).
    if (gold && back && world.lies) {
      return this.of(campaign, screen, { ...at, acts: acts.map(a => a === gold ? AimBesides.plain(a) : a) });
    }
    // Nor a risk taken at a snare (OR-7768: the pump-room's enchanted object, Orm going first, had been the step), nor
    // a row whose own words risk the one who goes (risks): the gold never carries one, and the lead decides.
    const end = gold && stops.said(gold);
    const off = !!end || candidate?.does === 'risk' || this.risks(campaign, screen, gold) || this.astray(campaign, screen, { lead, gold, back, eligible })
      || this.aside(campaign, screen, { lead, gold, back, eligible });
    // Its next step across the hex, the map's, which no client draws without one (OR-7280): decided by the lead's step,
    // never by a row the aims pass by (the lead's ruling on OR-8741, 19 December). Nor is a way out toward it gold: the
    // page outside would deny it (OR-10378: out of every shop to the green, and there "you carry no map").
    if (going && world.across) {
      return this.mapless(campaign, screen, acts.map(a => a.continues ? AimBesides.plain(a) : a), cands);
    }
    if (gold && !off) {
      const walk = AimStride.of(screen, world.ways, { step: gold, cands: eligible, grave: this.grave });
      return walk ? this.gilded(acts.filter(a => a !== gold), walk) : { acts, continuance: { kind: 'step', witness: gold.choice } };
    }
    if (gold) {
      return this.of(campaign, screen, { ...at, acts: acts.map(a => a === gold ? AimBesides.plain(a) : a),
        ...end ? { ended: end } : {} });
    }
    return this.reached(campaign, screen, at, { lead, world, stops, able, eligible });
  }
  // Nothing the glance read is the aim's step: the lead decides, and what stands is said.
  private static reached(campaign: CampaignView, screen: Screen, at: Led, on: { lead: AimLead; world: AimStand;
    stops: AimStops; able: Candidate[]; eligible: Candidate[] }): Said {
    const { acts, cands } = at, { lead, world, eligible } = on,
      ended = at.ended ?? on.stops.ended(AimActing.of(campaign, screen, lead, on.able));
    // Inside a site with nothing known to lie within (AimLeading.deeper): a frontier, named, its way on gold (inward).
    if (lead.source === 'deeper') {
      const into = this.inward(campaign, screen, { acts, eligible, lead, cands, world });
      return ended && into.continuance.kind === 'frontier' ? this.halted(campaign, at, ended) : into;
    }
    // Never a way into the dark with nothing to see by (CompanyLight): said, the need beside it saying why.
    const unlit = CompanyLight.of(campaign, screen).dark, to = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    const all = AimActing.of(campaign, screen, lead, eligible);
    const acting = all.filter(c => !c.exit || !unlit?.has(to.get(c.exit) ?? ''));
    if (!acting.length && all.length) { return this.unseeing(campaign, { ...at, acts }); }
    const safe = acting.find(c => !c.marks.some(m => this.grave.includes(m.kind)));
    if (safe) {
      const walk = AimStride.of(screen, world.ways, { step: safe, cands: eligible, grave: this.grave });
      // Never the walk's first step beside the walk: the great hall, on the way to the forecourt, was led plain too.
      return this.gilded(walk ? acts.filter(a => a.choice !== safe.choice) : acts, walk ?? safe);
    }
    // At a risk where nothing safe acts on it, or where the act is done to nobody (OR-11083).
    const grave = acting[0] ?? eligible.find(c => c.whys.includes('advance') && this.risks(campaign, screen, c));
    if (grave) { return AimAside.led(acts, AimBesides.plain(Promotion.gild(grave))); }
    const within = world.within ? this.inward(campaign, screen, { acts, eligible, lead, cands, world }) : undefined;
    if (within?.continuance.kind === 'gilded') { return within; }
    return ended ? this.halted(campaign, at, ended) : this.stopped(campaign, { ...at, screen, lead });
  }
  // Its way comes to a stop further on (AimStops): that said here as it was there, and what leads besides.
  private static halted(campaign: CampaignView, at: Led, said: string): Said {
    return { acts: this.besides(campaign, at), continuance: { kind: 'frontier', said, need: true } };
  }
  // Where all there is to do here for the aim is to end it, one way or another (OR-11112), each end is led before all
  // else and none in gold, and that is said: a life that had taken up what it owed the turf-cutter was led out of his
  // hut to the wood's edge and in again, to and fro.
  private static forked(campaign: CampaignView, at: Led): Said | undefined {
    if (!AimAdvances.forked(campaign, PlayerFrame.of(campaign).rows)) { return undefined; }
    const ends = at.cands.filter(c => !c.held && !c.barred && c.whys.includes('ends')).map(c => at.acts
      .find(a => a.choice === c.choice) ?? Promotion.ledFor(c, 'ends')), rest = at.acts.filter(a => !ends.includes(a));
    return { acts: [...ends, ...rest].slice(0, Promotion.all).map(a => AimBesides.plain(a)),
      continuance: { kind: 'frontier', said: AimAside.forked } };
  }
  // Nothing here acts on the aim's step: what stands, said.
  private static stopped(campaign: CampaignView, at: Led & { screen: Screen; lead: AimLead }): Said {
    const { acts, cands, screen, lead } = at;
    // The step just tried here and not come off, where nothing led it again (a fresh try at the aim's step is led, and
    // gold: CompanyRecall.missed, OR-241): never said to be nothing that bears on the aim (cold play 5's 10, CL-33:
    // failed at the windlass, the frontier had said nothing here bore on the aim; the next try shut the gate).
    const retry = this.retry(campaign, cands);
    if (retry) {
      return { acts, continuance: { kind: 'frontier', said: `${retry.label.split(' · ')[0]}: that try did not come off.`
        + ' Another may, or more hands.' } };
    }
    // Whom it is pursued toward is here, and waits for an answer to what they asked: nothing else is said to them until
    // they have it (Affordances.opened), so that answering is the aim's step, gold as the way to them was (OR-10846:
    // the gold had come to Finnan's house for word of the cloth and stopped at his door, "Nothing here bears on your
    // aim now", for he had asked what brought the company up to the woods).
    const about = Processes.of(campaign, Undertakings.followed(campaign)!).about;
    const owed = cands.find(c => c.kind === 'talk' && !c.held && c.whys.includes('answer') && about.has(c.subject ?? ''));
    if (owed) {
      const who = CompanySenses.label(campaign, owed.subject!);
      return this.gilded(acts, owed, `${who.charAt(0).toUpperCase()}${who.slice(1)} waits for your answer first.`);
    }
    // Something can be done to the bar, but none of it is the step yet (the speaking door's words, a guess until its
    // letters are read): never "nothing here opens it".
    const tried = PlayerFrame.of(campaign).rows.some(r => Object.entries(r.action.bindings ?? {})
      .some(([k, v]) => k !== 'actor' && lead.next.includes(v)));
    // With nothing led here but the bare ways on, the way out toward the town (OR-411: in the ossuary, the crypt's
    // stair up barred and dark, the gold had gone to the crypt and back nine times, nothing marked).
    const bare = acts.length > 0 && acts.every(a => a.why === 'way');
    const said = AimAside.frontier(campaign, screen.place.id, lead, tried);
    return { acts: bare ? this.townward(campaign, at) : acts,
      continuance: { kind: 'frontier', said }, stop: { said, held: false } };
  }
  // The aim's end across the hex held by what is beyond the company (AimAside.far): that said, and what is nearer
  // leads; with nothing nearer to lead, the aim's way after all, first and in no gold, the danger said (OR-10761).
  // Never a way to an adventure known by hearsay alone in its place (OR-10727): only its head is in the world until it
  // is come to, so that nothing can say whether what is there is beyond the company too.
  private static risked(campaign: CampaignView, screen: Screen, far: Led, said: string): Aimed {
    const at = { ...far, acts: far.acts.filter(a => !CompanySenses.heardOnly(campaign, HeldActs.to(a) ?? '')) };
    if (this.nearer(at.acts).length) { return this.besaid(campaign, at, said); }
    const { acts } = this.aimed(campaign, screen, at), gold = acts.find(a => a.continues);
    if (!gold) { return this.besaid(campaign, { ...at, acts }, said); }
    return { acts: [gold, ...acts.filter(a => a !== gold)].map(a => a.continues ? AimBesides.plain(a) : a),
      continuance: { kind: 'led', witness: gold.choice, said, need: true } };
  }
  // What leads besides the aim, and what stands in its way said as a need.
  private static besaid(campaign: CampaignView, at: Pick<Led, 'acts' | 'cands' | 'out'>, said: string): Said {
    return { acts: this.besides(campaign, at), continuance: { kind: 'frontier', said, need: true }, stop: { said, held: true } };
  }
  // What leads for reasons of its own, neither the aim's nor a bare way on.
  private static nearer(acts: Promoted[]): Promoted[] { return AimBesides.of(acts).filter(a => a.why !== 'way'); }
  // A keeper beyond the company on the aim's way (AimAside.guarded): the gold into it taken off (guarded), else what
  // leads besides the aim; said by the way into it where that is the gold, else by its place.
  private static kept(campaign: CampaignView, at: Led & { screen: Screen; guard: { room: string; keeper: string };
    gold?: Promoted; back?: Screen['exits'][number] }): Said {
    const { screen, guard, gold, back } = at;
    const acts = gold && back ? this.guarded(campaign, at.acts, gold, { cands: at.cands, exit: back.id, screen })
      : this.besides(campaign, at);
    const said = back ? Guarded.said(back.way ?? back.name, guard.keeper, Guarded.many(campaign, guard.keeper))
      : Guarded.at(campaign, { room: guard.room, here: screen.place.id }, guard.keeper);
    return { acts, continuance: { kind: 'frontier', said, need: true }, stop: { said, held: true } };
  }
  // Where the aim's place is shut to the company from here (Shut): not where the bar itself is the step, or the means.
  // The four without the way into a keeper beyond the company; where that leaves nothing, the way home, plain, out
  // toward the town (OR-411: the son at Windtower's door, led in and out again); and where that is the way in itself,
  // the only way there is (the well-chamber's), that way plain. With no way home known, a way been by with no danger
  // marked on it: the first in the list had led a warrior bringing Osbert Tolley up in among the goblins at the ore
  // pass, for the rats were in the drift, and the ore pass led her back, round and round (s4, OR-8125).
  private static guarded(campaign: CampaignView, acts: Promoted[], gold: Promoted,
    at: { cands: Candidate[]; exit: string; screen: Screen }): Promoted[] {
    const { cands, exit, screen } = at, rest = acts.filter(a => a !== gold);
    if (rest.length) { return rest; }
    const visited = new Set(screen.exits.filter(e => e.visited && !e.blocked && e.id !== exit).map(e => e.id));
    const home = this.homeward(campaign, cands) ?? cands.find(c => !!c.exit && visited.has(c.exit)
      && ['way', 'travel'].includes(c.kind) && !c.marks.some(m => this.grave.includes(m.kind)));
    return [AimBesides.plain(home && home.exit !== exit ? Promotion.gild(home) : gold)];
  }
  // What leads besides the aim, where its place is shut to the company: never its ways, which go on toward what is
  // shut (thorn's walk, the vault's keeper beyond the company: the way toward the vault had led on, plain, the
  // undercroft and the charnel passage to and fro, nothing marked: OR-411). With nothing else, the way out toward the
  // town, where the next lead is.
  private static besides(campaign: CampaignView, at: Pick<Led, 'acts' | 'cands' | 'out'>): Promoted[] {
    const own = this.nearer(at.acts);
    if (own.length) { return own; }
    // Never the aim's ways after all, where the way toward the town is not to be had here (taken already, nothing
    // since): at the stair, the barrow spent, the way back into it had been led again (OR-2430).
    const home = this.townward(campaign, at);
    return home === at.acts ? AimBesides.of(home) : home;
  }
  // In the dark with nothing to see by and nothing to light, no way on into the dark is the aim's step: the way toward
  // the nearest light is (OR-590: on c3 the aim's gold had gone on from room to room under the town, the candle out).
  private static lightward(campaign: CampaignView, screen: Screen, at: Led):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const lit = !at.cands.some(c => c.kind === 'light') && CompanyLight.of(campaign, screen,
      to => WayPast.first(campaign, screen.place.id, to)).lit;
    const way = lit && at.cands.find(c => c.whys.includes('retreat') && !!c.exit
      && screen.exits.some(e => e.id === c.exit && e.destination.id === lit));
    if (!way) { return undefined; }
    return this.gilded(at.acts.filter(a => !a.continues), way);
  }
  // Somewhere lit, the aim's way on into the dark and nothing to see by: the way toward the town, where a light is had,
  // is the step (a lone warrior's candle burned out in the old workings: at their mouth the gold stopped, and the page
  // led back into the dark and out of it five times over). None known there: said, and nothing gold.
  private static unseeing(campaign: CampaignView, at: Pick<Led, 'acts' | 'cands'>): { acts: Promoted[]; continuance: Continuance } {
    const home = this.homeward(campaign, at.cands);
    return home ? this.gilded(at.acts.filter(a => !a.continues), home, this.dark)
      : { acts: at.acts, continuance: { kind: 'frontier', said: this.dark } };
  }
  // Before all else: a threat standing the company off (AimStandoff), one of it down (AimCare), help, the way toward
  // a light, or a demand met.
  private static first(campaign: CampaignView, screen: Screen, at: Led & { lead: AimLead; world: AimStand },
    demand: ReturnType<typeof AimContinuity.demand>): { acts: Promoted[]; continuance: Continuance } | undefined {
    const cands = at.cands.filter(c => !c.held);
    const stand = AimStandoff.of(screen, { acts: at.acts, cands, grave: this.grave,
      acting: AimActing.of(campaign, screen, at.lead, cands),
      past: this.round.bind(this, campaign, screen, cands) });
    const bed = at.s.down ? this.bed(campaign, screen, cands) : {};
    const care = stand ?? AimCare.of(campaign, screen, { cands, ...bed });
    // And where the map is earned, the aim's step lying across the hex: earning it (MapEarned, OR-7280).
    const map = at.world.across ? MapEarned.here(campaign, cands) : undefined;
    // Weary with a bed to be had, the bed before the aim's way on (AimWaits.rested, OR-7537).
    return (care && this.interim(at.acts, care)) ?? AimWaits.rested(campaign, screen, at)
      ?? AimHurt.rested(campaign.playerActor, screen, at, () => this.bed(campaign, screen, cands).bed)
      ?? this.early(campaign, at)
      ?? this.lightward(campaign, screen, at) ?? (demand?.continuance.kind === 'gilded' ? demand : undefined) ?? (map && this.gilded(at.acts, map, this.unmapped))
      // Every act that would further it refused now wherever it is done (weary, dark): what stands is said, or the bed
      // leads, never a way toward its place (AimWaits: OR-7986, OR-7537).
      ?? AimWaits.led(campaign, at);
  }
  // An interim step of the aim's, gold, the rest plain; or, with none, what stands said (AimStandoff, AimCare).
  private static interim(acts: Promoted[], at: { step?: Candidate; said: string }):
    { acts: Promoted[]; continuance: Continuance } {
    const rest = acts.filter(a => a.choice !== at.step?.choice).map(a => AimBesides.plain(a));
    return at.step ? { acts: Promotion.continued([Promotion.gild(at.step), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: at.step.choice, said: at.said } }
      : { acts: rest, continuance: { kind: 'frontier', said: at.said, need: true } };
  }
  // The aim's step a way across the hex while no map is carried (DoableJourneys.undrawn): no row any client draws, so
  // never gold, and never among the four (OR-7280; OR-7112 had said it and kept it plain, a row no client drew, which
  // the walkers walked). Where an act here earns the map (MapEarned: the surveyor's, a library's), that is the step,
  // gold; else what stands is said.
  static readonly unmapped = AimAside.unmapped;
  private static mapless(campaign: CampaignView, screen: Screen, acts: Promoted[], cands: Candidate[]):
    Said {
    const earn = MapEarned.way(campaign, screen, cands, to => this.nearest(campaign, screen, to));
    return earn ? this.gilded(acts, earn, this.unmapped) : { acts, continuance: { kind: 'frontier', need: true, said: AimAside.mapless(campaign) } };
  }
  private static nearest(campaign: CampaignView, screen: Screen, to: (id: string) => boolean): string | undefined {
    return KnownWays.first(campaign, screen.place.id, to, { able: true });
  }
  // An act gold and first, what else led after it, with what is said beside it.
  private static gilded(acts: Promoted[], step: Candidate, said?: string): Said {
    const rest = acts.filter(a => a.choice !== step.choice);
    return { acts: Promotion.continued([Promotion.gild(step), ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: step.choice, ...said ? { said } : {} } };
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
    const care = at.s.down ? this.care(campaign, screen, at) : undefined;
    if (care) { return care; }
    const home = AimHurt.homeward(campaign.playerActor, screen, at.acts,
      () => this.bed(campaign, screen, at.cands.filter(c => !c.held)).bed);
    const on = SnareRound.led(home, this.round(campaign, screen, at.cands)), recall = CompanyRecall.of(campaign);
    const to = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    const walked = on.length > 0 && on.every(a => a.why === 'way' && recall.been(to.get(a.exit ?? '') ?? ''));
    const acts = walked ? this.townward(campaign, { ...at, acts: on }) : on;
    return HeldLead.pull(campaign, screen) ? { acts, continuance: { kind: 'frontier', said: this.unfollowed } } : { acts };
  }
  private static round(campaign: CampaignView, screen: Screen, cands: Candidate[]): Candidate | undefined {
    return SnareRound.past(screen, cands, this.grave, Guarded.hostile.bind(Guarded, campaign));
  }
  static readonly unfollowed = 'No aim is followed. One you hold is yours to take up.';
  private static care(campaign: CampaignView, screen: Screen, at: Led):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const cands = at.cands.filter(c => !c.held);
    const care = AimCare.of(campaign, screen, { cands, ...this.bed(campaign, screen, cands) });
    return care?.step ? this.interim(at.acts, care) : undefined;
  }
  // The way toward a healer or a bed, for one of the company down (AimCare; see CompanyBed.way), else the first way
  // toward the town (as townward).
  // Never one past a band that would fall on the company in a fight it could lose (AimCare.past, OR-10022): another
  // way toward the town, else what stands.
  // Never by a way at a risk (a trap risked, a way with no coming back: the grave marks), which the gold never carries:
  // the way round it, else what stands said (impatient-presser-v3-3, P73: Wenna down and Tam at four, the way to a
  // healer had been gold on "Risk the humming thing … it could kill").
  private static bed(campaign: CampaignView, screen: Screen, cands: Candidate[]): { bed?: Candidate; past?: string } {
    const healer = CompanyBed.way(campaign, screen, cands), bed = healer ?? this.homeward(campaign, cands);
    const town = WayPast.townly(campaign), risky = AimCare.risky(bed, screen, this.grave);
    const past = risky ?? (bed ? AimCare.past(campaign, screen, bed, healer ? undefined : town)
      : AimCare.held(campaign, town));
    const avoid = AimCare.risks(cands, screen, this.grave);
    const around = past && (!healer || risky) ? AimCare.around(campaign, cands, town, avoid) : undefined;
    return around ? { bed: around } : past ? { past } : bed ? { bed } : {};
  }
  // A demand on the aim's way met first (AimDemand, OR-5903: the toll before the road on past it).
  private static demand(campaign: CampaignView, screen: Screen, at: Led & { lead: AimLead; world: AimStand }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const cands = at.cands.filter(c => !c.held);
    const met = AimDemand.of(campaign, { acts: at.acts, cands, acting: AimActing.of(campaign, screen, at.lead, cands),
      held: at.world.demand });
    if (!met) { return undefined; }
    const step = 'step' in met ? met.step.choice : met.on;
    const rest = at.acts.filter(a => a.choice !== step).map(a => AimBesides.plain(a));
    if ('step' in met) {
      return { acts: Promotion.continued([Promotion.gild(met.step), ...rest].slice(0, Promotion.all)),
        continuance: { kind: 'gilded', witness: step } };
    }
    return { acts: rest, continuance: { kind: 'frontier', said: met.said, need: true } };
  }
  // Help at hand leads first, as the world has it (AimAside.help, the lead's ruling on OR-8741: Outmatched, or a
  // keeper met with someone to go along, a way from here or at a known journey's end); else, set aside while a keeper
  // met bars its way (AimAside): no step, and the need says why.
  private static early(campaign: CampaignView, at: Led & { world: AimStand }):
    { acts: Promoted[]; continuance: Continuance } | undefined {
    const help = at.world.help;
    if (help) { return this.helped(campaign, at, help.who); }
    if (!at.aside) { return undefined; }
    // What leads for its own sake stays; with nothing but the bare ways on, the way toward the nearest town, where the
    // notice or the next true lead is (the coordinator's call on OR-411: not to and fro outside; see besides).
    return this.besaid(campaign, at, at.aside);
  }
  // The way toward the first town (else the nearest); or what was led, where there is none. Also where nothing at all
  // is led (see Glance): the next true lead, not nothing (OR-417). Its ground, not the workings under it: from the
  // ossuary, under the town and so within it, the nearest of the town had been the charnel passage next door. Led as
  // the way out (OR-411): somewhere true to go, where the notice, the pay owed or the next lead is, and said so by its
  // icon; plain, on thorn's walk the way back up had been one of the fifteen turns with nothing marked.
  static townward(campaign: CampaignView, at: Pick<Led, 'acts' | 'cands' | 'out'>): Promoted[] {
    // Never a retreat drawn as worth a look (test/small/frontier): the way out of what the aim is about is led plain.
    const way = this.homeward(campaign, at.cands);
    const back = !!way && (way.whys.includes('retreat') || !!at.out?.has(way.exit ?? ''));
    return way ? [back ? Promotion.ledFor(way, 'way') : Promotion.wayOut(way)] : at.acts;
  }
  private static homeward(campaign: CampaignView, cands: Candidate[]): Candidate | undefined {
    const here = Knowing.here(campaign), town = WayPast.townly(campaign);
    // In the town already, no way of it is the way to it (OR-2430: the green and the store had each led to the other).
    const first = here && !town(here) ? WayPast.first(campaign, here, town) : undefined;
    return first ? cands.find(c => !!c.exit && c.exit.endsWith(first)) : undefined;
  }
  // The aim's next step is then the help: the way to whoever would go along, or the talk with them, drawn in the aim's
  // gold, and said (the owner's play, 3 December: the gold had ended at the fallen stones, the way down to Alma at the
  // stair drawn plain, and its successor was nowhere; OR-7350).
  private static helped(campaign: CampaignView, at: Pick<Led, 'acts' | 'cands' | 'out'>, who: string):
    { acts: Promoted[]; continuance: Continuance } {
    const said = `Your aim's fight is beyond ${Outmatched.alone(campaign) ? 'you alone' : 'the company as it is'}: `
      + Outmatched.asked(campaign, who);
    const led = at.acts.find(a => a.why === 'help' || at.cands.some(c => c.choice === a.choice && c.whys.includes('help')));
    const cand = led ? undefined : at.cands.find(c => !c.held && !c.barred && c.whys.includes('help'));
    const step = led ? AimFriend.asking(led) : cand && Promotion.gild(cand);
    // With no help here, never the aim's ways on toward the fight beyond the company, even plain: what leads for its
    // own sake, else the way toward the town, where the help is (as besides). The monk's first level had led down to
    // the foot of the stair, the bone hounds beyond it, and straight back up, by its two ways, round (OR-10310's
    // reckoning, the hounds deadly).
    if (!step) { return { ...this.besaid(campaign, at, said),
      ...AimFriend.out(at.acts, this.nearer(at.acts), () => this.townward(campaign, at)) }; }
    const rest = at.acts.filter(a => a.choice !== step.choice).map(a => AimBesides.plain(a));
    return { acts: Promotion.continued([step, ...rest].slice(0, Promotion.all)),
      continuance: { kind: 'gilded', witness: step.choice, said } };
  }
  // Whether the aim's place is closed to the company from here, for now (a keeper beyond it, a way shut, what it
  // waits on there not to be read): what the first quarter's walker reads as the need says.
  static closed(campaign: CampaignView, from: string, to: string): boolean {
    const def = Undertakings.followed(campaign);
    return !!Guarded.beyond(campaign, to) || !!this.shutFrom(campaign, from, to)
      || (!!def && !!Unread.at(campaign, to, def));
  }
  // Whether a place is shut to the company from another (see AimMeans.shutFrom).
  static shutFrom(campaign: CampaignView, from: string, to: string): ReturnType<typeof Shut.of> {
    return AimMeans.shutFrom(campaign, from, to);
  }
  // The offered act that was the last thing done, and did not come off: a fresh try at it is still the aim's step.
  private static retry(campaign: CampaignView, cands: Candidate[]): Candidate | undefined {
    const last = campaign.history.at(-1);
    return last?.result === 'failure' ? cands.find(c => !c.barred && c.command === last.action) : undefined;
  }
  // Whether the glance's gold goes off the lead's way: back to a place been to, or where another way here goes on it.
  // A row whose own words ask a fight again before it is joined, one that could be lost or fell the one who goes
  // (Marks.asks): the way down from the back-stone, the halls' foot reckoned hard with the monk who could fall there
  // since the reckoning plays plain blows too (OR-10310), had been gold (GoldBreach's fatal). A drop made safe to go
  // down (the ore pass, looked down first) stays the step; but not one with something in wait below it that the page
  // leads into no fight with (Guarded.hostile), there being no coming back. A fight a company should win is no reason
  // to turn round, the drop's row saying that something waits: refused, the aim had led talirawe's warrior from the
  // ore pass out of the deep and in again.
  private static risks(campaign: CampaignView, screen: Screen, a: Pick<Promoted, 'marks' | 'exit'> | undefined): boolean {
    const has = new Set(a?.marks.map(m => m.kind)), to = screen.exits.find(e => e.id === a?.exit)?.destination.id;
    return !!a?.marks.some(m => m.kind === 'fight' && !!m.ask)
      || (has.has('one-way') && has.has('lurks') && !!to && Guarded.hostile(campaign, to));
  }
  private static aside(campaign: CampaignView, screen: Screen,
    at: { lead: AimLead; gold?: Promoted; back?: Screen['exits'][number]; eligible: Candidate[] }): boolean {
    const { lead, gold, back, eligible } = at;
    if (!gold || !back || ['route', 'toward', 'means'].includes(lead.source)) { return false; }
    const on = AimActing.of(campaign, screen, lead, eligible);
    return (on.length > 0 || !!back.visited) && !on.some(c => c.choice === gold.choice)
      && !this.sought(campaign, screen, back.destination.id, lead.aim);
  }
  // A way toward the aim's place gilded by the glance's own reading that is not the first leg of the way the company
  // knows there, where that leg is offered here: the known way's, by the ways themselves (OR-2036, the Atlas census: on
  // the old ride, the stair known by the slope up to the stones, the gold had gone round by the burners' clearing).
  private static astray(campaign: CampaignView, screen: Screen,
    at: { lead: AimLead; gold?: Promoted; back?: Screen['exits'][number]; eligible: Candidate[] }): boolean {
    const { lead, back, eligible } = at;
    // Only a way gilded as toward the aim's place: never one led for what the step needs (the chandler's, for a light).
    if (lead.source !== 'toward' || !back || at.gold?.why !== 'toward') { return false; }
    const first = KnownWays.led(campaign, screen.place.id, id => lead.next.includes(id), { able: true });
    if (!first || first === back.destination.id) { return false; }
    const ways = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    return eligible.some(c => !!c.exit && ways.get(c.exit) === first);
  }
  // Further into a site the aim is in, nothing within known to hold what it waits on: the way on into a room not been
  // to, the lead's first, is its step, gold, the frontier said beside it; a way into a fight that could end the
  // company, or the dark with nothing to see by, never (the owner's play, 3 December: in the barrow, the crown's and
  // the debt's gold had ended at the forecourt, and twenty acts went by with nothing gold; OR-7351, OR-7352. It had
  // been exploration alone, PL-23, the debt's gold walked into an empty spy-crack: the frontier still says that nothing
  // within is known to hold it).
  private static inward(campaign: CampaignView, screen: Screen,
    at: { acts: Promoted[]; eligible: Candidate[]; lead: AimLead; cands: Candidate[]; world: AimStand }): Said {
    const said = at.world.deeper, unlit = CompanyLight.of(campaign, screen).dark;
    const to = new Map(screen.exits.map(e => [e.id, e])), next = at.lead.next[0];
    const into = at.eligible.filter(c => !!c.exit && c.kind === 'way' && !to.get(c.exit)?.visited
      && c.whys.includes('deeper') && !unlit?.has(to.get(c.exit)?.destination.id ?? '')
      && !c.marks.some(m => this.grave.includes(m.kind)))
      .sort((a, b) => Number(to.get(b.exit!)?.destination.id === next)
        - Number(to.get(a.exit!)?.destination.id === next));
    const way = into[0] ?? SnareRound.safe(at, { to, grave: this.grave, next, ...unlit ? { unlit } : {} })
      ?? this.onward(campaign, screen, at.eligible.filter(c => !unlit?.has(to.get(c.exit ?? '')?.destination.id ?? '')), next);
    if (!way && unlit && !!next && unlit.has(next)) { return this.unseeing(campaign, at); }
    if (!way) {
      const risky = AimAside.risked(at.cands, this.grave, c => to.get(c.exit ?? '')?.destination.id === next);
      return { acts: at.acts, continuance: { kind: 'frontier', said: risky ?? said },
        stop: { said: risky ?? said, held: !!risky } };
    }
    return this.gilded(at.acts.map(a => AimBesides.plain(a)), way, said);
  }
  // With no room not been to a step from here but one past a danger (the robbers' camp past its glyph), the way back
  // through rooms been to toward one not been to by the ways the company knows (come back into the forecourt, the
  // passage on toward the recesses not yet seen).
  private static onward(campaign: CampaignView, screen: Screen, eligible: Candidate[], next?: string):
    Candidate | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, recall = CompanyRecall.of(campaign);
    const site = SiteOutsides.siteOf(byId, screen.place.id);
    const to = new Map(screen.exits.map(e => [e.id, e]));
    if (!site) { return undefined; }
    const grave = new Set(eligible.filter(c => c.exit && c.marks.some(m => this.grave.includes(m.kind)))
      .map(c => to.get(c.exit!)?.destination.id));
    // The nearest such room by the known ways from here, so that each step comes nearer it; never back the way the
    // company came, which had led to and fro between the forecourt and the long passage (each nearer a room the other
    // saw past a danger).
    // The lead's own step back through a room been to, where it reads the rest of the site (AimLeading.rest).
    const led = next && recall.been(next) ? next : undefined;
    // Never toward one that reading passes by (Guarded.dreaded): the forecourt had led on to the long passage for the
    // cross-chamber past it, and the passage back for the robbers' camp (s7's commoner, round four times).
    const first = led ?? KnownWays.first(campaign, screen.place.id, id => !recall.been(id) && !grave.has(id)
      && SiteOutsides.siteOf(byId, id) === site && !Guarded.beyond(campaign, id) && !Guarded.dreaded(campaign, id),
    { able: true });
    // Unless it is the only way there is (the robbers' camp, a dead end): back out of it is no round. Nor is the
    // lead's own step, the rest of the site the same from wherever in it the company stands, but from the room the aim
    // names, which every other leads back to (a cross on a map at the stones, and the woods about them).
    const only = screen.exits.filter(e => !e.blocked).length === 1, aim = Undertakings.followed(campaign);
    const about = aim && Processes.of(campaign, aim).about;
    const same = led && !about?.has(screen.place.id);
    if (first === undefined || (first === recall.came && !only && !same)) { return undefined; }
    return eligible.find(c => c.kind === 'way' && !!c.exit && to.get(c.exit)?.destination.id === first
      && !c.marks.some(m => this.grave.includes(m.kind)));
  }
  // Whether a way goes toward where what the aim waits on lies hidden, is to be learned or is to be come to, which the
  // glance reads and the lead may not (a1's cross under the door-stone, outside the site gone into past it:
  // test/gold-thread; a hold's rooms each to be been in, in the glance's order: test/small/aim-lead's survey).
  // And where one the aim names stands (the rats of a job to clear them, back in their runs: test/small/idle-aim).
  private static sought(campaign: CampaignView, screen: Screen, to: string, aim: string): boolean {
    const named = campaign.module.objectives?.find(o => o.id === aim)?.toward ?? [];
    const there = new Set([...Undertakings.waits(campaign).searched, ...AimAdvances.taughtAt(campaign),
      ...Undertakings.waits(campaign).reached,
      ...named.flatMap(id => CompanyRecall.whereabouts(campaign, screen, id) ?? [])]);
    return there.has(to) || (there.size > 0
      && KnownWays.led(campaign, screen.place.id, id => there.has(id), { able: true }) === to);
  }
}
