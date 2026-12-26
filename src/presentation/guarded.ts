import type { CampaignView } from '../campaign-view';
import { EntityIndex, ModuleWriter } from 'kyr-lang';
import { AimGrown } from './aim-grown'; import { CompanyLodging } from './company-lodging';
import { CompanyRecall } from './company-recall';
import { Passages } from './passages';
import { PlayerRevision } from './player-revision';
import { SiteOutsides } from './site-outsides';
import { DangerSense } from './danger-sense';
import { Knowing } from './knowing';
import { Keepers } from '../process';
import { CompanySenses } from './company-senses';

// How a keeper so named holds a way: as many, as one that could only fell the one who plays, and what is wanted first.
interface Held { many?: boolean; felling?: boolean; first?: string }
// What stands between the company and where its aim goes, met there already: a keeper that warned it off, still at
// its post, that the company reckons beyond it (DangerSense: grave or deadly). The World agent's walk of the first
// quarter hour (iscoed, the debt, a warrior): at the sealed vault the keeper warned; the company drew back to the
// undercroft; and the aim's gold led straight back down the stair, and back, and back, never saying the keeper stood
// between. Now the way back in is no step of the aim's (AimContinuity), and the need says why, as a barred way's does
// (Threshold): in the vault itself, engaged, the answer to the keeper is what is offered, the attack among it.
export class Guarded {
  // The keeper beyond a way, by name, where the company has been there, it warns, and it is beyond the company.
  static beyond(campaign: CampaignView, place: string): string | undefined {
    const keeper = Guarded.keeper(campaign, place);
    return keeper && Guarded.named(campaign, keeper);
  }
  // The keeper itself, by id (see beyond).
  static keeper(campaign: CampaignView, place: string): string | undefined {
    const w = Guarded.world(campaign), party = campaign.playerActor;
    if (!party || !w.test(ModuleWriter.call('been', party, place))) { return undefined; }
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
    return (campaign.module.entities.find(e => e.id === keeper)?.name ?? keeper).split(', ')[0]!;
  }
  // Or any band met there whose fights would fell the one who plays as the company stands (OR-412): the page leads
  // into none, and the aim's way back in to it had been led again at once, the weir route's buck rat to and fro.
  // Weighed, never said: read of the forecast alone (there), so that why it changed is kept for the page that says it.
  private static felling(campaign: CampaignView, place: string): string | undefined {
    return Keepers.bands(campaign, place).find(g => !Knowing.tolerates(campaign, g)
      && !!DangerSense.there(campaign, g)?.mortal);
  }
  // Whether a room holds dwellers the page leads into no fight with, as the company would meet them there
  // (DangerSense.shuns: beyond it, or for someone alone one they could fall in; Marks.dreaded at the door; OR-412,
  // OR-2092), so none is the rest of a site still to be gone to (Glance.onward). From the barrow's forecourt the way
  // back in had led toward the south recess, whose robbers' captain held it at the cross-chamber, and from there the
  // way out led back to the forecourt (OR-2430).
  static dreaded(campaign: CampaignView, place: string): boolean {
    return Keepers.bands(campaign, place).some(g => DangerSense.shuns(campaign, g));
  }
  // As dreaded, of those there who would fall on the company: not a band that lets it be (tolerates it: the hobs
  // parleyed with at the hold's mouth, whose cavern is the way on to the bell and the captives).
  static hostile(campaign: CampaignView, place: string): boolean {
    return Keepers.bands(campaign, place).some(g => !Knowing.tolerates(campaign, g)
      && DangerSense.shuns(campaign, g));
  }
  // As hostile, of a band there that gives no warning first (Keepers.unwarning).
  static besets(campaign: CampaignView, place: string): boolean {
    return Keepers.unwarning(campaign, place)
      .some(g => !Knowing.tolerates(campaign, g) && DangerSense.shuns(campaign, g));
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
  static warded(campaign: CampaignView, door: string): boolean {
    const { byId } = EntityIndex.of(campaign.module.entities);
    if (!SiteOutsides.siteOf(byId, door) || !this.roofed(campaign, door)
      || this.roofed(campaign, Knowing.here(campaign))) { return false; }
    return PlayerRevision.of(campaign).reading(`warded|${door}`, () => {
      let met = 0;
      for (const room of SiteOutsides.rooms({ world: Guarded.world(campaign), byId }, door)) {
        const bands = Keepers.bands(campaign, room).filter(g => !Knowing.tolerates(campaign, g));
        if (!bands.every(g => DangerSense.beyond(campaign, g))) { return false; }
        met += bands.length;
        if (met >= Guarded.first) { return true; }
      }
      return false;
    });
  }
  private static roofed(campaign: CampaignView, place?: string): boolean {
    const space = EntityIndex.of(campaign.module.entities).byId.get(place ?? '')?.space;
    return ['indoors', 'underground'].includes(space?.shelter ?? '');
  }
  // Whether a fight beyond the company (DangerSense.beyond, not one it could only be hurt in) holds a place it has not
  // been to, that no act it knows of answers (far).
  static over(campaign: CampaignView, place: string): boolean {
    return Keepers.bands(campaign, place).some(g => !Knowing.tolerates(campaign, g)
      && DangerSense.beyond(campaign, g) && !Keepers.answered(campaign, g));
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
        .find(p => !SiteOutsides.open({ world: Guarded.world(campaign), byId }, p, x => !Guarded.over(campaign, x)));
      const site = held && (SiteOutsides.siteOf(byId, held) ?? held);
      return site && `By all they say of ${CompanySenses.label(campaign, site)}, what keeps it is more than `
        + `the company can take as it stands: ${AimGrown.first(CompanyLodging.earned(campaign))}`;
    });
  }
  private static world(campaign: CampaignView) { return campaign.world; }
  // Whether any there would fall on the company, however the fight would go: dwellers not peaceable that do not let
  // it be (the goblins at the adit's crossing, a fight that should be won). What the aim's lead weighs before an act
  // done in place there (AimLeading.weighed).
  static fallOn(campaign: CampaignView, place: string): boolean {
    return Keepers.bands(campaign, place).some(g => !Knowing.tolerates(campaign, g));
  }
  // The first band there that would fall on the company in a fight it could lose or that could end the one who plays
  // (as hostile; a door's dreaded mark), by id: no room to carry one of the company down into (AimCare.past, OR-10022).
  static dreading(campaign: CampaignView, place: string): string | undefined {
    return Keepers.bands(campaign, place).find(g => !Knowing.tolerates(campaign, g)
      && DangerSense.asks(campaign, g));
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
  // the company as it is; more hands, or more seasoning, first."
  // A band said as many ("the goblins are beyond it": impatient-presser-v3-1, P79 had "the goblins is").
  // first: what the company wants before them (AimGrown.first: a level earned is taken before more seasoning).
  // felling: a band the company would likely beat, which could end the one who plays in the fight (Guarded.felling):
  // said so, as the band's own row says it, never as beyond the company.
  static said(way: string, keeper: string, how: Held = {}): string {
    const { many = false, felling = false, first = AimGrown.more } = how;
    return `${Guarded.upper(way)}: ${keeper} ${many ? 'are' : 'is'} beyond it, and ${felling ? this.fell
      : 'beyond the company as it is'}; ${first}`;
  }
  private static readonly fell = 'you could fall in that fight';
  // The same of a room by its id; and where the company stands in it among them, said of them as they are, here
  // (OR-11052: "The sleepers' hall: the wolves are beyond it", said in the sleepers' hall).
  static at(campaign: CampaignView, at: { room: string; here: string }, keeper: string): string {
    const held = Guarded.held(campaign, at.room, keeper), { many, felling, first } = held;
    if (at.room !== at.here) { return Guarded.said(CompanySenses.label(campaign, at.room), keeper, held); }
    return `${Guarded.upper(keeper)} here ${many ? 'are' : 'is'} ${felling ? `no fight to begin as you are: ${this.fell}`
      : 'beyond the company as it is'}; ${first}`;
  }
  // How the keeper so named holds a room: many or one, whether it could only fell the one who plays, and what the
  // company wants first.
  static held(campaign: CampaignView, room: string, keeper: string): Required<Held> {
    const there = Keepers.bands(campaign, room).filter(g => Guarded.named(campaign, g) === keeper);
    return { many: Guarded.many(campaign, keeper), first: AimGrown.first(CompanyLodging.earned(campaign)),
      felling: there.length > 0 && !there.some(g => DangerSense.beyond(campaign, g)) };
  }
  // Whether the keeper so named is a band of more than one (its members as the world counts them).
  static many(campaign: CampaignView, keeper: string): boolean {
    const ids = Object.keys(campaign.readout.inhabitants).filter(g => Guarded.named(campaign, g) === keeper);
    return ids.some(g => (campaign.readout.inhabitants[g]?.length ?? 0) > 1);
  }
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
}
