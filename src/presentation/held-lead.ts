import type { CampaignView } from '../campaign-view';
import { EntityIndex, type Operator } from 'kyr-lang';
import { AimAdvances } from './aim-advances';
import { AimAnswer } from './aim-answer';
import { AimAside } from './aim-aside';
import type { Continuance } from './aim-answer';
import { AimLeading } from './aim-lead';
import { AimPlaced } from './aim-placed';
import type { Promoted } from './glance-types';
import type { Screen } from './screen-types';
import type { Candidate } from './promotion';
import { HeldActs, type Held } from './held-acts';
import { Homecoming } from './homecoming';
import { KnownWays } from './known-ways';
import { LedAgain } from './led-again'; import { LedUnchosen } from './led-unchosen';
import { PlaceShelter } from '../place-shelter';
import { Processes } from '../process';
import { SiteOutsides } from './site-outsides';
import { SiteRest } from './site-rest';
import { Stories } from './stories';
import { VisitedPlaces } from './visited-places'; import { WaysOfAim } from './ways-of-aim';
import { Passages } from './passages'; import { PlayerView } from './player-view'; import { PlayerFrame } from './player-frame';
import { RegionIds } from '../region-ids'; import { StoryAct } from './story-act';
import { Undertakings } from './undertakings';

// How the aim followed goes on from here, and whether one of the company is down.
type Waiting = { s: { down?: boolean }; continuance?: Continuance | undefined };
// What the page leads with, and what it might.
interface Led { acts: Promoted[]; cands: Candidate[] }
// An aim held, as far as which is offered first is read of it.
interface AnAim { id: string; own?: true; unasked?: true; places?: string[] }
// An act that is an aim's step, and the question or deed it is that for.
interface Talk { act: Candidate | Promoted; lead: string }
type Aims = NonNullable<Screen['aims']>;
type Stepping = Pick<Candidate, 'command' | 'for' | 'subject' | 'does'> & { inside?: { command: string }[] };
// The aim to follow (HeldActs.follow), held and nothing followed, whose next step is an act offered here: that act
// takes the aim up (OR-466). On the green, "Ask Owain how many head came down" had stood twice, the aim to follow (a
// decision) beside the question in Owain's talk (an act), and a player could not tell them apart. One row, one act:
// the act is drawn in the aim's words, and the session takes up the aim when it is done (PlaySession.perform), by this
// one reading. Worked out without following the aim: what moves it on (AimAdvances, for that aim), among the choices.
// Only where the aim is said in that act's own words, as the two rows were: an aim said otherwise ("The cart is in the
// ditch") is no name for heaving it out, and the aim and the act stay two rows.
export class HeldLead {
  static of(campaign: CampaignView, aim: string, said: string): string | undefined {
    const held = Undertakings.held(campaign), def = held.find(o => o.id === aim);
    if (!def || Undertakings.followed(campaign, held)) { return undefined; }
    const rows = PlayerFrame.of(campaign).rows, moving = AimAdvances.of(campaign, rows, def);
    const lead = rows.find(r => moving.has(r.choice.id));
    return lead && this.says(lead.choice.name, said) ? lead.choice.id : undefined;
  }
  // The aim offered to be taken up (HeldActs.follow), none followed: never one beyond the company as it stands
  // (AimAside.stands), which taken up had said no more than that nothing of it was open; the next held is. Nor one that
  // leads nowhere at all (nowhere): the Rì's commission found on the green, its dragon in a country not yet drawn,
  // "Resolve to slay Hrasc" was the page's first row, and taken up said only that nothing there bore on it. The life's
  // own errand is offered whatever stands in its way, and any is still in the Notes, to be followed there.
  // But for a way the page has said is held by more than the company can take, and is still (halts): that errand too
  // comes after any that can be gone on with. S0's warrior, the heifer's fine paid and Finnan's work not yet asked for,
  // was offered his sister first of all, resolved on her, and was told of the king's hall again (28 December, DR-510).
  static pull(campaign: CampaignView, screen: Screen): Promoted | undefined {
    const aims = screen.aims ?? [], act = StoryAct.of(PlayerFrame.of(campaign), aims);
    const aim = aims.find(a => a.id === act?.aim) ?? this.first(campaign, screen.place.id,
      StoryAct.others(PlayerFrame.of(campaign), screen, aims), left => HeldActs.follow({ ...screen, aims: left })?.aim);
    return aim && HeldActs.follow({ ...screen, aims: [aim] });
  }
  // The first to be offered (foremost); but one of elsewhere, in an adventure come to with others set aside for it,
  // after the last of those with a way on from here (Pursuit.resume, within): a job at home, turned from for the way
  // into the Strewnfield, had been offered on no page there once that was come to (OR-13722).
  private static first<A extends AnAim>(campaign: CampaignView, here: string,
    all: A[], pick: (left: A[]) => string | undefined): A | undefined {
    const aims = this.still(campaign, here, all), aim = this.foremost(campaign, here, aims, pick);
    if (!aim) { return undefined; }
    if (!campaign.setAside.length || this.story(aim.id) === RegionIds.inside(here)) {
      return this.afresh(campaign, here, aims, aim);
    }
    const aside = campaign.setAside.toReversed().flatMap(id => aims.find(a => a.id === id) ?? []);
    return this.afresh(campaign, here, aims, aside.find(a => this.ready(campaign, here, a)) ?? aim);
  }
  // Home in a town, one that leads elsewhere before the one that leads back to where the company has just been
  // (Homecoming): in this country, or no more than a day there and home. The life's own errand gives way to it too, as
  // it does where it halts (pull), until the company has been out and home again.
  private static afresh<A extends AnAim>(campaign: CampaignView, here: string, aims: A[], aim: A): A {
    const from = Homecoming.from(campaign, here);
    if (!Homecoming.back(campaign, from, aim)) { return aim; }
    const left = this.near(campaign, here, aims).filter(a => a !== aim && !Homecoming.back(campaign, from, a)
      && this.ready(campaign, here, a) && !this.atRisk(campaign, here, a.id, true));
    return left.find(a => !this.away(campaign, here, a.id) || Homecoming.within(campaign, here, a.id)) ?? aim;
  }
  // Whether one can be gone on with from here, as far as the company knows.
  private static ready(campaign: CampaignView, here: string, a: { id: string; own?: true }): boolean {
    return !this.stands(campaign, here, a.id) && !this.nowhere(campaign, here, a.id)
      && !this.halts(campaign, here, a.id) && !this.lost(campaign, here, a);
  }
  // The adventure or the country an aim is of: that it leads into, where it does.
  private static story(id: string): string {
    return RegionIds.leadTo(id) ?? RegionIds.onward(id) ?? Undertakings.story(id);
  }
  // The first aim picked that stands open to the company here, or is its own errand; of those picked alike, one that
  // leads out of where it is after the rest. One that halts, if no other known to lead somewhere does not.
  private static foremost<A extends AnAim>(campaign: CampaignView, here: string,
    aims: A[], pick: (left: A[]) => string | undefined): A | undefined {
    // None to be offered now (one followed, the company engaged or in the dark): none is led, to be sorted for nothing.
    if (pick(aims) === undefined) { return undefined; }
    for (let left = this.near(campaign, here, aims), waits: A | undefined; ;) {
      const id = pick(left), aim = left.find(a => a.id === id);
      if (!aim) { return waits; }
      if (aim.own || !(this.stands(campaign, here, aim.id) || this.nowhere(campaign, here, aim.id))) {
        if (!this.halts(campaign, here, aim.id) && !(waits && this.lost(campaign, here, aim))) { return aim; }
        waits ??= aim;
      }
      left = left.filter(a => a !== aim);
    }
  }
  // Those to be offered still: not a trouble of the country the company was only told of unasked, once it has gone on
  // from where the row to take it up stood, while it has any other aim (DR-541); and once more, told of it again
  // (OR-14075). Called to from a door about a green
  // lamp, a company with a sister to find had "Resolve to go out to Randal about the green lamp" in every room for
  // fifty presses, down to the stair she was lost beyond (impatient-presser-v3-14, P88 to P158; OR-13688).
  private static still<A extends { id: string; unasked?: true }>(campaign: CampaignView, here: string, aims: A[]): A[] {
    const left = aims.filter(a => !this.passed(campaign, here, a));
    return left.length ? left : aims;
  }
  private static passed(campaign: CampaignView, here: string, a: { id: string; unasked?: true }): boolean {
    if (!a.unasked || campaign.setAside.includes(a.id)) { return false; }
    const aim = campaign.module.objectives?.find(o => o.id === a.id);
    return LedUnchosen.goneBy(campaign, here, a.id, aim ? Processes.unsought(campaign, aim) : []);
  }
  private static halts(campaign: CampaignView, here: string, id: string): boolean {
    return !!WaysOfAim.halt(Undertakings.as(campaign, id), here);
  }
  // About nobody and nothing but the company and what is to be known, led to nothing else from here, and with no row
  // here that moves it on.
  private static nowhere(campaign: CampaignView, here: string, id: string): boolean {
    const as = Undertakings.as(campaign, id), def = Undertakings.followed(as);
    const named = [...def ? Processes.of(as, def).about : [here]].filter(n => !this.bare(campaign, n));
    const next = AimLeading.at(as, { place: { id: here } })?.next ?? [];
    return !named.length && next.every(n => n === here || this.bare(campaign, n))
      && !AimAdvances.of(as, PlayerFrame.of(campaign).rows).size;
  }
  private static bare(campaign: CampaignView, id: string): boolean {
    return id === campaign.playerActor || campaign.readout.partyIds.includes(id)
      || EntityIndex.of(campaign.module.entities).byId.get(id)?.type === 'fact';
  }
  private static stands(campaign: CampaignView, here: string, id: string): boolean {
    const as = Undertakings.as(campaign, id);
    return !!AimAside.stands(as, AimLeading.stand(as, { place: { id: here } }));
  }
  // Another aim held, to be taken up in place of the one followed where that one waits: nothing the company can do here
  // or go to from here moves it on (the frontier, said), and the other has a step it can take now. The one waiting is
  // set aside, and gone back to when the other is done (Pursuit.follow, resume). While any aim was followed no other
  // was offered, so that a thief who followed the barrow's crown past his strength was told for two hundred moves that
  // nothing more of it was open to him, the way to the Lull told and held all the while, and then was led nothing
  // (OR-8125). Never while one of the company is down, whose care comes first.
  // With nothing else led here at all, one set aside for it too, and whatever step the aim followed may have where the
  // page last said it goes no further (AimStops): the Lull seen out, its bridge to be mended on a working day, a monk
  // stood in a parlour with no row led, the word to be brought home from the barrow set aside for the bridge.
  private static other(campaign: CampaignView, screen: Screen, at: Waiting & { acts: Promoted[] }):
    Promoted | undefined {
    // Nor where it may be ended here one way or another, which is no waiting (OR-11112).
    const followed = screen.aims?.find(a => a.followed), waits = at.continuance?.kind === 'frontier' && !at.s.down
      && !AimAnswer.open(at.continuance.said);
    const none = !at.acts.length;
    return !followed || !waits || (!none && this.open(campaign, screen, followed.id)) ? undefined
      : this.instead(campaign, screen, none);
  }
  // The company's other work, in a town, beside the way on that the aim it follows is led by, and never in its place:
  // of the others with a step here or a way out from here, the first that does not go where that one goes, and has not
  // stood here unchosen as long as a row may. S0's cleric held six at two homecomings, with a row for none, and went
  // down again each time (OR-13903). Nor one just put by here for the one followed (raised). Not while the company is
  // hurt or wants anything first (need), which is the page's.
  private static besides(campaign: CampaignView, screen: Screen, at: Waiting & Led): Promoted | undefined {
    const followed = screen.aims?.find(a => a.followed), here = screen.place.id;
    const on = at.acts.some(a => a.continues && !!HeldActs.to(a)) && !at.s.down && !at.continuance?.need;
    if (!followed || !on || at.continuance?.kind === 'frontier'
      || !Homecoming.streets(campaign, here)
      || PlaceShelter.of(campaign, here) === 'underground') { return undefined; }
    const to = new Set(Homecoming.goes(campaign, followed)), town = Homecoming.area(campaign, here);
    if (town) { to.delete(town); }
    const others = this.others(campaign, screen).filter(a => !this.passed(campaign, here, a)
      && !LedUnchosen.putBy(campaign, a.id));
    for (const a of this.near(campaign, here, others)) {
      const row = this.atRisk(campaign, here, a.id, true) || this.along(campaign, to, a, followed) ? undefined
        : this.taking(campaign, screen, a.id);
      const talk = row && !LedUnchosen.stood(campaign, here, row) ? this.asked(campaign, a.id, at) : 'passed';
      if (talk !== 'passed') {
        return talk === 'led' ? undefined : { ...talk ? this.into(campaign, row!, talk, screen) : row!, weighs: true };
      }
    }
    return undefined;
  }
  // Whether an aim goes where the one followed goes (to: the sites and towns of it). A trouble of the country just told
  // of is somewhere of its own, though one wood holds them both: with her errand under the fallen stones, s0's cleric
  // had a row for the far cloth and the draught, and never for the hut by the lake (OR-14165).
  private static along(campaign: CampaignView, to: ReadonlySet<string>, aim: Aims[number], followed: Aims[number]):
    boolean {
    return aim.near === 'told' ? !!aim.places?.[0] && !!followed.places?.includes(aim.places[0])
      : Homecoming.back(campaign, to, aim);
  }
  // Where an aim's step is a question for somebody here, the talk with them, which is its row: led already, or to be
  // led; or gone from with it unasked as often as it may be (LedUnchosen), when it has given its place. "Talk to Mik"
  // and "Resolve to ask Mik about the rats" had been two rows of one page.
  private static asked(campaign: CampaignView, aim: string, { acts, cands }: Led): Talk | 'led' | 'passed' | undefined {
    const { rows } = PlayerFrame.of(campaign), def = Undertakings.held(campaign).find(o => o.id === aim);
    const moving = AimAdvances.of(campaign, rows, def);
    const { choice, action } = rows.find(r => moving.has(r.choice.id) && r.action.speaker) ?? {};
    if (!choice || !action) { return undefined; }
    if (acts.some(a => this.steps(a, choice.id, action.speaker))) { return 'led'; }
    const act = cands.find(c => !c.passed && !c.barred && this.steps(c, choice.id, action.speaker));
    return act ? { act, lead: choice.id } : 'passed';
  }
  // Where the one followed goes nowhere at all that the company knows of: any of the others with a step to take now,
  // one set aside for it too; else one that goes somewhere, whatever it wants first, which leads to the hands or the
  // seasoning it wants (AimMeanwhile). The dragon's aim followed to the march-stone and no further to go for it, a1's
  // warrior bowled at skittles for twenty pages, the vault under the first town still wanting a fourth (OR-12237).
  // on: whether the page leads on besides, to somewhere not yet seen: then none left at a risk (instead), nor one that
  // waits in another country: from Meggy's kitchen, sorrel in hand for her pot, fowigono's warrior had been turned back
  // to a dragon beyond him, five hours off, and that page led nowhere (OR-12375).
  static elsewhere(campaign: CampaignView, screen: Screen, on = false): Promoted | undefined {
    const open = this.instead(campaign, screen, true, on), here = screen.place.id;
    if (open) { return open; }
    const aim = this.near(campaign, here, this.others(campaign, screen)).find(a => !this.lost(campaign, here, a)
      && !(on && (this.atRisk(campaign, here, a.id, true)
        || (this.away(campaign, here, a.id) && this.stands(campaign, here, a.id))))
      && !!AimLeading.at(Undertakings.as(campaign, a.id), screen)?.next.length);
    return aim && HeldActs.follow({ ...screen, aims: [aim] });
  }
  // The first of the others held that has a step to take now, as the row that takes it up: one of this town or its
  // country before any that leads out of it (away). A company told at the barrow that it wanted more hands had been
  // sent first of all to ask after the Lull, a day and a world off (OR-11544).
  static instead(campaign: CampaignView, screen: Screen, any = false, safe = !any): Promoted | undefined {
    // Never one set aside for the aim that waits now: the spiders' nest to be burnt, with nothing to burn it, and the
    // finding of one's feet had been taken up in turn, from the brood-chamber to the green and back, for thirty acts.
    const aside = new Set(any ? [] : campaign.following?.aside);
    const others = this.nearest(campaign, this.others(campaign, screen).filter(a => !aside.has(a.id)));
    // Nor, while anything else is led here, one with all that is left of its site past a fight the company could fall
    // in: taken up in the Haddle country, two hours off, the reading-glass under the fell led fowigono's warrior back
    // to the stair he had been turned from, and there to nothing (OR-12375).
    const here = screen.place.id, aim = this.near(campaign, here, others).find(a => this.open(campaign, screen, a.id)
      && !this.shutIn(campaign, here, a.id) && !(safe && this.atRisk(campaign, here, a.id, true)));
    return this.raised(campaign, screen) ?? (aim && HeldActs.follow({ ...screen, aims: [aim] }));
  }
  // One that whoever is here has spoken of (Undertakings.raised), with a step to take now: offered while the company
  // stays, whatever else it follows, and before any other. It is said to somebody who waits for it, as an answer is, so
  // it ranks among the marked, and is drawn plain (weighs).
  // Never one just put by here for the one followed, nothing done between: called to from the forge, with word for the
  // smith already her aim, s4's mage was offered to hear him, then to tell him, then to hear him, five pages of the
  // green, the way to him in gold beneath (OR-13852).
  private static raised(campaign: CampaignView, screen: Screen): Promoted | undefined {
    const by = Undertakings.raised(campaign), aim = !by.size ? undefined
      : this.others(campaign, screen).find(a => by.has(a.id) && !LedUnchosen.putBy(campaign, a.id)
        && this.open(campaign, screen, a.id));
    const row = aim && HeldActs.follow({ ...screen, aims: [aim] });
    return row && { ...row, weighs: true };
  }
  // Those held besides the one followed; never one taken up here, shown to go no further, and passed over for another
  // with nothing happened since (OR-12420). The gate of a keep shut for the night, kite's cleric was offered in
  // its chapel to resolve on a strongroom in one country, then on a castle in another, then on the strongroom again.
  private static others(campaign: CampaignView, { aims = [], place }: Screen): Aims {
    const led = LedAgain.of(campaign);
    return aims.filter(a => !a.followed && !led.ended(place.id, a.id));
  }
  // Whether it goes to someone the company knows no place of, from inside a site that the aim that waits leads out of
  // too: what stands on the way out is on the way to them. Colin Brook on her shoulder and the gate-fishers over the
  // stair, fowigono's thief was led to ask after spices at a store in the town, and his rescue set aside (OR-12189).
  private static shutIn(campaign: CampaignView, here: string, id: string): boolean {
    const { byId } = EntityIndex.of(campaign.module.entities), site = SiteOutsides.siteOf(byId, here);
    const out = site && !AimAside.whither(Undertakings.as(campaign, id)) ? AimAside.whither(campaign) : undefined;
    return !!out && SiteOutsides.siteOf(byId, out) !== site;
  }
  // The others by how far each lies from the site of the aim that waits, from where the company first came into it, by
  // the ways it knows, the nearest first: by it the company comes to what is about that place, another way in or
  // whoever stands there. Rolen hired and the goblins under the air shaft still too many for two, s4's thief had been
  // sent across the fields for a heifer's fine and on to another country, the fallen stones a step from the shaft in
  // his Notes, the workings' other way in under them and one there who would have come along (OR-11676). As they are
  // held where no way is known, or the site has not been gone into; so too one in that very site, which is no way round
  // what keeps the company out of it: s0's cleric, the robbers of the barrow beyond him, had been sent down it again.
  private static nearest<A extends { id: string }>(campaign: CampaignView, others: A[]): A[] {
    const { byId } = EntityIndex.of(campaign.module.entities), to = AimAside.whither(campaign);
    const site = to && SiteOutsides.siteOf(byId, to), been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    const from = site && [...been].find(id => SiteOutsides.siteOf(byId, id) === site);
    if (!from || others.length < 2) { return others; }
    const far = new Map(others.map(a => {
      const at = AimAside.whither(Undertakings.as(campaign, a.id));
      return [a, !at || SiteOutsides.siteOf(byId, at) === site ? Infinity
        : KnownWays.way(campaign, from, id => KnownWays.within(byId, id, at), { able: true })?.minutes ?? Infinity];
    }));
    return others.toSorted((a, b) => far.get(a) === far.get(b) ? 0 : far.get(a)! - far.get(b)!);
  }
  // Those that keep to where the company is, before any that leads out of it; and last, one to a room not yet seen
  // where all that is left of its site lies past a fight the company could fall in: s7's mage, the errand of the barrow
  // done, had been led straight back down it for its bottom, the hound and the robbers' captain in the way, and stood
  // there for fifty of sixty pages, a word to another country held all the while (OR-11676). And after them
  // all, one to somewhere no way is known to (lost).
  private static near<A extends AnAim>(campaign: CampaignView, here: string, aims: A[]): A[] {
    if (aims.length < 2) { return aims; }
    const lost = aims.filter(a => this.lost(campaign, here, a));
    const known = aims.filter(a => !lost.includes(a));
    const last = new Set(known.length > 1 ? known.filter(a => this.atRisk(campaign, here, a.id)) : []);
    const away = new Set(known.length > 1 ? known.filter(a => !last.has(a) && this.away(campaign, here, a.id)) : []);
    // Home from somewhere, one that leads back there after the others of this country (Homecoming).
    const from = Homecoming.from(campaign, here), left = known.filter(a => !away.has(a) && !last.has(a));
    const back = new Set(left.length > 1 ? left.filter(a => Homecoming.back(campaign, from, a)) : []);
    return [...left.filter(a => !back.has(a)), ...back, ...away, ...last, ...lost];
  }
  // Whether an aim held goes to a place no way the company knows comes to, nor any it was told of leads toward: the
  // page can say no more of it than that. The host at Porthalen heard out, his tale of a strongroom drowned under the
  // town had been taken up before Redkeep, whose road he had just told, and held to for two hundred acts, no other aim
  // offered in its place (OR-11927). Never the life's own errand, offered whatever stands in its way.
  private static lost(campaign: CampaignView, here: string, { id, own }: { id: string; own?: true }): boolean {
    const to = own ? undefined : AimAside.whither(Undertakings.as(campaign, id));
    return !!to && AimLeading.unknown(campaign, here, to) && !AimLeading.told(campaign, here, [to]).length;
  }
  // alone: past what it could fall in, and not what is beyond it, which leads to the hands it wants.
  private static atRisk(campaign: CampaignView, here: string, id: string, alone = false): boolean {
    const to = AimAside.whither(Undertakings.as(campaign, id)), { byId } = EntityIndex.of(campaign.module.entities);
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    const site = to && !been.has(to) && SiteOutsides.siteOf(byId, to);
    return !!site && (SiteRest.risked({ campaign }, here, site)
      || (!alone && SiteRest.dreaded({ campaign }, here, site)));
  }
  // Whether the row to take up an aim would say no more than whom or what it is about ("Resolve to see about
  // Patience"), with nobody and nothing of it here and no word of it from whoever is: it waits under More. Word of the
  // Lapwing brought to Ebba, that row had been the first of every page after it, from the quay to the gallery, about a
  // bear nobody there had named (OR-14399). Never the life's own errand, nor where every way from here is barred.
  static apart(campaign: CampaignView, screen: Screen, pull: Promoted): boolean {
    const aim = pull.choice.startsWith('follow:') && screen.aims?.find(a => a.id === pull.aim);
    return !!aim && !aim.own && !aim.near && !pull.weighs && !HeldActs.said(screen, aim) && !HeldActs.confined(screen)
      && !Undertakings.raised(campaign).has(aim.id)
      && !this.herein(campaign, screen, aim.id, [...screen.people, ...screen.things]);
  }
  // Whether an aim is about this place, or whoever or whatever is in it.
  private static herein(campaign: CampaignView, screen: Screen, aim: string, all: readonly { id: string }[]): boolean {
    const def = Undertakings.held(campaign).find(o => o.id === aim);
    const about = def ? [...Processes.of(campaign, def).about] : [];
    return about.some(id => id === screen.place.id || all.some(x => x.id === id));
  }
  // Whether the row to take up an aim waits for a danger where the company stands (somebody here it reckons a fight
  // with): the company settles what is in front of it first, as it does once they come at it (HeldActs.follow). It is
  // offered a step away, and is held in the Notes all the while; an aim about this place or whoever is in it is
  // offered here, and one that whoever is here has just spoken of (raised). Before the grave-robbers, among five ways
  // of meeting them, a page had asked whether to go out to Magot about a heifer (OR-12935).
  static fronted(campaign: CampaignView, screen: Screen, pull: Promoted): boolean {
    const all = [...screen.people, ...screen.things];
    if (pull.weighs || !all.some(x => !!x.reckoning && !x.companion && !x.state)) { return false; }
    return !this.herein(campaign, screen, pull.aim ?? '', all);
  }
  // Whether an aim held leads out of where the company is: into an adventure, or out of the one it is in, or over the
  // edge of the hex.
  private static away(campaign: CampaignView, here: string, id: string): boolean {
    const story = RegionIds.leadTo(id) ?? RegionIds.onward(id) ?? Stories.of(campaign, id)?.id;
    const to = AimAside.whither(Undertakings.as(campaign, id));
    return story !== Stories.at(campaign, here) || (!!to && Passages.leaves(campaign.module, here, [to]));
  }
  // The row that takes up one aim held, not followed, that has a step to take now.
  static taking(campaign: CampaignView, screen: Screen, id: string): Promoted | undefined {
    const aim = (screen.aims ?? []).find(a => a.id === id && !a.followed);
    return aim && this.open(campaign, screen, id) ? HeldActs.follow({ ...screen, aims: [aim] }) : undefined;
  }
  // Whether an aim held, were it followed, has a step the company can take now: somewhere to go or something to do,
  // and nothing beyond it in the way.
  private static open(campaign: CampaignView, screen: Screen, id: string): boolean {
    const as = Undertakings.as(campaign, id), lead = AimLeading.at(as, screen), here = screen.place.id;
    const aim = screen.aims?.find(a => a.id === id) ?? { id };
    if (!lead?.next.length || this.stands(campaign, here, id) || this.lost(campaign, here, aim)
      || this.shut(campaign, screen, id)) { return false; }
    const rows = PlayerFrame.of(campaign).rows;
    return !['here', 'beyond', 'deeper'].includes(lead.source) || AimAdvances.of(as, rows).size > 0
      || AimAdvances.forked(as, rows);
  }
  // Whether every way known to where an aim goes is shut now, by its hour or by what stands in it, and nothing here
  // waits that out: taken up, it had said no more than so (OR-12420: "The gate is shut for the night"). Not where
  // what shuts it stands here and is to be worked at: Saint Arda's three behind the iron screen of the nave, the
  // company before it had been sent five hours off to a supper (OR-12375).
  private static shut(campaign: CampaignView, { place: { id: here }, exits }: Screen, id: string): boolean {
    const def = Undertakings.held(campaign).find(o => o.id === id), { byId } = EntityIndex.of(campaign.module.entities);
    if (!def || AimPlaced.waited(campaign, def)) { return false; }
    const about = Processes.of(campaign, def).about, tried = exits.filter(e => e.blocked && e.acts.length)
      .map(e => e.destination.id);
    return !KnownWays.way(campaign, here, at => [...about].some(to => KnownWays.within(byId, at, to)), { able: true })
      && !!KnownWays.shut(campaign, here, about)
      && !tried.some(at => [...about].some(to => KnownWays.within(byId, at, to)));
  }
  // Whether a row's words say the aim's act: the same words, or those words said further, as an aim's act is cut to
  // its title (AimSaid.short). "Ask Finnan, woodwright at Oakhythe, about the old woods: …" is said "Ask Finnan", and
  // his talk "Ask Finnan about the old woods" had stood beside "Resolve to ask Finnan", two rows for one intention
  // (OR-8069). Only the row that moves the aim on is asked (AimAdvances), never another of his.
  static says(name: string, said: string): boolean {
    return name === said || name.startsWith(`${said} `);
  }
  // The aim the command (a choice's id) takes up, where it is the step of the aim to follow, as the glance drew it.
  // The screen's aims are read only where the command moves some aim held on: most acts move none.
  // A way is no aim's step (AimAdvances leads no way) but as the page shown had it (HeldWay), so a leg of a journey
  // asks no rows of the frame here.
  static taken(campaign: CampaignView, command: string, action?: Operator): string | undefined {
    const shown = LedUnchosen.remembered(campaign)?.way, way = shown?.command === command ? shown.aim : undefined;
    if (!way && action?.movement) { return undefined; }
    const held = Undertakings.held(campaign);
    if (Undertakings.followed(campaign, held)) { return undefined; }
    if (way) { return held.find(o => o.id === way)?.id; }
    if (!held.some(o => AimAdvances.of(campaign, this.own(campaign, command), o).has(command))) { return undefined; }
    const view = PlayerView.observe(campaign);
    const here = view.location?.id ?? '', aims = Undertakings.shown(campaign, view.objectives ?? [], here).aims ?? [];
    const act = StoryAct.of(PlayerFrame.of(campaign), aims), map = view.map.places;
    if (act) { return act.lead === command ? act.aim : undefined; }
    const others = StoryAct.others(PlayerFrame.of(campaign), { map, place: { id: here } }, aims);
    const pull = this.first(campaign, here, others, left => HeldActs.pull(left)?.id);
    const said = pull && (HeldActs.said({ map }, pull) ?? HeldActs.taking);
    return pull && said && this.of(campaign, pull.id, said) === command ? pull.id : undefined;
  }
  // The command's own row, where its schema says which (a journey's leg, its way: PlayerView.only), else every row:
  // whether a row moves an aim on is read of that row alone (AimAdvances.of), so the frame is not built to ask it of
  // one act a leg told by its receipt never shows (OR-1361).
  private static own(campaign: CampaignView, command: string) {
    const schema = /^([a-z0-9_]+)\(/.exec(command)?.[1];
    return schema && schema !== 'ask' && campaign.module.actions.some(a => a.id === schema)
      ? PlayerView.only(campaign, new Set([schema])).filter(r => r.choice.id === command)
      : PlayerFrame.of(campaign).rows;
  }
  // The aim to follow folded into the act that is its step, where that act is led with or is one of the place's (a
  // talk the four fill in, Offers.scene): the act keeps its doing, and is placed, said, marked and noted as the aim to
  // follow was. A talk is its step where the step is a question put to whoever it is with.
  // Matched by the aim's act as AimSaid reads it (HeldActs.saidOf), the row itself saying it as a decision.
  // Where the aim followed waits, another held, always as a decision of its own (other).
  static fold(campaign: CampaignView, at: Waiting & Led, screen: Screen): Held {
    const raised = this.raised(campaign, screen), led = at.acts.some(a => a.choice === raised?.choice);
    const first = this.pull(campaign, screen);
    const other = (led ? undefined : raised) ?? first ?? this.other(campaign, screen, at);
    const next = other ? undefined : this.besides(campaign, screen, at), pull = other ?? next;
    const story = Stories.at(campaign, screen.place.id), of = pull?.aim && Undertakings.story(pull.aim);
    // So too at an open story of the country's own (Processes.troubles): come out to somebody about their trouble, a
    // life had been led off from their door to the town's next errand, and nobody spoken to (OR-11113).
    // Asked only where it could put one row before another: they are worked out of every rule there is.
    const open = pull || HeldActs.led(at.acts).length ? Processes.troubles(campaign, screen.place.id, story).places
      : new Set<string>();
    const acts = story ? HeldActs.within(at.acts, to => Stories.at(campaign, to) === story)
      : open.size ? HeldActs.within(at.acts, to => open.has(to)) : at.acts;
    const elsewhere = story ? !!of && of !== story
      : !!open.size && !!pull && screen.aims?.find(a => a.id === pull.aim)?.near !== 'here';
    const before = elsewhere ? HeldActs.bare : first ? undefined : HeldActs.idle;
    // Nor is one that leads out of here set before what whoever the company is talking with has still to tell: at
    // Porthalen the host's second answer named Redkeep, two days off, and taking that up had led every page after it,
    // the town's own troubles, his next three answers, never asked for (OR-11922).
    const heard = !!first?.aim && this.away(campaign, screen.place.id, first.aim);
    return { ...this.folded(campaign, { ...at, acts }, screen, pull),
      ...next ? { next: true } : before ? { before } : {},
      ...heard ? { heard } : {} };
  }
  private static folded(campaign: CampaignView, at: { acts: Promoted[]; cands: Candidate[] }, screen: Screen,
    pull?: Promoted): Held {
    const said = HeldActs.saidOf(screen, pull?.aim);
    const its = pull && StoryAct.of(PlayerFrame.of(campaign), screen.aims ?? []);
    const lead = its && its.aim === pull?.aim ? its.lead
      : pull?.aim && said && HeldLead.of(campaign, pull.aim, said);
    if (!pull || !lead) { return { acts: at.acts, ...pull ? { pull } : {} }; }
    const speaker = PlayerFrame.of(campaign).row(lead)?.action.speaker;
    // A talk led already may not say that it is one (Promoted), and is known by its choice.
    const act = at.acts.find(a => this.steps(a, lead, speaker))
      ?? at.cands.find(c => !c.barred && this.steps(c, lead, speaker));
    if (!act) { return { acts: at.acts, pull }; }
    return { acts: at.acts.filter(a => a.choice !== act.choice),
      pull: this.into(campaign, pull, { act, lead }, screen) };
  }
  // The row to take an aim up, as the act that is its step.
  private static into(campaign: CampaignView, pull: Promoted, { act, lead }: Talk, screen: Screen): Promoted {
    return { ...pull, choice: act.choice, ...act.command ? { command: act.command } : {},
      ...act.subject ? { subject: act.subject } : {}, ...act.unmet ? { unmet: true as const } : {},
      ...'inside' in act && act.inside ? { inside: act.inside } : {}, marks: act.marks,
      // A talk that is the step keeps its own words, the question it is led for what it is called (Doable.row), as
      // any talk led for a question is: drawn in the aim's words it had been "Ask Owain how many head came down" in
      // the engine's rows and "Talk to your cousin" on his likeness and in the lens (offer-parity, 25 November).
      // The step itself, done, is the deed the aim bids, and is said by it ("Ask Owain how many head came down").
      // Said by the step's own words where they say the aim further ("Ask Finnan about the old woods", "Ask Finnan").
      ...act.command === lead
        ? { label: PlayerFrame.of(campaign).row(lead)?.choice.name ?? HeldActs.saidOf(screen, pull.aim)! }
        : { for: lead, label: act.label } };
  }
  private static steps(x: Stepping, lead: string, speaker?: string): boolean {
    return x.command === lead || x.for === lead || !!x.inside?.some(i => i.command === lead)
      || (!!speaker && x.subject === speaker && x.does === 'talk_to');
  }
}
