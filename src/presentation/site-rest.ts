import { EntityIndex, Spatial } from 'kyr-lang';
import { Counted } from '../counted';
import { Keepers, Lights, Ways } from '../process';
import { AimClears } from './aim-clears';
import { AimGrown } from './aim-grown';
import { AimSought } from './aim-sought';
import type { AimLead } from './aim-lead';
import { CompanyRecall } from './company-recall';
import { CompanySaid } from './company-said';
import { CompanySenses } from './company-senses';
import { Guarded } from './guarded';
import { KnownWays } from './known-ways';
import { Knowing } from './knowing';
import { OpenQuestion } from './open-question';
import { PlayerRevision } from './player-revision';
import { RegionIds } from '../region-ids';
import { Shut } from './shut';
import { SiteLooked } from './site-looked';
import { SiteOutsides } from './site-outsides';
import { Stranded } from './stranded';
import { VisitedPlaces } from './visited-places';
import { Words } from './words';

type Read = Pick<PlayerRevision, 'campaign'>;
interface Leg { from: string; to: string }
interface Open { way: string[]; quiet?: true }
interface Wanted { first?: string; alone?: boolean; over?: boolean }
// What is left of a site to be gone to: the way to it; how many rooms of it are past what the company can take; and
// whether the first is past a fight the one who plays could fall in. over: the nearest room passed by for such a fight.
// stuck: with none, nor any past what it can take, what shuts the way to the rest of it, that it has stood before.
// round: there is one still, past a snare at a risk. closed: with none, a room of it past a way shut by no thing that
// the company knows of.
// drops: how many rooms of it are down a drop there is no coming back by. past: the ways to those past what it can
// take.
interface Rest { way?: string[]; shunned: number; drops: number; risk?: boolean; over?: string;
  past?: string[][];
  stuck?: { thing: string; at: string; round?: true }; closed?: string }
// The rest of a site, as the company knows it: where it goes on to, what keeps it from it, and what is said of that.
export class SiteRest {
  // The rest of a site still to be gone to (OR-2430): the nearest room of it the company knows of and has not been in,
  // by the ways it knows and can take, never one whose dwellers it reckons could end it, nor past where such a band
  // stands (Guarded.dreaded, as it would meet them there: the same from wherever the company stands). One reading for
  // every lead that goes on into a site or out of it: the forecourt's way on (Glance.onward) and the aim's way in from
  // outside (AimContinuity). They had read it apart, and the gold went round: from the barrow's forecourt on toward the
  // halls past the band come to the foot of the stair, from the back-stone out again; from the stair under the fallen
  // stones into the barrow, from its forecourt out again.
  // Never an adventure's way in from it, which is on toward another country and no part of what is left of this one
  // (OR-12555): a wolf in her aim's hollow beyond her, s0's mage was led to the head of twenty-seven tracks out of
  // the old woods, one after another, "There is more of the old woods to be seen first", two days and nights.
  // First of all a room with no fight on the way to it, nor in it, that the one who plays could fall in
  // (Guarded.dreading: what its row asks of again), the same from anywhere in the site too.
  // Then one past a fight it should win: a quiet room beside it was left, a lair a step off gone through first, and the
  // gold turned back for it from the far side (OR-13052; impatient-presser-v3-9, P46 to P62).
  // A level of it is seen before another: a quiet room of the level the company is on, one past such a fight there, and
  // then those of the next. Hurt, and a room of the first level of some old workings left past its goblins, a commoner
  // had been led down the winze for a quiet one under it, and what goes about that level killed him (OR-13148).
  // And a door of the site seen from within after every room of it that is none and no danger; one that shows
  // no way on but to where the company has been only where nothing else of it is left, not even past what the company
  // can take. Gone in by a culvert, the gold went from the gate-hall to the doorway, straight back, and only then on by
  // the switch beside it (OR-12830; impatient-presser-v3-8, P28 to P30 and P102).
  // The first place on the known way to that room, from here; none where nothing of the site is left to go to.
  static first(at: Read, here: string, site: string): string | undefined {
    return this.way(at, here, site)?.[0];
  }
  // What the gold goes to by a way from here, where it is only a room not yet seen: the row's own reason, said when the
  // player asks why it is gold (GroundRules.aim). "This is the next step of the aim you follow" had said no more of the
  // way back to the master sluice than its colour did (returner rt-18, P193).
  static unseen(at: Read, here: string, to: string): string | undefined {
    const site = SiteOutsides.siteOf(EntityIndex.of(at.campaign.module.entities).byId, here);
    const way = site ? this.way(at, here, site) : undefined;
    return way?.[0] === to ? `You have not seen ${CompanySenses.label(at.campaign, way.at(-1)!)} yet.` : undefined;
  }
  // The places on that way, the room last: what the way on says it leads on to (LeadsOn, OR-2017).
  static way(at: Read, here: string, site: string): string[] | undefined {
    return this.clear(at, here, site) ?? this.of(at, here, site).way;
  }
  // The same, only where nothing on it is a danger, nor shut to the company for want of anything.
  static clear(at: Read, here: string, site: string): string[] | undefined {
    return this.open(at, here, site)?.way;
  }
  // Whether there is any such way, all that a town asks of a site (EmptyBelow): the first room of it that the company
  // would go to, those with nobody known in them asked of first. All of them had been weighed there, and each band by
  // each question, to say that there was one: 450 fights, the page somebody joined the company on (OR-13133).
  static any(at: Read, here: string, site: string): boolean {
    const { campaign } = at, ways = [...this.rooms(at, here, site)];
    const manned = new Set(ways.filter(way => way.some(l => Guarded.fallOn(campaign, l.to))));
    return ways.toSorted((a, b) => Number(manned.has(a)) - Number(manned.has(b))).some(way => {
      const all = [here, ...way.map(l => l.to)], room = all.at(-1)!;
      return !way.some(l => this.sealed(at, l)) && (!this.door(at, here, room) || this.further(at, room, site))
        && !Stranded.shuns(campaign, all) && !Stranded.on(campaign, all);
    }) || !!this.way(at, here, site);
  }
  // Whether nothing of the site is left to go to only because what is left lies past dwellers the company reckons
  // could end it, or a snare that would fell any of it (Stranded.shuns): what "more hands, or more seasoning" claims,
  // one reading with the rows' reckoning of them. Where no known way from here goes into the rest of it at all (from
  // the shrine in the town, across the hex), nothing is reckoned, and it is no seasoning the company wants (OR-10191;
  // impatient-presser-v3-1, P72-P79: said at the shrine of goblins the rows reckoned should be won).
  static dreaded(at: Read, here: string, site: string): boolean {
    const rest = this.left(at, here, site);
    return !!rest && !rest.way && rest.shunned > 0;
  }
  // Whether all of that is only past a fight the company would likely win, and might not come out of whole (LedFight):
  // its row there says that it could beat them, so nothing says that they are more than it can take.
  static felling(at: Read, here: string, site: string): boolean {
    const { campaign } = at, past = this.left(at, here, site)?.past ?? [];
    return past.length > 0 && past.every(way => way.some(id => Guarded.hostile(campaign, id))
      && !way.some(id => Guarded.over(campaign, id)));
  }
  // What shuts the way on to all that is left of the site a lead is in, or goes to whole, and where it was stood
  // before: a stair behind a pivot-door was a bar at the stair's head alone, and the next room had nothing for the aim.
  // Or that is gone into from here (mouth), where the aim goes to here (goal). Or that holds what the lead goes to, by
  // no way the company knows (holding): wherever it stands, for where no way it knows goes there from here the rest is
  // read from a room of it been to (within).
  static stuck(at: Read, here: string, { source, next }: AimLead, goal?: string): Rest['stuck'] {
    const { byId } = EntityIndex.of(at.campaign.module.entities);
    const site = source === 'here' ? SiteOutsides.siteOf(byId, here) ?? this.mouth(at, here, goal)
      : !['toward', 'beyond'].includes(source) ? undefined
        : next.find(id => byId.get(id)?.space?.kind === 'site') ?? this.holding(at, here, next);
    const from = site && this.within(at, here, site);
    return from ? this.left(at, from, site)?.stuck : undefined;
  }
  // The site gone into that a place the lead goes to is a room of, never come to and by no way known: the still heart
  // of the old halls, a stair behind a pivot-door from every room of them seen. Sent home from that door for a crowbar,
  // s1's cleric had the errand forgotten at the landing, and went back in and out again, twice (OR-12987).
  private static holding(at: Read, here: string, next: readonly string[]): string | undefined {
    const { campaign } = at, { byId } = EntityIndex.of(campaign.module.entities);
    const been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    const place = next.map(id => CompanyRecall.where(campaign, id) ?? id).find(id => id !== here && !been.has(id));
    const site = place && SiteOutsides.siteOf(byId, place);
    return site && this.goneInto(at, site)
      && !KnownWays.way(campaign, here, id => id === place, { barred: true, roam: true }) ? site : undefined;
  }
  // From outside such a site, a room of it been to, where the step toward that place is known: from the shrine no way
  // was known to the sealed stair of some old workings, so that the crowbar the wheel over the shaft wants was the
  // errand on every page of the workings and on none of the town's, and at the store that sells one the gold led back
  // to the adit's mouth, ten times over (talirawe's cleric, OR-13728).
  static entered(at: Read, here: string, next: readonly string[]): string | undefined {
    const site = this.holding(at, here, next), from = site && this.inside(at, here, site);
    return from === here ? undefined : from;
  }
  private static within({ campaign }: Read, here: string, site: string): string | undefined {
    const { byId } = EntityIndex.of(campaign.module.entities);
    if (SiteOutsides.siteOf(byId, here) === site
      || KnownWays.way(campaign, here, id => SiteOutsides.siteOf(byId, id) === site, { able: true })) { return here; }
    return [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')].find(id => SiteOutsides.siteOf(byId, id) === site);
  }
  // From there, once the company has what opens it: where that is stood before.
  static reopened(at: Read, here: string, { source }: AimLead, goal?: string): string | undefined {
    const site = source === 'here' ? this.mouth(at, here, goal) : undefined;
    const bar = site && Shut.passed(at.campaign, here, { able: false, legs: this.way(at, here, site) ?? [] });
    return bar && VisitedPlaces.of(at.campaign, at.campaign.playerActor ?? 'party').has(bar.at) ? bar.at : undefined;
  }
  // The site gone into before from here, a place outside it that the aim goes to (the buried portal of Swallet's old
  // road, its gate rusted fast at the far end: OR-12564). Never from a town's own ground, where the aim's business is
  // its people's, whatever lies under it.
  private static mouth(at: Read, here: string, goal?: string): string | undefined {
    const byId = EntityIndex.of(at.campaign.module.entities).byId;
    if (goal !== here || Spatial.ancestry(byId, here).some(e => e.space?.kind === 'settlement')) { return undefined; }
    return KnownWays.stand(at.campaign, here).ways.map(w => SiteOutsides.siteOf(byId, w.to))
      .find(site => !!site && this.goneInto(at, site));
  }
  // Whether what is left of the site lies only past a fight the one who plays could fall in: read from within it, from
  // a room been to where the company is elsewhere, so that it is the same from the shrine in the town, which no known
  // way joins to it (the first hour's monk had been led to the priest there, and straight back in, unhealed).
  static risked(at: Read, here: string, site: string): boolean {
    const from = this.inside(at, here, site);
    return !!from && !!this.left(at, from, site)?.risk;
  }
  // The same, or past more than the company can take (over): what it wants more hands for, wherever it stands; none of
  // a site it has not gone into.
  static wanting(at: Read, here: string, site: string): { over: boolean } | undefined {
    const from = this.inside(at, here, site), rest = from && this.left(at, from, site);
    return rest && (rest.risk || (!rest.way && rest.shunned > 0))
      ? { over: !rest.risk && !this.felling(at, from, site) } : undefined;
  }
  private static inside({ campaign }: Read, here: string, site: string): string | undefined {
    const { byId } = EntityIndex.of(campaign.module.entities);
    return SiteOutsides.siteOf(byId, here) === site ? here
      : [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')].find(id => SiteOutsides.siteOf(byId, id) === site);
  }
  // Whether another room of the site comes before one beside this (into): from the foot of a stair the gold had gone by
  // twenty minutes of pipe into a lair, and back past the foot for a hall that had been two rooms off (OR-13052;
  // impatient-presser-v3-9, P46 to P56). Of two beside this one (beside), only a quiet one before one past a fight:
  // else either will do, and the way in is by the order of the ways.
  static before(at: Read, here: string, into: string, beside: readonly string[]): boolean {
    const { byId } = EntityIndex.of(at.campaign.module.entities), site = SiteOutsides.siteOf(byId, here);
    const first = site && SiteOutsides.siteOf(byId, into) === site ? this.first(at, here, site) : undefined;
    return !!first && first !== into && (!beside.includes(first) || this.looked(at, site!, first, into)
      || (Guarded.fallOn(at.campaign, into) && !Guarded.fallOn(at.campaign, first)));
  }
  // Of two such, both quiet, the one the makers' signs show as the way deeper (SiteLooked).
  private static looked({ campaign }: Read, site: string, first: string, into: string): boolean {
    const marked = SiteLooked.marked({ campaign }, this.done(campaign), site);
    return marked.has(first) && !marked.has(into);
  }
  // Read once for each world: every aim held is asked it, by every act a page weighs, and one led life of eighty moves
  // had asked it 3,742 times for 227 answers, a quarter of the life's time.
  private static of({ campaign }: Read, here: string, site: string): Rest {
    return PlayerRevision.once({ campaign }, `site-rest|${campaign.playerActor}|${here}|${site}`,
      () => this.read({ campaign }, here, site));
  }
  // The same, only where no room of it is open to the company (open): what keeps it from the rest is asked then alone.
  private static left(at: Read, here: string, site: string): Rest | undefined {
    return this.open(at, here, site) ? undefined : this.of(at, here, site);
  }
  // The room of it gone to with nothing in the way, nor any snare on it that the company can do nothing to (snared, of
  // the rest: an ore pass behind a pressure plate, which the page only risks, was still to be gone to, and so the
  // crowbar that the wheel over the shaft beside it wanted was gone for and forgotten, seven times: OR-13728), by the
  // order above: a quiet one of this level (quiet), then one
  // past a fight it should win here, a quiet one of the next, and one past such a fight there. A room is asked whether
  // anybody in it could end the company only once it is the next to go to. Every band on the way to eight rooms had
  // been weighed by each question, on every page of a site, before the quiet room that any page went by was come to
  // (OR-13133).
  // Where the makers' signs show the way deeper, or a room that goes nowhere has been looked into, or the company is at
  // the head of a stair down, the rest only after the way they show and the way to the next (late, and behind past a
  // fight it should win: SiteLooked, OR-13521). Last of all another stair's foot, past such a fight (other): from the
  // head of each of an adit's two stairs, somebody below both, a thief had been led to the head of the other, on three
  // trips, and down neither (OR-13540).
  // Whether a room is left for last is asked of who is in it, and never of who stands on the way there, which is
  // another answer from another room; and nobody is led back to one farther off than a quiet room open beside them.
  // From an old stope the ore pass was past the dwellers of the shaft head, and led to; at the shaft head it was a
  // quiet one, and left: back and forth between the two till the gold went out (OR-13861).
  private static open({ campaign }: Read, here: string, site: string): Open | undefined {
    return PlayerRevision.once({ campaign }, `site-open|${campaign.playerActor}|${here}|${site}`, () => {
      const near: string[][] = [], next: string[][] = [], far: string[][] = [], late: string[][] = [];
      const behind: string[][] = [], other: string[][] = [], order: string[][] = [];
      const been = this.done(campaign), marked = SiteLooked.marked({ campaign }, been, site);
      const spent = SiteLooked.at({ campaign }, been, here, site);
      for (const legs of this.rooms({ campaign }, here, site)) {
        const way = legs.map(l => l.to);
        if (legs.some(l => this.sealed({ campaign }, l)) || this.door({ campaign }, here, way.at(-1)!)
          || Stranded.risked(campaign, [here, ...way])) { continue; }
        const level = this.level({ campaign }, here, way), manned = way.some(id => Guarded.fallOn(campaign, id));
        const left = SiteLooked.last(spent, way, Guarded.fallOn(campaign, way.at(-1)!));
        if (level && !manned && !left && this.free(campaign, here, way)) { return { way, quiet: true }; }
        const passed = manned ? level ? behind : other : late;
        order.push(way);
        (left ? passed : level ? near : manned ? far : next).push(way);
      }
      // With no other level to go on to, a quiet room before a fight, but for one on the way they show.
      const on = near.filter(w => next.length > 0 || marked.has(w.at(-1)!));
      const way = [...on, ...next, ...late, ...near, ...behind, ...far, ...other]
        .find(w => this.free(campaign, here, w));
      const beside = way && been.has(way[0]!)
        ? late.find(w => order.indexOf(w) < order.indexOf(way) && this.beside({ campaign }, here, w)) : undefined;
      return way && { way: beside ?? way, ...late.includes(beside ?? way) ? { quiet: true } : {} };
    });
  }
  private static beside({ campaign }: Read, here: string, way: string[]): boolean {
    return way.length === 1 && KnownWays.stand(campaign, here).ways.some(w => w.to === way[0] && !w.barred)
      && this.free(campaign, here, way);
  }
  // Whether nothing on a way could end the one who goes it, nor leaves no coming back.
  private static free(campaign: Read['campaign'], here: string, way: string[]): boolean {
    const all = [here, ...way];
    const held = OpenQuestion.some([Stranded.among(campaign, all), ...way.map(id => Guarded.asking(campaign, id))]);
    return !Stranded.fells(campaign, all) && !held.answer() && !Stranded.on(campaign, all);
  }
  // The ways to the nearest eight rooms of it the company knows of and has not done with, the nearest first.
  private static *rooms({ campaign }: Read, here: string, site: string): Generator<Leg[]> {
    const byId = EntityIndex.of(campaign.module.entities).byId, inside = SiteOutsides.siteOf(byId, here) === site;
    const been = this.done(campaign), read = new Set<string>();
    // Past a way something bars too: what bars it is a step of its own (the portal stone's counterweight at the
    // back-stone), and the rooms beyond are still to be gone to. One shut with nothing there to open it by (water to
    // the gallery's roof) only where no other is left: the gold had gone down to the drowned stair's foot for it, and
    // up again for a room it could go to, over and over (owner10's commoner).
    const over = { able: true, barred: true, ...inside ? { area: site } : {},
      shut: this.sealed.bind(this, { campaign }) };
    for (let tries = 0; tries < 8; tries++) {
      // Round a way shut, where there is one open: a level's known way, shut since something changed on it, had left
      // the forecourt with nothing to go on by, the passage beside it open (s0, the repetition census).
      const way = KnownWays.round(campaign, here, id => !been.has(id) && !read.has(id)
        && SiteOutsides.siteOf(byId, id) === site && !RegionIds.wayIn(id), over);
      const room = way?.legs.at(-1)?.to;
      if (!way || !room) { return; }
      read.add(room);
      yield way.legs;
    }
  }
  // The rooms the company has done with: those it has been in, but for one it only stood in unlit while it has a light
  // to hand. Out of three dark rooms with a candle never lit, a monk was told that she had been everywhere in a cave,
  // and what she sought was in the first of them (OR-13286).
  private static done(campaign: Read['campaign']): Set<string> {
    const { world, playerActor: party = 'party' } = campaign, been = VisitedPlaces.of(campaign, party);
    const recall = CompanyRecall.of(campaign), dim = [...been].filter(id => recall.dim(id));
    // Lit a moment since, the room it stands in is seen now.
    const lit = dim.length && !Ways.dark(world, party) ? Knowing.here(campaign) : undefined;
    if (dim.length && !Lights.wanted(campaign)) { dim.forEach(id => id !== lit && been.delete(id)); }
    return been;
  }
  private static read({ campaign }: Read, here: string, site: string): Rest {
    const been = this.done(campaign), on = this.open({ campaign }, here, site);
    // The ways to those passed over, in the order they were read.
    const shut: string[][] = [], risky: string[][] = [], drops: string[][] = [], shunned: string[][] = [];
    const doors: string[][] = [], out: string[][] = [], snared: string[][] = [];
    for (const way of this.rooms({ campaign }, here, site)) {
      const legs = way.map(l => l.to), all = [here, ...legs], room = legs.at(-1)!;
      if (on?.quiet && room === on.way.at(-1)) { break; }
      // Never down a drop there is no coming back by (Stranded.on), as no page leads down one (Stranded.hold): a thief
      // was led to the head of a pipe for the gallery at its foot, and out again, till nothing was led (OR-12380).
      const last = Stranded.shuns(campaign, all) ? shunned : way.some(l => this.sealed({ campaign }, l)) ? shut
        : Stranded.on(campaign, all) ? drops : legs.some(id => Guarded.dreading(campaign, id)) ? risky
          : Stranded.risked(campaign, all) ? snared
          : !this.door({ campaign }, here, room) ? undefined
            : this.further({ campaign }, room, site) ? doors : out;
      last?.push(last === risky ? this.straight({ campaign }, here, legs) : legs);
    }
    // One gone to: how many were passed over for it, and why.
    if (on) {
      return { way: on.way, shunned: shunned.length, drops: drops.length,
        ...this.feared({ campaign }, [...risky, ...shunned]) };
    }
    // Never back to one the company has stood before and found shut: the cage of the old workings is down, its wheel
    // wants a crowbar, and every room of the adit had led to the shaft, whose head led out again (OR-11324: sixty of a
    // life's ninety presses). Before it, it is what bars the way, and is said.
    const past = shut.find(w => !this.met({ campaign }, been, w));
    // One the company can have open, by works it knows of or by waiting (AimClears), before any fight it could fall in.
    const open = doors[0] ?? shut.find(w => AimClears.of({ campaign }, here, w)) ?? risky[0] ?? past
      ?? shut.find(w => this.fought({ campaign }, here, w));
    // Shut by a band it could lose to is past what the company can take too (the barrow's stair, the burned men before
    // it: from the robbers' camp, all else seen, "nothing that would further it can be done here now").
    const kept = open ? [] : shut.filter(w => this.legs(here, w)
      .some(l => Guarded.refused(campaign, l.from) && this.manned({ campaign }, l)));
    const left = open || shunned.length || kept.length ? [] : shut.flatMap(w => this.met({ campaign }, been, w) ?? []);
    const [stuck] = left.flatMap(l => KnownWays.stand(campaign, l.from).ways
      .flatMap(w => w.to === l.to && w.bars ? [{ thing: w.bars, at: l.from }] : []));
    // Past a snare at a risk only then, and what opens the rest gone for first, where it is had (AimMeans.opener).
    const none = shunned.length || kept.length || drops.length, way = open ?? (none ? undefined : snared[0])
      ?? (none || stuck ? undefined : out[0]);
    return { way, shunned: shunned.length + kept.length, past: [...shunned, ...kept], drops: drops.length,
      risk: risky.length > 0, ...this.feared({ campaign }, risky),
      ...stuck ? { stuck: { ...stuck, ...way ? { round: true as const } : {} } } : {},
      ...!stuck && left[0] ? { closed: left[0].to } : {} };
  }
  // The way to a room past a fight, straight in where it is beside this one, however long that way is: in the long
  // gallery, the ossuary next door, a commoner had been led back to the hall she came from, to go in by there, and in
  // the hall told of the risk that the gallery's own row had said (test/gold-rounds-c).
  private static straight({ campaign }: Read, here: string, way: string[]): string[] {
    const room = way.at(-1)!;
    return KnownWays.stand(campaign, here).ways.some(w => w.to === room && !w.barred && !w.risk) ? [room] : way;
  }
  // Whether that way comes to a room of the level it goes from.
  private static level({ campaign }: Read, here: string, way: string[]): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return AimSought.level(byId, way.at(-1)!) === AimSought.level(byId, here);
  }
  // Whether a way that shows to whoever stands in a room of the site goes on to one of it not yet been to.
  private static further({ campaign }: Read, room: string, site: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    const been = this.done(campaign);
    return Ways.from(campaign, room).some(w => !been.has(w.to) && SiteOutsides.siteOf(byId, w.to) === site
      && KnownWays.shows(campaign, w.passage, room));
  }
  // Whether a room of the site the company is in is a door of it not yet been to: from where it stands, the way out,
  // never on into another site under it.
  static door({ campaign }: Read, here: string, to: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, here);
    return !!site && SiteOutsides.siteOf(byId, to) === site && SiteOutsides.outward(campaign, byId, to)
      && !VisitedPlaces.of(campaign, campaign.playerActor ?? 'party').has(to);
  }
  // The first leg of a way that the company has stood before and found shut.
  private static met(at: Read, been: ReadonlySet<string>, way: string[]): Leg | undefined {
    return this.legs('', way).find(l => been.has(l.from) && this.sealed(at, l));
  }
  // The first room, of the ways read, that holds a fight the one who plays could fall in.
  private static feared({ campaign }: Read, ways: readonly string[][]): Pick<Rest, 'over'> {
    const over = ways.flat().find(id => Guarded.hostile(campaign, id) || Guarded.dreading(campaign, id));
    return over ? { over } : {};
  }
  // Why the gold turns back through rooms been to: the danger it goes round, and the room it goes to. The stair's foot
  // of the old halls, its trap sprung and "the smooth passage open to you now", had led back up a level to a room gone
  // by, and there straight down again, with no word said (the impatient presser of 26 December, P40-P62; OR-11883).
  static turned(at: Read, here: string, site: string): string | undefined {
    const { way, over, risk } = this.of(at, here, site), to = way?.at(-1);
    if (!to) { return undefined; }
    const name = CompanySenses.label.bind(CompanySenses, at.campaign), fight = over && this.fight(name(over));
    if (risk) { return fight && `${fight}, and nothing else is left to see.`; }
    const why = over && this.standing(at, here, over) || fight && `${fight}.`;
    return this.across(at, here, to) ?? `${why ? `${why} ` : ''}Not yet seen: ${name(to)}.`;
  }
  // Why the gold goes on to a room not yet seen (to) with another beside this one gone by: the fight there. In a choir
  // whose stone hummed the louder toward the tuning-room, the gold had gone to the school, and to the cantors' rooms,
  // and no page there said why it was not the way (OR-13442; impatient-presser-v3-11, P65 and P78).
  static passed(at: Read, here: string, to: string): string | undefined {
    const { campaign } = at, { byId } = EntityIndex.of(campaign.module.entities);
    const site = SiteOutsides.siteOf(byId, here), been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    const over = site && KnownWays.stand(campaign, here).ways.map(w => w.to).find(id => id !== to && !been.has(id)
      && SiteOutsides.siteOf(byId, id) === site && Guarded.fallOn(campaign, id) && Guarded.dreading(campaign, id));
    const name = CompanySenses.label.bind(CompanySenses, campaign);
    return over ? `${this.standing(at, here, over) ?? `${this.fight(name(over))}.`} Not yet seen: ${name(to)}.` : undefined;
  }
  // Of a fight gone round, who is known to be beyond the company, here or in the room gone round, and what is wanted
  // first. The walking dust before her at the foot of the stair, a hasty warrior had been told only that "In the choir
  // is a fight you could fall in", and that it was more hands she wanted some eighteen presses on (OR-13094).
  private static standing({ campaign }: Read, here: string, over: string): string | undefined {
    const room = [here, over].find(r => Guarded.beyond(campaign, r));
    return room && Guarded.at(campaign, { room, here }, Guarded.beyond(campaign, room)!);
  }
  // The same where a way on from here to a room not yet seen is held by somebody who stands before it: who does, said
  // with the room gone to. A way down opened with a room above it unseen, the gold had turned back up, and the page
  // said no word of the way just opened (OR-12515).
  static across(at: Read, here: string, to: string): string | undefined {
    const { campaign } = at, been = VisitedPlaces.of(campaign, campaign.playerActor ?? 'party');
    const way = KnownWays.stand(campaign, here).ways.find(w => w.guarded && w.to !== to && !been.has(w.to));
    const keeper = way && Keepers.across(campaign, here, way.to), who = keeper && Guarded.named(campaign, keeper);
    const name = CompanySenses.label.bind(CompanySenses, campaign);
    return who ? `${Words.upper(who)} ${Counted.several(who) ? 'stand' : 'stands'} across the way to ${name(way.to)}. `
      + `Not yet seen: ${name(to)}.` : undefined;
  }
  private static fight(room: string): string { return `In ${room} is a fight you could fall in`; }
  private static legs(here: string, way: string[]): Leg[] {
    return way.map((to, i) => ({ from: way[i - 1] ?? here, to }));
  }
  // Whether all that shuts a way is a band holding it that the company should beat, and nothing on it is beyond the
  // company: with every other room seen, the way on is past them (OR-11622: the portal stone levered off the barrow's
  // stair, and the burned men standing before it no match for three, the barrow was "still to be explored", nothing
  // gold; from the town it led back down, to nothing).
  private static fought({ campaign }: Read, here: string, way: string[]): boolean {
    return this.legs(here, way).every(l => !Guarded.refused(campaign, l.to) && (!this.sealed({ campaign }, l)
      || (Guarded.fallOn(campaign, l.from) && !Guarded.refused(campaign, l.from) && this.manned({ campaign }, l))));
  }
  private static manned({ campaign }: Read, leg: Leg): boolean {
    return KnownWays.stand(campaign, leg.from).ways.some(w => w.to === leg.to && w.guarded);
  }
  // Whether a leg is shut to the company, or held by whoever stands across it.
  static kept(at: Read, leg: Leg): boolean { return this.sealed(at, leg) || this.manned(at, leg); }
  // A leg barred where nothing that bars it is there to be worked at, or the company has nothing to work it with, or
  // cannot come to it.
  static sealed({ campaign }: Read, leg: Leg): boolean {
    const ways = KnownWays.stand(campaign, leg.from).ways.filter(w => w.to === leg.to);
    return !!ways.length && ways.every(w => w.barred
      && (!w.bars || !Shut.workable(campaign, leg.from, w.bars)));
  }
  // Whether the company has been within the site: a site never gone into is still all to be gone to, its way in.
  static goneInto({ campaign }: Read, site: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')].some(id => SiteOutsides.siteOf(byId, id) === site);
  }
  // Said in a site the aim names whole, once the company has been everywhere in it that it knows a way to, with nothing
  // of it shut or past what it can take: the gold had led a ranger to the last room of the old workings she had not
  // seen, and the page there had said that nothing that would further her aim could be done in it now (OR-12485).
  // Said outside it too, of a room of it been to (WaysOfAim.had).
  static seen(at: Read, here: string, about: ReadonlySet<string>): string | undefined {
    const site = SiteOutsides.siteOf(EntityIndex.of(at.campaign.module.entities).byId, here);
    if (!site || !about.has(site) || !this.done(at.campaign).has(here)) { return undefined; }
    const rest = this.left(at, here, site);
    if (!rest) { return undefined; }
    const { way, shunned, drops, stuck, closed } = rest;
    const name = CompanySenses.label.bind(CompanySenses, at.campaign);
    // A room of it shut off, by nothing the company knows how to open: that is what is still to be found (OR-13050).
    return way || shunned || drops || stuck ? undefined : closed
      ? `${this.unopened(name(closed))} You have been everywhere else in ${name(site)} that you know a way to.`
      : `You have been everywhere in ${name(site)} that you know a way to. What your aim waits on is still to be found.`;
  }
  // Said of a room past a way that is shut by nothing the company knows how to open.
  static unopened(room: string): string { return `What would open the way to ${room} is still to be found.`; }
  // Said where all that is left of a site the aim goes to lies past more than the company can take, whether or not a
  // way on into it stands open here: said two ways, it had been told over again from one room to the next (OR-12834).
  // first: what the company wants before that (AimGrown.first); alone: it is one, and told so (CompanySaid); over: it
  // is beyond the company, and no fight it would likely win and might not come out of (LedFight), as its row says.
  static past(name: string, { first = AimGrown.more, alone = false, over = true }: Wanted = {}): string {
    return `What is left of ${name} lies past ${over ? CompanySaid.moreNow(alone) : this.fell}: ${first}`;
  }
  private static readonly fell = 'a fight you may not come out of';
  // Said where the way on into what is left of it goes in among such dwellers.
  static held(room: string, { first = AimGrown.more, alone = false, over = true }: Wanted = {}): string {
    return `The way on, to ${room}, ${over ? `is held by ${CompanySaid.moreNow(alone)}`
      : `goes into ${this.fell}`}: ${first}`;
  }
}
