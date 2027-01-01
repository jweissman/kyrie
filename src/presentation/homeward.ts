import { EntityIndex } from 'kyr-lang';
import type { WayInfo } from '../process';
import { AimStride } from './aim-stride';
import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { DailyNeeds } from './daily-needs';
import type { GlancePage } from './glance-page';
import type { Promoted, Why } from './glance-types';
import { Guarded } from './guarded';
import { HomeTown } from './home-town';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { Marks } from './marks';
import { Passages } from './passages';
import { Promotion, type Candidate } from './promotion';
import type { Screen } from './screen-types';
import { VisitedPlaces } from './visited-places';
import { WayPast } from './way-past';

// The way to what mends the company: its row, or what stands in it (past).
export interface Way { bed?: Candidate; past?: string; short?: true }
type Snare = Pick<WayInfo, 'snare'>;
type Campaign = GlancePage['campaign'];
type Goal = 'care' | 'bed' | 'town';
// The one search for the row a company goes home by (OR-13282): to a healer, a bed, or toward the town, from wherever
// it stands. It had been five, in as many files, and what one had learned of a death the others had not: the hurt were
// kept from a rest beside a danger, and led to one by the way home (OR-13287).
export class Homeward {
  // The way toward a healer or a bed (step), else the first toward the town. to: care, a healer or a bed; a bed alone
  // (a level is taken by a night, AimGrown); or the first town itself, for work, for word or for somebody there,
  // wherever the nearest bed is: whole, and told of a man at Brookwatch who might come along, a debtor was led for him
  // into Silverford's inn, which was nearer and had a bed (OR-13411).
  // Never past a band that would fall on the company in a fight it could lose (OR-10022), read a room out too, or the
  // gold goes round a room further off: Aled down and bound in the mill's cellar, the way to a healer went up into the
  // yard to Captain Morrow, and back, and up again. Another way toward the town is, else what stands is said.
  // Nor by a way at a risk (a trap risked, a way with no coming back), which the gold never carries (impatient-
  // presser-v3-3, P73: Wenna down and Tam at four, it had been gold on "Risk the humming thing … it could kill").
  static way(campaign: Campaign, screen: Screen, cands: Candidate[], to: Goal = 'care'): Way {
    const near = to === 'town' ? undefined : this.nearest(campaign, to === 'care');
    const town = near ?? HomeTown.rooms(campaign);
    const healer = (to === 'town' ? undefined : this.step(campaign, screen, cands, { cures: to === 'care', near }))
      ?? this.journeyed(campaign, screen, cands);
    const bed = healer ?? this.toward(campaign, cands, town), risky = !!bed && this.risky(bed);
    const next = bed && screen.exits.find(e => e.id === bed.exit)?.destination;
    const past = risky ? `${next?.name ?? bed.label.split(' — ')[0]}, at a risk`
      // With no way that stands open known, the way the company knows, shut while such a band holds a room of it (the
      // ford road, below Morrow's yard), is never said to be unknown. A healer's own room is the way's end.
      : this.band(campaign, !bed ? this.legs(campaign, Knowing.here(campaign), town, { barred: true })
        : healer && !town(next?.id ?? '') ? this.ahead(campaign, healer, next?.id)
        : next ? [next.id, ...town(next.id) ? [] : this.legs(campaign, next.id, town, { able: true })] : []);
    const round = past && (!healer || risky) ? this.round(campaign, screen, cands)
      : !healer && this.snared(campaign, town) ? this.round(campaign, screen, cands, this.snares) : undefined;
    return round ? { bed: round } : past ? { past }
      : bed ? this.strode(campaign, screen, cands, { bed, town }) : {};
  }
  // As far along that way as one walk here goes, as the aim's gold does (AimStride); short: which ends before it.
  private static strode(campaign: Campaign, screen: Screen, cands: Candidate[],
    { bed, town }: { bed: Candidate; town: (id: string) => boolean }): Way {
    const on = this.legs(campaign, Knowing.here(campaign), town, { able: true });
    const walk = bed.exit ? this.stride({ campaign, screen }, cands, bed, on) : undefined;
    return walk ? { bed: walk, ...town(AimStride.to(screen, walk) ?? '') ? {} : { short: true } } : { bed };
  }
  static stride({ campaign, screen }: { campaign: Campaign; screen: Screen }, cands: readonly Candidate[],
    step: Candidate, on: readonly string[]): Candidate | undefined {
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    const ways = { been: been.has.bind(been), falls: Guarded.fallOn.bind(Guarded, campaign) };
    return AimStride.of(screen, ways, { step, cands, grave: this.risks, on });
  }
  // The way toward the town (toward), as far along it as one walk goes.
  static along(at: { campaign: Campaign; screen: Screen }, cands: readonly Candidate[]): Candidate | undefined {
    const step = this.toward(at.campaign, cands), town = HomeTown.rooms(at.campaign);
    const on = this.legs(at.campaign, at.screen.place.id, town, { able: true });
    return step && (this.stride(at, cands, step, on) ?? step);
  }
  // What mends the hurt, the nearest first: here, a bed, what tends them (a spell of somebody's, a thing carried), a
  // healer, or a rest that rests; else the way to a bed or a healer; or, with none known, somebody here is asked after
  // one. None but the bed or the healer here beside a danger, which will not wait for it, and no rest while somebody
  // lies unbound, whom it might kill. Pufopude's warrior, at five of twelve in the gate-hall, was led out of the
  // workings and to the shrine's pallet, eight pages, with "Let Tolman tend you: cast Cure Light Wounds" the third of
  // her rows at each (OR-12445).
  static mend(campaign: Campaign, screen: Screen, cands: Candidate[], hurt: { who: string; dying: boolean }):
    Candidate | undefined {
    const open = cands.filter(c => !c.barred && !c.held), calm = !screen.people.some(p => Marks.threat(p));
    // Whoever lets a bed may offer more than that, so it is the bed that leads through the talk with them (OR-10347);
    // one's own is the same.
    const host = open.find(c => c.leaves?.night || c.does === 'sleep_own_room');
    if (host) { return CompanyLodging.letting(host); }
    const abed = hurt.dying ? undefined : this.due(campaign, screen, open);
    if (abed) { return DailyNeeds.toward(abed); }
    const tend = calm ? open.find(c => c.kind === 'tend' && c.choice === `mend:${hurt.who}`) : undefined;
    const { bed, short } = tend ? {} : this.way(campaign, screen, open), goes = bed?.exit ?? bed?.kind === 'travel';
    return tend ?? (bed && !goes ? bed : (hurt.dying ? undefined : CompanyLodging.resting(open, screen))
      ?? (bed ? DailyNeeds.toward(bed, short) : this.asking(open)));
  }
  // The way to a bed of the town it stands in, where a night in one is due besides, weary or with a level to take: it
  // mends every one of them. Four come home at five of nine and five of twelve with a level had been led to tend three
  // of them, a press for each, and then to the bed (s0's cleric, 28 December).
  private static due(campaign: Campaign, screen: Screen, open: Candidate[]): Candidate | undefined {
    const { path, place, expedition, party } = screen;
    if (place.underground || path.some(p => p.kind === 'site') || !path.some(p => p.kind === 'settlement')
      || !(expedition.weary || party.some(CompanyLodging.grown))) { return undefined; }
    const by = open.find(c => this.goes(c) && c.whys.includes('night'));
    if (by) { return by; }
    const { bed } = CompanyLodging.beds(campaign).some(HomeTown.rooms(campaign)) ? this.way(campaign, screen, open, 'bed') : {};
    return bed && this.goes(bed) ? bed : undefined;
  }
  private static goes(c: Candidate): boolean { return !!c.exit || c.kind === 'travel'; }
  // The rooms with a bed, or those with a healer, whichever the company knows to be the fewer rooms off, and the bed
  // of two as near.
  private static nearest(campaign: Campaign, cures: boolean): ((id: string) => boolean) | undefined {
    const here = Knowing.here(campaign);
    const [near] = [CompanyLodging.beds(campaign), cures ? CompanyLodging.healers(campaign) : []]
      .map(rooms => new Set(rooms.filter(id => id !== here))).filter(rooms => rooms.size > 0)
      .map(rooms => rooms.has.bind(rooms))
      .map(to => ({ to, legs: this.legs(campaign, here, to, { able: true }).length }))
      .filter(x => x.legs > 0).toSorted((a, b) => a.legs - b.legs);
    return near?.to;
  }
  // A healer's dressing (services.kyr's take_healing, asked within the talk with them, as for one hurt), or a host's
  // bed, through whose night the fallen are tended as well (DR-366), or one worked for, by a company with no coin (s0's
  // Wenna, down at the shrine, had no bed known to her there); else a way or journey to where a healer is.
  private static step(campaign: Campaign, screen: Screen, cands: Candidate[],
    { cures, near }: { cures: boolean; near: ((id: string) => boolean) | undefined }): Candidate | undefined {
    const open = cands.filter(c => !c.barred), ways = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    return (cures ? this.had(open, /^take_healing\(/) : undefined)
      ?? this.had(open, /^take_lodging(_guest|_on_word|_owed)?\(/) ?? this.had(open, /^work_keep\(/)
      ?? open.find(c => near?.(ways.get(c.exit ?? '') ?? this.journey(c) ?? ''))
      ?? (cures ? this.told(campaign, open, ways) : undefined);
  }
  // The journey into the first town, the scene's own where it lays one (Itineraries.aimed lays it while one is down),
  // though no reason of the aim's makes it a candidate (Affordances.journeys: only to where the aim names).
  private static journeyed(campaign: Campaign, screen: Screen, cands: Candidate[]): Candidate | undefined {
    const home = HomeTown.of(campaign), laid = home && (screen.destinations ?? []).find(d => d.id === home);
    return cands.find(c => !c.barred && c.kind === 'travel' && !!home && this.journey(c) === home)
      ?? (laid ? AimStride.setting(laid) : undefined);
  }
  // The way toward a healer it knows of by no way it knows, as one told of when it asked after one (services.kyr's
  // toldWhere; DR-528): toward the place one way on from the nearest it has been in (KnownWays.told), as an aim is led
  // to a place only told of.
  private static told(campaign: Campaign, open: Candidate[], ways: Map<string, string>): Candidate | undefined {
    const first = this.tellings(campaign)[0]?.[0];
    return first ? open.find(c => (ways.get(c.exit ?? '') ?? this.journey(c)) === first) : undefined;
  }
  // The rooms of the way to each healer so told of, one that goes past no band that would fall on the company first.
  private static tellings(campaign: Campaign): string[][] {
    const here = Knowing.here(campaign);
    return CompanyLodging.healers(campaign).filter(p => p !== here).flatMap(p => KnownWays.told(campaign, p)?.to ?? [])
      .map(to => this.legs(campaign, here, id => id === to, { able: true })).filter(legs => legs.length > 0)
      .toSorted((a, b) => Number(!!this.band(campaign, a)) - Number(!!this.band(campaign, b)));
  }
  // The rooms led to by a healer's step: the whole of the way to one only told of, which a band further on holds as
  // surely as one next door. Read of its next room alone, the gold carried one of the fallen out of Rosemound toward
  // Fieldkeep, whose yard is held, and stopped a step on; and from Rosemound led there again (OR-14038).
  private static ahead(campaign: Campaign, step: Candidate, next = this.journey(step)): string[] {
    const told = this.tellings(campaign)[0];
    return !next ? [] : told?.[0] === next ? told : [next];
  }
  // Somebody here to ask where one is, in talk with them: nobody tends the company where it stands, and it knows of
  // nobody who would.
  static asking(open: Candidate[]): Candidate | undefined { return this.had(open, this.asks); }
  static readonly asks = /^ask_after\(/;
  private static journey(c: Candidate): string | undefined { return /^travel:(.+)$/.exec(c.choice)?.[1]; }
  // A candidate that is, or within its talk leads to, such an act (what it is led for, or any reason it is led: a
  // talk with the priestess led for her pallet holds her dressing too), as the step for it. One reading of the care
  // to be had, the act's own, for the banner, the gold and the talk's rows alike (impatient-presser-v3-1, P72: the
  // shrine's priestess led for her pallet, and the banner said no bed or healer was known from her shrine).
  private static had(open: Candidate[], act: RegExp): Candidate | undefined {
    for (const c of open) {
      const at = [c.command, c.for, ...Object.values(c.leaves ?? {})].find(x => act.test(x ?? ''));
      if (at) { return at === c.command || at === c.for ? c : { ...c, for: at }; }
    }
    return undefined;
  }
  // The way toward the first town, where the notice, the help, the pay or the next lead is (else the nearest). Its
  // ground, not the workings under it: from the ossuary, under the town and so within it, the nearest of the town had
  // been the charnel passage next door. In the town already, no way of it is the way to it (OR-2430: the green and the
  // store had each led to the other). By a row that can be taken: at a portal half buried in scree, "Dig the portal
  // out", with no shovel to dig, was all the page led with, and the open way past it was not led by (OR-11720).
  static toward(campaign: Campaign, cands: readonly Candidate[], town = HomeTown.rooms(campaign)):
    Candidate | undefined {
    const first = this.first(campaign, town);
    return first ? cands.find(c => c.exit === `exit:${first}` && !c.barred) : undefined;
  }
  // From the country about a town the company has been in: the town, and the room of it the way back comes to. None
  // where the way leaves the hex, which is the map's to take (OR-12251).
  static about(campaign: Campaign): { to: string; town: string } | undefined {
    const here = Knowing.here(campaign), rooms = HomeTown.rooms(campaign);
    if (!here || rooms(here) || !this.been(campaign, rooms)) { return undefined; }
    const legs = this.legs(campaign, here, rooms, { able: true }), to = legs.at(-1);
    const town = to && CompanyRecall.town(EntityIndex.of(campaign.module.entities).byId, to);
    return town && !Passages.leaves(campaign.module, here, legs)
      ? { to, town: CompanySenses.label(campaign, town) } : undefined;
  }
  private static been(campaign: Campaign, town: (id: string) => boolean): boolean {
    return [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')].some(town);
  }
  private static first(campaign: Campaign, town = HomeTown.rooms(campaign)): string | undefined {
    const here = Knowing.here(campaign);
    return here && !town(here) ? WayPast.first(campaign, here, town) : undefined;
  }
  // The same, led; or what was led, where there is none. Where the aim has no step here (AimContinuity's), and where
  // nothing at all is led (Glance): the next true lead, not nothing (OR-417). As the way out (OR-411), said so by its
  // icon: plain, on thorn's walk the way back up had been one of the fifteen turns with nothing marked. But never a
  // retreat drawn as worth a look (test/small/frontier): the way out of what the aim is about is led plain.
  static led(campaign: Campaign,
    at: { acts: Promoted[]; cands: readonly Candidate[]; out?: ReadonlySet<string> }): Promoted[] {
    const way = this.toward(campaign, at.cands);
    const back = !!way && (way.whys.includes('retreat') || !!at.out?.has(way.exit ?? ''));
    return way ? [back ? Promotion.ledFor(way, 'way') : Promotion.wayOut(way)] : at.acts;
  }
  // The way toward the town by a band met there that a company would likely beat, though one of them could fall in it,
  // before any way further in (DR-397): in the old workings of s4, the goblins seen in the drift, a mage and her
  // friends had been led from the crossing back to the stope three times over (OR-8125). Not for one alone.
  private static readonly further = new Set<Why>(['leads', 'onward', 'deeper', 'unvisited']);
  static by(campaign: Campaign, nearer: Promoted[], cands: Candidate[]): Promoted | undefined {
    const home = nearer.every(a => this.further.has(a.why)) ? this.toward(campaign, cands) : undefined;
    const to = home && this.first(campaign);
    return to && Guarded.beyond(campaign, to) && !Guarded.dreaded(campaign, to) ? Promotion.wayOut(home) : undefined;
  }
  // Whether the way home goes, further on, over a snare the company knows: the page there takes the way round it, so
  // the way round is taken from here too. A cleric's company, hurt, was led from a gallery with a clear way to the
  // stair back into the hall of the bones, whose way to that stair has a glyph on it, and by it straight back to the
  // gallery (test/gold-rounds-c; OR-12895).
  private static snared(campaign: Campaign, town: (id: string) => boolean): boolean {
    const here = Knowing.here(campaign), way = here ? KnownWays.way(campaign, here, town, { able: true }) : undefined;
    const over = new Set(way?.legs.slice(1).map(l => `${l.passage}>${l.to}`));
    return over.size > 0 && KnownWays.every(campaign).some(w => this.snares(w) && over.has(`${w.passage}>${w.to}`));
  }
  private static snares(this: void, way: Snare): boolean { return !!way.snare; }
  private static legs(campaign: Campaign, from: string | undefined, town: (id: string) => boolean,
    how: { able?: boolean; barred?: boolean }): string[] {
    return (from ? KnownWays.way(campaign, from, town, how)?.legs : undefined)?.map(l => l.to) ?? [];
  }
  // The first of these rooms where such a band is, and who ("the mill yard, past Captain Morrow").
  private static band(campaign: Campaign, rooms: string[]): string | undefined {
    const place = rooms.find(p => Guarded.dreading(campaign, p)), band = place && Guarded.dreading(campaign, place);
    return band && `${CompanySenses.label(campaign, place)}, past ${Guarded.named(campaign, band)}`;
  }
  // A way toward the town past no such band, its first room's way from here at no risk, by the fewest legs, or none.
  // shuns: the ways not taken further on either.
  private static round(campaign: Campaign, screen: Screen, cands: Candidate[], shuns?: (way: Snare) => boolean):
    Candidate | undefined {
    const here = Knowing.here(campaign), ways = cands.filter(c => !!c.exit);
    const at = new Set(ways.filter(c => this.risky(c)).map(c => c.exit));
    const avoid = new Set(screen.exits.filter(e => at.has(e.id)).map(e => e.destination.id));
    const first = here && WayPast.round(campaign, here, HomeTown.rooms(campaign),
      { avoid, risky: true, ...shuns ? { shuns } : {} });
    return first ? ways.find(c => c.exit === `exit:${first}` && !c.barred && !this.risky(c)) : undefined;
  }
  // At a risk that is no fight: a fight met on the way is the band's to say.
  private static readonly risks: readonly string[] = ['grave', 'trap', 'one-way'];
  private static risky(c: Candidate): boolean {
    return c.marks.some(m => this.risks.includes(m.kind));
  }
}
