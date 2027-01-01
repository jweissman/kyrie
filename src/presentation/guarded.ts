import type { CampaignView } from '../campaign-view';
import { type Entity, EntityIndex, ModuleWriter } from 'kyr-lang';
import { AimGrown } from './aim-grown'; import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import { Passages } from './passages';
import { PlayerRevision } from './player-revision';
import { SiteOutsides } from './site-outsides';
import { DangerSense } from './danger-sense'; import { OpenQuestion } from './open-question';
import { Knowing } from './knowing';
import type { ExitRow } from './screen-types'; import type { PlayerSnapshot } from './player-view';
import { Companions, Keepers, LegBars, Provocation, Ways } from '../process';
import { CompanySaid } from './company-said'; import { CompanySenses } from './company-senses';
import { KnownWays, type Leg, type Over, type Way } from './known-ways';

// How a keeper so named holds a way: as many, as one that could only fell the one who plays, and what is wanted first.
// past: named by the way to it, which it is beyond, and not by the place it holds. alone: the company is one.
interface Held { many?: boolean; felling?: boolean; first?: string; past?: boolean; alone?: boolean }
// What stands between the company and where its aim goes, met there already: a keeper that warned it off, still at
// its post, that the company reckons beyond it (DangerSense: grave or deadly). The World agent's walk of the first
// quarter hour (iscoed, the debt, a warrior): at the sealed vault the keeper warned; the company drew back to the
// undercroft; and the aim's gold led straight back down the stair, and back, and back, never saying the keeper stood
// between. Now the way back in is no step of the aim's (AimContinuity), and the need says why, as a barred way's does
// (Threshold): in the vault itself, engaged, the answer to the keeper is what is offered, the attack among it.
export class Guarded {
  // The aim's way on where it is a risk, by the row that goes there (goes) or does it, said as a sentence (OR-12514:
  // "To a warden's cell: your aim's way, at a risk."). A way gone by at a cost is worded as a way already ("is to to
  // the last hall — risk the pressure plate").
  static readonly on = 'Your aim\'s way on is ';
  static risky(label: string, goes: boolean): string {
    const row = label.split(' · ')[0]!;
    return `${this.on}${goes || row.startsWith('To ') ? '' : 'to '}${row.charAt(0).toLowerCase()}${row.slice(1)}, at a risk.`;
  }
  // The keeper beyond a way, by name, where the company has been there, it warns, and it is beyond the company.
  static beyond(campaign: CampaignView, place: string): string | undefined {
    const keeper = Guarded.keeper(campaign, place);
    return keeper && Guarded.named(campaign, keeper);
  }
  // The keeper itself, by id (see beyond).
  static keeper(campaign: CampaignView, place: string): string | undefined {
    const w = Guarded.world(campaign), party = campaign.playerActor;
    // Been there by the world, or by all it has done: whoever holds the Fool forgets each place as she leaves it, and
    // was led down to the vault's keeper and up again for eighteen pages (OR-12843).
    if (!party || !(w.test(ModuleWriter.call('been', party, place)) || CompanyRecall.of(campaign).been(place))) {
      return undefined;
    }
    // Only where nothing but a fight answers it: one the author gave another answer (the man with the black candle,
    // talked round or his candle put out by the rite) is still the aim's way in, to be answered there (OR-163).
    // And never one that lets the company be (as hostile): the Tallymen, paid their six coin and stood aside, had been
    // said to hold the drift against a commoner going home, and the page led round behind them for twenty moves
    // (OR-11102, s7).
    return Keepers.at(campaign, place).find(g => !Keepers.answered(campaign, g) && !Knowing.tolerates(campaign, g)
      && DangerSense.beyond(campaign, g))
      ?? Guarded.felling(campaign, place);
  }
  // By its name alone ("the keeper of the vault"), not the role said after it.
  static named(campaign: CampaignView, keeper: string): string {
    return (EntityIndex.of(campaign.module.entities).byId.get(keeper)?.name ?? keeper).split(', ')[0]!;
  }
  // Or any band met there whose fights would fell the one who plays as the company stands (OR-412): the page leads
  // into none, and the aim's way back in to it had been led again at once, the weir route's buck rat to and fro.
  // Weighed, never said, and by that question alone (fells): why it changed is kept for the page that says it.
  private static felling(campaign: CampaignView, place: string): string | undefined {
    return Keepers.bands(campaign, place).find(g => !Knowing.tolerates(campaign, g)
      && DangerSense.fells(campaign, g));
  }
  // Whether a room holds dwellers the page leads into no fight with, as the company would meet them there
  // (DangerSense.shuns: beyond it, or for someone alone one they could fall in; Marks.dreaded at the door; OR-412,
  // OR-2092), so none is the rest of a site still to be gone to (Glance.onward). From the barrow's forecourt the way
  // back in had led toward the south recess, whose robbers' captain held it at the cross-chamber, and from there the
  // way out led back to the forecourt (OR-2430).
  static dreaded(campaign: CampaignView, place: string): boolean {
    return this.dread(campaign, place).answer();
  }
  // The same as a question asked beside those of other rooms: a way's, of all it goes through. of: which bands of them.
  static dread(campaign: CampaignView, place: string, of?: (band: string) => boolean): OpenQuestion {
    const bands = Keepers.bands(campaign, place);
    return this.shunned(campaign, of ? bands.filter(of) : bands);
  }
  // As dreaded, of those there who would fall on the company: not a band that lets it be (tolerates it: the hobs
  // parleyed with at the hold's mouth, whose cavern is the way on to the bell and the captives).
  static hostile(campaign: CampaignView, place: string): boolean {
    return this.shunned(campaign, this.falling(campaign, place)).answer();
  }
  private static shunned(campaign: CampaignView, bands: readonly string[]): OpenQuestion {
    return OpenQuestion.some(bands.map(g => DangerSense.open(campaign, 'shuns', g)));
  }
  // Those there that would fall on the company: not a band that lets it be.
  private static falling(campaign: CampaignView, place: string): string[] {
    return Keepers.bands(campaign, place).filter(g => !Knowing.tolerates(campaign, g));
  }
  // As hostile, of a band there that gives no warning first (Keepers.unwarning).
  static besets(campaign: CampaignView, place: string): boolean {
    return this.shunned(campaign, Keepers.unwarning(campaign, place).filter(g => !Knowing.tolerates(campaign, g)))
      .answer();
  }
  // The lairs a way from here leads into, whose sign shows at its mouth (lurks), and whose keeper the company reckons
  // could end it: never led into, as a room is not whose dwellers could be drawn out of it (Marks.dreaded). What lies
  // in wait cannot be drawn out, so no act there told it: the way on had been said to be held, and led in gold all the
  // same, and the company died of it (OR-10952). But the aim's own way is still led, marked, as into a band heard
  // (Marks.dreaded): withheld, the aim had led s4's lost sister's seeker back to the air shaft from outside, round.
  // Nor into a site whose every fight is so (warded).
  static lairs(campaign: CampaignView,
    exits: readonly { lurks?: boolean; destination: { id: string } }[]): Set<string> {
    return new Set(exits.map(e => e.destination.id).filter((to, i) =>
      (exits[i]!.lurks && this.hostile(campaign, to)) || this.warded(campaign, to)));
  }
  // Whether a room is the way into a site no company like this one has any business in: come to from the open, the
  // first bands past it, as many as these, are each beyond them. The Mint of the Dead, a site for the tenth level a
  // walk from the first town, says so on its milestone; the gold had led a warrior of the fourth on past the
  // warning at their twenty-third move, whose going in wakes an army that marches on the town. The way stands on the
  // page for whoever would go, and the aim's own is still led.
  static readonly first = 3;
  // Each by the first two dozen of its fights at the most (outclassed): played out to the last, the riders and the
  // household of a howe had cost 192 fights a page, wherever the company was (OR-13453). One near the line is taken by
  // the side it lies on so far: held to no business of theirs only where that was past doubt, twenty of 103 such
  // mouths, at forty starts, had lost their warning. What a room holds still bars that room, as far as it takes.
  // from: the place it is come to from, where the company stands or further on its way there (Stranded.shuns).
  static warded(campaign: CampaignView, door: string, from?: string): boolean {
    return this.ward(campaign, door, from).answer();
  }
  // Those bands are counted before any is weighed: a site of fewer is no such site, however its fights would go.
  static ward(campaign: CampaignView, door: string, from = Knowing.here(campaign) ?? ''): OpenQuestion {
    const { byId } = EntityIndex.of(campaign.module.entities);
    if (!SiteOutsides.siteOf(byId, door) || !this.roofed(byId.get(door))
      || this.roofed(byId.get(from))) { return OpenQuestion.no; }
    return PlayerRevision.of(campaign).reading(`warded|${door}`, () => {
      let met: string[] = [];
      for (const room of SiteOutsides.rooms({ world: Guarded.world(campaign), byId }, door)) {
        met = met.concat(this.falling(campaign, room));
        if (met.length >= Guarded.first) {
          return OpenQuestion.every(met.map(g => DangerSense.open(campaign, 'outclassed', g)));
        }
      }
      return OpenQuestion.no;
    });
  }
  // The ways from here, each such way in told by it (ExitRow.warded), for the row to say so and to ask before it is
  // taken (Marks): led to by nothing, it had stood in the blue of the shop beside it, and whoever tried every way of
  // the first town was dead in the menagerie at their eighth act (OR-12231).
  static doors(campaign: CampaignView, exits: ExitRow[], seen: PlayerSnapshot['observations'] = []): ExitRow[] {
    return exits.map(e => {
      if (!this.warded(campaign, e.destination.id)) { return e; }
      // What stands here to say so of that way (`Observe … of` it, or of where it leads, `as sign`: the Mint's
      // signpost), in the words the company reads there.
      const signs = seen.filter(s => s.sign && [e.id, e.destination.id].includes(s.about ?? '')).map(s => s.text);
      return { ...e, warded: true, ...signs.length ? { signs } : {} };
    });
  }
  private static roofed(place?: Entity): boolean {
    return ['indoors', 'underground'].includes(place?.space?.shelter ?? '');
  }
  // Whether a fight beyond the company (DangerSense.beyond, not one it could only be hurt in) holds a place it has not
  // been to, that no act it knows of answers (far).
  static over(campaign: CampaignView, place: string): boolean {
    return this.hold(campaign, place).answer();
  }
  private static hold(campaign: CampaignView, place: string): OpenQuestion {
    return OpenQuestion.some(this.falling(campaign, place).filter(g => !Keepers.answered(campaign, g))
      .map(g => DangerSense.open(campaign, 'beyond', g)));
  }
  // A danger far off (OR-10761; the owner's playtest of 28 December: an aim followed over the map by the gold, and the
  // wyvern at its end killed the party at once). A place across the hex that the aim ends in, not yet been to, held by
  // what the company reckons beyond it (over), or with no way in but among such: said before the journey is led, as a
  // keeper met is, what is nearer leads, and the aim leads again once the company is strong enough. Told as hearsay,
  // never by what holds it, which nobody has seen. The map still goes there by the player's own choice.
  static far(campaign: CampaignView, here: string, places: readonly string[]): string | undefined {
    return PlayerRevision.of(campaign).reading(`far danger|${here}|${places.join()}`, () => {
      const { byId } = EntityIndex.of(campaign.module.entities), recall = CompanyRecall.of(campaign);
      const held = [...new Set(places)].filter(p => !!byId.get(p)?.space && !recall.been(p)
        && Passages.leaves(campaign.module, here, [p]))
        .find(p => !SiteOutsides.open({ world: Guarded.world(campaign), byId }, p,
          x => this.hold(campaign, x).not).answer());
      const site = held && (SiteOutsides.siteOf(byId, held) ?? held);
      const now = CompanySaid.moreNow(CompanySaid.alone(campaign.readout.partyIds));
      return site && `By all they say of ${CompanySenses.label(campaign, site)}, what keeps it is ${now}: `
        + `${Guarded.wants(campaign)}`;
    });
  }
  // What the company wants first, as it is, before what is beyond it (AimGrown.first).
  static wants(campaign: CampaignView): string {
    return AimGrown.first(CompanyLodging.earned(campaign), Companions.full(campaign.readout));
  }
  private static world(campaign: CampaignView) { return campaign.world; }
  // Whether any there would fall on the company, however the fight would go: dwellers not peaceable that do not let
  // it be (the goblins at the adit's crossing, a fight that should be won). What the aim's lead weighs before an act
  // done in place there (AimLeading.weighed).
  static fallOn(campaign: CampaignView, place: string): boolean {
    return Keepers.bands(campaign, place).some(g => !Knowing.tolerates(campaign, g));
  }
  // The first band there that would fall on the company in a fight it could lose or that could end the one who plays
  // (as hostile; a door's dreaded mark), by id: no room to carry one of the company down into (Homeward.way, OR-10022).
  // Struck at first, or, heard and one that falls on whoever comes in, as it would fall on them (Provocation.comes),
  // which is how the row of the way in is reckoned: the dead at the stair's foot, a fair fight begun by the company and
  // a hard one begun by them, had held the way on, marked a danger, under "still to be explored" (OR-12837).
  static dreading(campaign: CampaignView, place: string, of?: (band: string) => boolean):
    string | undefined {
    return this.falling(campaign, place).find(g => (!of || of(g)) && this.asks(campaign, g).answer());
  }
  // Whether there is any, as a question asked beside those of other rooms.
  static asking(campaign: CampaignView, place: string): OpenQuestion {
    return OpenQuestion.some(this.falling(campaign, place).map(g => this.asks(campaign, g)));
  }
  private static asks(campaign: CampaignView, g: string): OpenQuestion {
    const struck = DangerSense.open(campaign, 'asks', g);
    return Provocation.comes(Guarded.world(campaign), g, campaign.playerActor)
      ? OpenQuestion.some([struck, DangerSense.open(campaign, 'coming', g)]) : struck;
  }
  // Any of these: a place the page leads into for no aim while the company is as it is. Never for a band that lets it
  // be (as hostile): the goblins s4's monk had sat down with under the air shaft had shut the whole of the old workings
  // behind them, and he was led away to another country (OR-11676). What is left of a site is read more narrowly, past
  // no such band (dreaded): in the hobs' hold, their parley won, the gold had led by the bell in the side-cave and
  // through the cavern, and the captive was left in his pit.
  static refused(campaign: CampaignView, place: string): boolean {
    return !!this.beyond(campaign, place) || this.hostile(campaign, place) || !!this.dreading(campaign, place);
  }
  // Whether one that warned the company off a place stands there against it still, that an act it knows of answers.
  static parleys(campaign: CampaignView, place: string): boolean {
    return Keepers.at(campaign, place).some(g => !Knowing.tolerates(campaign, g) && Keepers.answered(campaign, g));
  }
  // Said as a need, of the way: "The stair under the lettered flag: the keeper of the vault is beyond it, and beyond
  // the company as it is; more hands, or more seasoning, first."; and of the place it holds, that it is there: "The
  // gate-hall: the eels are beyond it" had led a life past the gate-hall to look for them (OR-12511).
  // A band said as many ("the goblins are there": impatient-presser-v3-1, P79 had "the goblins is").
  // first: what the company wants before them (AimGrown.first: a level earned is taken before more seasoning).
  // felling: a band the company would likely beat, which could end the one who plays in the fight (Guarded.felling):
  // said so, as the band's own row says it, never as beyond the company.
  static said(where: string, keeper: string, how: Held = {}): string {
    const { many = false, felling = false, first = AimGrown.more, past = false, alone = false } = how;
    return `${Guarded.upper(where)}: ${keeper} ${many ? 'are' : 'is'} ${past ? 'beyond it' : 'there'}, and ${felling
      ? this.fell : `beyond ${CompanySaid.asIs(alone)}`}; ${first}`;
  }
  private static readonly fell = 'you could fall in that fight';
  // The same of a room by its id; and where the company stands in it among them, said of them as they are, here
  // (OR-11052: "The sleepers' hall: the wolves are beyond it", said in the sleepers' hall).
  static at(campaign: CampaignView, at: { room: string; here: string }, keeper: string): string {
    const held = Guarded.held(campaign, at.room, keeper), { many, felling, first, alone } = held;
    if (at.room !== at.here) { return Guarded.said(CompanySenses.label(campaign, at.room), keeper, held); }
    return `${Guarded.upper(keeper)} here ${many ? 'are' : 'is'} ${felling ? `no fight to begin as you are: ${this.fell}`
      : `beyond ${CompanySaid.asIs(alone)}`}; ${first}`;
  }
  // How the keeper so named holds a room: many or one, whether it could only fell the one who plays, and what the
  // company wants first.
  static held(campaign: CampaignView, room: string, keeper: string): Required<Omit<Held, 'past'>> {
    const there = Keepers.bands(campaign, room).filter(g => Guarded.named(campaign, g) === keeper);
    return { many: Guarded.many(campaign, keeper), first: Guarded.wants(campaign),
      felling: there.length > 0 && !there.some(g => DangerSense.beyond(campaign, g)),
      alone: CompanySaid.alone(campaign.readout.partyIds) };
  }
  // Whether the keeper so named is a band of more than one (its members as the world counts them).
  static many(campaign: CampaignView, keeper: string): boolean {
    const ids = Object.keys(campaign.readout.inhabitants).filter(g => Guarded.named(campaign, g) === keeper);
    return ids.some(g => (campaign.readout.inhabitants[g]?.length ?? 0) > 1);
  }
  // The way the page leads by, among the ways the company knows (KnownWays): the gold's step, a walk within a site and
  // a journey set out on are laid by it alike, so that none goes back on another (OR-11797: a walk to the shaft bottom
  // had gone round the ore pass, a drop there is no coming back by, through a shaft head a render held; stopped there,
  // the gold went back to the ore pass to go down it, whose walk went round it again).
  // The quickest open the whole of it (past no snare set nor keeper), where there is one; else the quickest the
  // company can take. The gold is never on a way at a risk, so where the quickest had one, nothing led by it, though a
  // clear way went round: in the Delvers' hall, the rune across the way out, the gold had gone further in, and in the
  // next room straight back (OR-10863).
  static way(campaign: CampaignView, from: string, to: (id: string) => boolean, over: Over = {}): Way | undefined {
    const clear = { ...over, clear: true }, open = KnownWays.way(campaign, from, to, clear);
    return open ? this.round(campaign, from, open, clear) ?? open : KnownWays.way(campaign, from, to, over);
  }
  // The first place on it.
  static step(campaign: CampaignView, from: string, to: (id: string) => boolean, over: Over = {}): string | undefined {
    return this.way(campaign, from, to, over)?.legs[0]?.to;
  }
  // Of a way that goes down a drop there is no coming back by, the way round it to the same place; none where it goes
  // down none, where none goes round, or where that goes through a room held by someone who has warned the company off,
  // and is beyond it.
  static round(campaign: CampaignView, from: string, way: Pick<Way, 'legs'>, over: Over = {}): Way | undefined {
    const at = way.legs.at(-1)?.to;
    if (!way.legs.some(l => Ways.single(Guarded.world(campaign), l))) { return undefined; }
    const round = KnownWays.way(campaign, from, id => id === at, { ...over, back: true });
    return round?.legs.some(l => !!this.beyond(campaign, l.to)) ? undefined : round;
  }
  // Why a leg of a journey cannot be gone now, by the rows on offer (LegBars).
  static bars(campaign: CampaignView, leg: Leg, rows: Parameters<typeof LegBars.of>[3]): string | undefined {
    return LegBars.of(this.world(campaign), campaign.playerActor!, leg, rows);
  }
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
}
