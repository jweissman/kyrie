import { EntityIndex } from 'kyr-lang';
import { Processes } from '../process';
import { AimActing } from './aim-acting';
import { AimAdvances } from './aim-advances';
import { AimAgain } from './aim-again';
import { AimAnswer, type Answer, type Said } from './aim-answer';
import { AimAside } from './aim-aside';
import { Homeward } from './homeward';
import type { Bar } from './led-again';
import { WaysOfAim } from './ways-of-aim';
import type { AimCase } from './aim-case';
import { AimClears } from './aim-clears';
import { AimGold } from './aim-gold';
import { AimInstead } from './aim-instead';
import { AimKept } from './aim-kept';
import { AimMeanwhile } from './aim-meanwhile';
import { AimStride } from './aim-stride';
import { AimWaits } from './aim-waits';
import { CompanyLodging } from './company-lodging';
import { CompanyLight } from './company-light';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { PlayerFrame } from './player-frame';
import { Promotion, type Candidate } from './promotion';
import { SiteLooked } from './site-looked';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { SnareRound } from './snare-round';
import { Stranded } from './stranded';
import { TriedAgain } from './tried-again';
import { Undertakings } from './undertakings';

// Nothing the glance read is the aim's step: the lead decides, each a rule of the aim's order (AimOrder), and the last
// says what stands.
export class AimLed {
  static readonly dark = 'Your aim\'s way goes into the dark, and you have nothing to see by.';
  // Where all there is to do here for the aim is to end it, one way or another (OR-11112), each end is led before all
  // else and none in gold, and that is said: a life that had taken up what it owed the turf-cutter was led out of his
  // hut to the wood's edge and in again, to and fro.
  static forked(c: AimCase): Answer | undefined {
    const away = c.lead.source === 'toward' || c.lead.source === 'route';
    const here = AimAdvances.forked(c.campaign, PlayerFrame.of(c.campaign).rows, away), to = this.settled(c);
    if (!here && !to.length) { return undefined; }
    const own = c.open.filter(x => !x.barred && x.whys.includes('ends')).map(x => c.acts.find(a => a.choice === x.choice)
      ?? Promotion.ledFor(x, 'ends')), ends = [...own, ...to.map(x => Promotion.ledFor(x, 'ends'))];
    const rest = c.acts.filter(a => !ends.some(e => e.choice === a.choice));
    return AimAnswer.stands(AimAnswer.plain([...ends, ...rest].slice(0, Promotion.all)),
      here ? AimAnswer.forked : AimAnswer.either, {});
  }
  // And the ways to whoever else it may be ended with, where its author says that it is toward more than one: each is
  // led beside the end to be had here, or beside the other where none is, and no more in gold than that (OR-13863). A
  // prior and a copyist who would each do something else with one lock had been told apart by which was nearer.
  private static settled(c: AimCase): Candidate[] {
    const def = Undertakings.followed(c.campaign), to = def?.toward ?? [];
    if (to.length < 2 || !Processes.choosing(c.campaign, def!)) { return []; }
    const ways = to.flatMap(id => AimActing.of(c.campaign, c.screen, { aim: def!.id, source: 'toward', next: [id] },
      c.open.filter(x => x.kind === 'way' && !x.barred)).slice(0, 1));
    return ways.filter((x, i) => ways.findIndex(o => o.choice === x.choice) === i);
  }
  // Inside a site with nothing known to lie within (AimLeading.deeper): a frontier, named, its way on gold (inward).
  // So where the room the aim waits to be come to is known to lie further in, by no way the company knows: into what of
  // the site is not yet seen. On a bridge in the Numbered House, the far side a step off and the hall past it the aim,
  // the page had said that the House was still to be explored, nothing gold (OR-13146).
  static deeper(c: AimCase): Answer | undefined {
    const into = c.lead.source === 'deeper' ? this.inward(c, c.lead.next[0]) : this.unmapped(c);
    return into?.continuance.kind === 'frontier' ? this.ended(c) ?? into : into;
  }
  private static unmapped(c: AimCase): Said | undefined {
    const { campaign, here, lead: { source, next } } = c, room = next[0];
    if (source !== 'beyond' || !room || c.stepping.length || KnownWays.way(campaign, here, id => id === room, { barred: true })) {
      return undefined;
    }
    const site = SiteOutsides.siteOf(EntityIndex.of(campaign.module.entities).byId, here);
    const into = this.inward(c, site ? SiteRest.first({ campaign }, here, site) : undefined);
    return into.continuance.kind === 'gilded' ? into : undefined;
  }
  // Never a way into the dark with nothing to see by (CompanyLight): said, the need beside it saying why. Somewhere
  // lit, the aim's way on into it, the way toward the town, where a light is had, is the step (a lone warrior's candle
  // burned out in the old workings: at their mouth the gold stopped, and the page led back into the dark and out of it
  // five times over). None known there: said, and nothing gold.
  static unseeing(c: AimCase): Answer | undefined {
    return c.stepping.length && !this.seen(c).length ? this.unlit(c) : undefined;
  }
  private static seen(c: AimCase): Candidate[] { return c.stepping.filter(x => !x.exit || !c.dark(x)); }
  private static unlit(c: AimCase): Said {
    const home = Homeward.along(c, c.cands);
    return home ? AimAnswer.gold(AimStride.besides(c.screen, home, c.acts.filter(a => !a.continues)), home, this.dark)
      : AimAnswer.stands(c.acts, this.dark, {});
  }
  static safe(c: AimCase): Answer | undefined {
    const step = this.seen(c).find(x => !AimAnswer.risky(x));
    // Never the walk's first step beside the walk: the great hall, on the way to the forecourt, was led plain too.
    const walk = step && this.walk(c, step);
    return step && AimAnswer.gold(walk ? AimStride.besides(c.screen, walk, c.acts) : c.acts, step, undefined, walk);
  }
  // As far along as a walk here goes, over ground walked before (AimStride).
  private static walk(c: AimCase, step: Candidate): Candidate | undefined {
    return AimStride.of(c.screen, c.stand.ways,
      { step, cands: c.eligible, grave: AimAnswer.grave, on: c.along, past: true });
  }
  // At a risk where nothing safe acts on it, or where the act is done to nobody (OR-11083). Never into a fight the
  // page keeps from leading into (AimKept), or only with nothing else worth doing first.
  static grave(c: AimCase): Answer | undefined {
    const risks = [...this.seen(c), ...c.eligible.filter(x => x.whys.includes('advance') && AimGold.risks(c, x))];
    const grave = AimKept.least(risks);
    return grave && (AimKept.of(c, grave) ?? AimAside.led(c.acts, AimAnswer.plain([Promotion.gild(grave)])[0]!));
  }
  static within(c: AimCase): Answer | undefined {
    const into = c.stand.within ? this.inward(c, c.lead.next[0]) : undefined;
    return into?.continuance.kind === 'gilded' ? into : undefined;
  }
  // Its way comes to a stop further on (AimStops): that said here as it was there, and what leads besides, or the way
  // to the hands it waits on there (AimInstead.past).
  static ended(c: AimCase): Said | undefined {
    const on = c.acting(c.able), at = c.at.ended ?? c.stops.ended(on) ?? (on.length ? undefined : c.stops.behind());
    return at && AimInstead.past(c, at);
  }
  // The step just tried here and not come off, where nothing led it again (a fresh try at the aim's step is led, and
  // gold: CompanyRecall.missed, OR-241): never said to be nothing that bears on the aim (cold play 5's 10, CL-33:
  // failed at the windlass, the frontier had said nothing here bore on the aim; the next try shut the gate).
  static retry(c: AimCase): Answer | undefined {
    const last = c.campaign.history.at(-1);
    const again = last?.result === 'failure' ? c.cands.find(x => !x.barred && x.command === last.action) : undefined;
    if (again && AimAgain.spent(c.campaign, c.here)) { return undefined; }
    return again && AimAnswer.stands(c.acts, `${again.label.split(' · ')[0]}: that try did not come off.`
      + ' Another may, or more hands.', {});
  }
  // Whom it is pursued toward is here, and waits for an answer to what they asked: nothing else is said to them until
  // they have it (Affordances.opened), so that answering is the aim's step, gold as the way to them was (OR-10846:
  // the gold had come to Finnan's house for word of the cloth and stopped at his door, "Nothing here bears on your
  // aim now", for he had asked what brought the company up to the woods). So with whoever sells what the aim's way
  // wants (the lead's means): asked about oil across the counter the iron spikes lay on, a prince on s2 had been told
  // that nothing there bore on the aim (OR-11640).
  static owed(c: AimCase): Answer | undefined {
    const about = Processes.of(c.campaign, Undertakings.followed(c.campaign)!).about;
    const owed = c.open.find(x => x.kind === 'talk' && x.whys.includes('answer') && !!x.subject
      && (about.has(x.subject) || c.lead.next.includes(x.subject)));
    const who = owed && CompanySenses.label(c.campaign, owed.subject!);
    return who ? AimAnswer.gold(c.acts, owed, `${who.charAt(0).toUpperCase()}${who.slice(1)} waits for your answer first.`)
      : undefined;
  }
  // Its step is in past dwellers who could end the company, and no row here is led by in to them (a band that could be
  // drawn out: Marks.dreaded): that, and never how many minutes off the place is, by which the aim's way led back here
  // from the next room as if nothing kept it.
  static held(c: AimCase): Answer | undefined {
    return c.lead.source === 'toward' && AimAside.held(c.campaign, c.lead, c.here)
      ? AimInstead.grown(c, AimInstead.said(c, c.stand.deeper)) : undefined;
  }
  // Nothing here acts on the aim's step: what stands, said. An act of its own here that is worth no other try as things
  // stand is never said to be nothing that would further it (OR-13212: at the Dowager's iron, its row for a third try
  // under the look).
  static stands(c: AimCase): Said {
    const tried = AimAgain.spent(c.campaign, c.here);
    if (!tried) { return this.nothing(c); }
    // Another aim meanwhile; with none, whatever else is here, and a way never taken.
    const said = TriedAgain.said(PlayerFrame.of(c.campaign), tried);
    const told = AimAnswer.stands(c.acts, said, { stop: { held: false, tried } });
    const other = AimMeanwhile.barred(c, told);
    return other === told ? AimMeanwhile.until(c, told) : other;
  }
  private static nothing(c: AimCase): Said {
    const { source, bar: at } = c.lead;
    if (source !== 'barred' && !at && CompanyLight.wanted(c.campaign, c.here)) { return this.unlit(c); }
    // Something can be done to the bar, but none of it is the step yet (the speaking door's words, a guess until its
    // letters are read): never "nothing here opens it".
    const tried = PlayerFrame.of(c.campaign).rows.some(r => Object.entries(r.action.bindings ?? {})
      .some(([k, v]) => k !== 'actor' && c.lead.next.includes(v)));
    // With nothing led here but the bare ways on, the way out toward the town (OR-411: in the ossuary, the crypt's
    // stair up barred and dark, the gold had gone to the crypt and back nine times, nothing marked).
    const bare = c.acts.length > 0 && c.acts.every(a => a.why === 'way'), barred = c.lead.source === 'barred';
    // What bars the way is said for the bar it is, here or from before it (AimStops.before).
    const bar: Bar | undefined = barred ? WaysOfAim.bar(c.campaign, { thing: c.lead.next[0]!, at: c.here }, tried)
      : c.stops.before() ?? (c.lead.source === 'here' ? c.lead.bar : undefined);
    const told = AimAnswer.stands(bare ? Homeward.led(c.campaign, c.at) : c.acts,
      bar && !barred ? c.stops.still(bar) : c.lead.bar ? c.stops.still(c.lead.bar)
        : AimAside.frontier(c.campaign, c.here, c.lead, tried),
      { stop: { held: false, ...bar ? { bar } : AimWaits.till(c.campaign) } });
    if (bar) { return bar.works ? told : AimMeanwhile.barred(c, told); }
    return AimMeanwhile.nowhere(c, told) ?? AimMeanwhile.until(c, told);
  }
  // Further into a site the aim is in, nothing within known to hold what it waits on: the way on into a room not been
  // to, the lead's first, is its step, gold, the frontier said beside it; a way into a fight that could end the
  // company, or the dark with nothing to see by, never (the owner's play, 3 December: in the barrow, the crown's and
  // the debt's gold had ended at the forecourt, and twenty acts went by with nothing gold; OR-7351, OR-7352. It had
  // been exploration alone, PL-23, the debt's gold walked into an empty spy-crack: the frontier still says that nothing
  // within is known to hold it).
  // next: the room its step there goes to.
  private static inward(c: AimCase, next: string | undefined): Said {
    const { unlit } = c, said = c.stand.deeper, to = new Map(c.exits);
    // Back through a room been to where that is the lead's step, whatever is beside this one (SiteRest).
    const back = !!next && CompanyRecall.of(c.campaign).been(next);
    const into = back ? [] : c.eligible.filter(x => !!x.exit && x.kind === 'way' && !to.get(x.exit)?.visited
      && x.whys.includes('deeper') && !c.dark(x) && !AimAnswer.risky(x) && !this.outward(c, c.to(x), next))
      .sort((a, b) => Number(c.to(b) === next) - Number(c.to(a) === next));
    const safe = SnareRound.safe({ eligible: c.eligible, cands: c.cands },
      { to, grave: AimAnswer.grave, next, ...unlit ? { unlit } : {} });
    const way = (safe && this.signed(c, safe, next) ? safe : into[0] ?? safe) ?? this.past(c, next)
      ?? this.onward(c, next);
    if (way) {
      const { campaign, here } = c, to = c.to(way) ?? '', past = SiteRest.across({ campaign }, here, to);
      const by = past ? undefined : SiteRest.passed({ campaign }, here, to);
      const on = AimAnswer.gold(AimAnswer.plain(c.acts), way, past ?? by ?? said, this.walk(c, way));
      return this.back(c, way) ?? (by ? AimAnswer.needed(on) : on);
    }
    // Or stood in the dark already with nothing to see by: in the haulage hall of the old workings, three rooms not
    // seen beside it, a life had been told only that the workings were still to be explored (OR-13664).
    const blind = !!next && unlit?.has(next) || CompanyLight.wanted(c.campaign, c.here);
    if (blind) { return this.unlit(c); }
    // Its row is drawn, plain, with what it risks: at the gate-hall "Down to the pipe gallery by the great pipe: your
    // aim's way, at a risk" had been said for three pages with no row to go down by (OR-12370).
    const by = AimAside.risked(c.cands, AimAnswer.grave, x => c.to(x) === next), kept = by && AimKept.of(c, by);
    if (kept) { return kept; }
    const risky = by && Guarded.risky(by.label, true);
    // Said again from elsewhere, where there is no such row, by the place and never the row.
    const risks = risky && next ? { risks: next, said: `Your aim's way goes on by ${c.stand.ways.name(next)}, at a risk.` }
      : {};
    const told = AimAnswer.stands(by ? AimAside.led(c.acts, Promotion.ledFor(by, 'deeper')).acts : c.acts, risky ?? said,
      { stop: { held: !!risky, ...risks } });
    return !risky && AimAside.held(c.campaign, c.lead) ? AimInstead.grown(c, told) : told;
  }
  // What is safely done at the snare on the lead's own way, before any other room beside this one, where the makers'
  // signs show that way: the pole in the pack, a player had been led to three dead ends and back, and only from the
  // last of them to the glyph and the switch across the way that the bronze line ran by (impatient-presser-v3-13, P77
  // to P124; OR-13637). Not among dwellers who would fall on whoever lingers (AimLead.soundest).
  private static signed(c: AimCase, safe: Candidate, next: string | undefined): boolean {
    const { campaign, here } = c;
    return !!next && c.to(safe) === next && SiteLooked.shown({ campaign }, here, next)
      && !Guarded.fallOn(campaign, here);
  }
  // The way out of the site from within it, where the lead goes on elsewhere (AimLeading.deeper). Beside a switch that
  // struck whoever went on by it, the gold had gone out to the doorway first, since that way was at no risk, and
  // straight back to push the switch in from a distance (OR-12830).
  private static outward({ campaign, here }: AimCase, to?: string, next?: string): boolean {
    return !!to && !!next && to !== next && SiteRest.door({ campaign }, here, to);
  }
  // Past whoever stands across the way to the lead's step, by craft and no fight. The gate-wheel freed and the way down
  // open, a gatehouse bear before it, "Down to the foot of the stair, slip past the gatehouse bear" had stood plain
  // under "Whitelake is still to be explored" (OR-12515).
  private static past(c: AimCase, next?: string): Candidate | undefined {
    return c.eligible.find(x => x.does === 'slip_past' && !!next && c.to(x) === next && !c.dark(x)
      && !AimAnswer.risky(x));
  }
  // Its step back through a room been to: gold as any, and why, said (SiteRest.turned).
  private static back(c: AimCase, way: Candidate): Said | undefined {
    const { campaign, here } = c, site = SiteOutsides.siteOf(EntityIndex.of(campaign.module.entities).byId, here);
    const been = CompanyRecall.of(campaign).been.bind(CompanyRecall.of(campaign));
    const why = site && been(c.to(way) ?? '') ? this.abed(c, SiteRest.way({ campaign }, here, site)?.filter(been) ?? [])
      ?? (c.lead.clears ? AimClears.said({ campaign }, here, c.lead.clears) : SiteRest.turned({ campaign }, here, site))
      : undefined;
    if (typeof why === 'object') { return why; }
    return why ? AimAnswer.needed(AimAnswer.gold(AimAnswer.plain(c.acts), way, why, this.walk(c, way))) : undefined;
  }
  // With a level earned, and a room it goes back through one where the aim would wait and the bed be led to: that said
  // here, the way to the bed gold from here. A level won in the adit, the gold had gone on to the crossing for the old
  // stope, and the crossing, the haulage way's dwellers past it, had led straight back toward a bed (OR-12922).
  private static abed(c: AimCase, through: readonly string[]): Said | undefined {
    const { campaign } = c;
    if (!CompanyLodging.earned(campaign)) { return undefined; }
    for (const id of through) {
      const waits = AimAside.of(campaign, { place: { id } }, !!AimAside.helped(campaign, { here: id }));
      const told = waits && AimInstead.past(c, { said: waits.said, hands: 'more' });
      if (told?.continuance.kind === 'gilded') { return told; }
    }
    return undefined;
  }
  // With no room not been to a step from here but one past a danger (the robbers' camp past its glyph), the way back
  // through rooms been to toward one not been to by the ways the company knows (come back into the forecourt, the
  // passage on toward the recesses not yet seen).
  private static onward(c: AimCase, next?: string): Candidate | undefined {
    const { campaign, here } = c, byId = EntityIndex.of(campaign.module.entities).byId;
    const recall = CompanyRecall.of(campaign), site = SiteOutsides.siteOf(byId, here);
    if (!site) { return undefined; }
    const ways = c.eligible.filter(x => !c.dark(x));
    const grave = new Set(ways.filter(x => x.exit && AimAnswer.risky(x)).map(x => c.to(x)));
    // Nor by a way shut to the company or held by a band across it, whose turn is after every other room (SiteRest):
    // the groom before the way down, a hall's one room left at a risk, the gold went to his door and back (OR-13730).
    // The nearest such room by the known ways from here, so that each step comes nearer it; never back the way the
    // company came, which had led to and fro between the forecourt and the long passage (each nearer a room the other
    // saw past a danger).
    // The lead's own step back through a room been to, where it reads the rest of the site (SiteRest).
    const led = next && recall.been(next) ? next : undefined;
    // Never toward one that reading passes by (Guarded.dreaded): the forecourt had led on to the long passage for the
    // cross-chamber past it, and the passage back for the robbers' camp (s7's commoner, round four times). Nor toward
    // one whose fight its own row would ask of again (Guarded.dreading): from beside the shaft bottom s4's warrior was
    // led to the winze's foot for the ore bin, whose row asked there, and back for the shaft's (25 December).
    // Nor by a way through such a room, or over a snare that would fell the company (Stranded.shuns): from the crossing
    // of an adit, the spring its one room left, a warrior was led round by the old stope toward stores past a hall of
    // goblins beyond him, and from the stope straight back.
    const legs = led ? [] : KnownWays.way(campaign, here, id => !recall.been(id) && !grave.has(id)
      && !this.outward(c, id, next) && SiteOutsides.siteOf(byId, id) === site && !Guarded.refused(campaign, id),
    { able: true })?.legs ?? [];
    const shut = legs.some(l => SiteRest.kept({ campaign }, l))
      || Stranded.shuns(campaign, [here, ...legs.map(l => l.to)]);
    const first = led ?? (shut ? undefined : legs[0]?.to);
    if (first === undefined || (first === recall.came && this.round(c, !!led))) { return undefined; }
    return ways.find(x => x.kind === 'way' && !!x.exit && c.to(x) === first && !AimAnswer.risky(x));
  }
  // Whether a step back the way the company came is a round. Not where it is the only way there is (the robbers' camp,
  // a dead end), nor is the lead's own step (led), the rest of the site the same from wherever in it the company
  // stands. But from the room the aim names every other leads back (a cross on a map at the stones, and the woods
  // about them), a dead end too: out of the pinfold and into it three times over (gold-rounds, life 0).
  private static round(c: AimCase, led: boolean): boolean {
    const only = c.screen.exits.filter(e => !e.blocked).length === 1, aim = Undertakings.followed(c.campaign);
    return !!(aim && Processes.of(c.campaign, aim).about.has(c.here)) || !(only || led);
  }
}
