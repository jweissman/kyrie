import { EntityIndex, Spatial } from 'kyr-lang';
import { Owed } from '../narrative/owed';
import { PlaceShelter } from '../place-shelter';
import { AimLeading } from './aim-lead';
import { AimSought } from './aim-sought';
import { CompanyLodging } from './company-lodging';
import type { GlancePage } from './glance-page';
import type { Promoted } from './glance-types';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { Laden } from './laden';
import { LedUnchosen } from './led-unchosen';
import { Promotion, type Candidate } from './promotion';
import { Served } from './served';
import { VisitedPlaces } from './visited-places';

type Town = Pick<GlancePage, 'campaign' | 'screen'>;

// What the company needs of a town is had before its aim takes it out of there again (OR-13283): what it is owed here,
// then the sale of what it found, then food for the way below, where its pack has none (stores), then a bed, where one
// of it is under three quarters of their hit points, or weary, or has a level to take. Each is a row of the page
// before the aim's gold, whoever here pays, buys, sells or lets a bed, or the way to them; and the gold is the next.
// Three lives out of six had gone out again with a bounty unclaimed, a friend at five of eight and a bed kept for them
// for nothing, and a town used a press at a time took thirty presses.
// Only what this town can meet now: a bed the company can pay for, a buyer with the coin (Laden, CompanyLodging). Not
// while something presses, and is led before the aim itself: a danger, a warning, an answer owed, somebody down or to
// be taken home, an aim that the day would take. (A trader's own question, led after the bed, had kept his sale from
// standing before it: a warrior with sixteen finds went to the bed, back to sell them and to the bed again, twice.)
// Nor for ever: a row left standing here as long as any may be comes after the gold.
export class TownFirst {
  // Whether the company stands in a town, out of the ruins and the woods that are its ground.
  private static stands({ screen }: Town): boolean { return this.streets(screen.path.map(space => ({ space }))); }
  static streets(path: readonly { space?: { kind: string } | undefined }[]): boolean {
    return path.some(p => p.space?.kind === 'settlement') && !path.some(p => p.space?.kind === 'site');
  }
  // Whether its next step goes out of the town or down under it, or it has none.
  private static leaving(town: Town): boolean {
    const { campaign, screen } = town, next = AimLeading.at(campaign, screen)?.next ?? [];
    const { to, out } = CompanyLodging.setting(campaign, screen.place.id, next);
    return !to || out || !!AimSought.site(EntityIndex.of(campaign.module.entities).byId, to);
  }
  // Whether that step is made under the open sky, out of the town: at night a bed the company can pay for comes before
  // it, over the hills and to the woods that are the town's own ground alike. A thief with 204 coin was led out to the
  // woods at midnight past a bed the same page offered (29 December, OR-13428). What lies under the town is as dark by
  // day.
  private static abroad({ campaign, screen: { place: { id: here } }, screen }: Town): boolean {
    const { to } = CompanyLodging.setting(campaign, here, AimLeading.at(campaign, screen)?.next ?? []);
    const legs = to ? KnownWays.way(campaign, here, id => id === to)?.legs.map(l => l.to) : [];
    const { byId } = EntityIndex.of(campaign.module.entities);
    return legs ? legs.some(id => PlaceShelter.of(campaign, id) === 'outdoors'
      && !this.streets(Spatial.ancestry(byId, id))) : !this.under(campaign, to!);
  }
  // Food for the way below, where it is sold: to be bought here, or gone for, a step away. A company eats within the
  // hour of each going down (needs.kyr's hungryWork), and was led to food only once it was hungry: it bought one
  // ration, ate it over the counter and went down again with none, and of fifteen goings down in five days s0's warrior
  // came up from seven with no room seen that he had not seen before (28 December). Gone for with none in the pack,
  // and bought for two trips while whoever sells it is by. Never before the first going down, which waits on no shop.
  // lots: a hungry one buys for those trips with its meal, at one press (OR-13425).
  private static readonly trips = 2;
  static stores(town: Town): { food?: string; bare?: true; lots?: true } {
    const { campaign, screen } = town, { expedition, purse, place } = screen;
    if (purse.uncounted || purse.rations >= this.trips || !this.stands(town)) { return {}; }
    if (expedition.hungry) { return this.below(town) ? { lots: true } : {}; }
    const sold = Knowing.provisions(campaign), here = sold.has(place.id);
    const food = here || purse.rations ? undefined : CompanyLodging.near(screen).find(d => sold.has(d.id))?.id;
    return !(here || food) || !this.below(town) ? {} : { bare: true, ...food ? { food } : {} };
  }
  // Whether its aim goes under the ground, and it has been there: it knows by then what going down is.
  private static below({ campaign, screen }: Town): boolean {
    if (!Knowing.eats(campaign)) { return false; }
    const lead = AimLeading.at(campaign, screen);
    const way = lead ? [...AimLeading.along(campaign, lead, screen.place.id), ...lead.next] : [];
    return [way, [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')]].every(at => at.some(id => this.under(campaign, id)));
  }
  private static under(campaign: Town['campaign'], place: string): boolean {
    return PlaceShelter.of(campaign, place) === 'underground';
  }
  // And whoever owes it something here, beside it, is spoken to before the aim's walk across the town: kite's cleric
  // had gone by the surveyor's son into the inn, out by another way, and never come past him again (OR-14247).
  static led(acts: Promoted[], page: GlancePage): Promoted[] {
    const at = acts.findIndex(a => a.continues), gold = acts[at], bed = !!gold?.whys?.includes('night');
    const before = gold ? acts.slice(0, at + 1) : acts;
    if (!this.stands(page) || page.s.down || before.some(a => Laden.first.has(a.why)) || Laden.stopped(page)
      || Laden.presses(page) || (gold && !bed && !this.goes(gold))) { return acts; }
    const leaves = !gold || bed || this.leaving(page);
    const rows = this.rows(page, gold, bed).filter(a => !LedUnchosen.stood(page.campaign, page.here, a)
      && (leaves || (a.why === 'owed' && !this.goes(a))));
    // (With none of these, setting out, the page is four acts still.)
    if (!rows.length && !leaves) { return acts; }
    const had = new Set(rows.flatMap(a => [a.choice, a.command]));
    // The aim's gold among the four still, whatever else gives way.
    const rest = acts.filter(a => !this.doing(a).some(k => had.has(k))), room = Promotion.all - rows.length;
    const kept = rest.slice(0, room), aim = rest.slice(room).find(a => a.continues);
    const others = aim ? [...kept.slice(0, -1), aim] : kept;
    // A bed that is the aim's gold, made here, comes before what is a walk off (rows).
    const n = bed && !this.goes(gold!) ? rows.filter(a => !this.goes(a)).length : rows.length;
    const lain = n < rows.length ? others.findIndex(a => a.continues) + 1 : 0;
    return [...rows.slice(0, n), ...others.slice(0, lain), ...rows.slice(n), ...others.slice(lain)];
  }
  // What a row does, and a talk, what it is led for: "Talk to Kynes" had stood beside "Ask Kynes what the waterfront is
  // saying", one act in two rows of the four (OR-14272).
  private static doing(a: Promoted): string[] {
    return [a.choice, a.command, a.inside?.find(i => !i.borne)?.command].filter(k => k !== undefined);
  }
  private static goes(a: Promoted): boolean { return !!(a.exit ?? a.command?.startsWith('travel:')); }
  // bed: the aim's gold is the bed already. A way gone by before there was anything to go that way for (LedUnchosen) is
  // led now for what is needed there: for how long is this rule's own to say (stood).
  // One way is one row: food is had where the sale is, or the light the aim's gold goes for, once the company is there.
  // And one that is the aim's step already is that step still, and gold: home with all it could carry, a company's gold
  // was the way to the sale, and that way led as the sale's had left no gold on the page.
  // What is to be had here comes before what is a walk off, in that order each: beside a bed in the church, talirawe's
  // mage with a friend hurt was led out to the gate with one string of beads, and back over the green to the bed, five
  // presses at each of two homecomings (OR-13805).
  private static rows(page: GlancePage, gold: Promoted | undefined, bed: boolean): Promoted[] {
    const { needs } = page.reading, open = page.rows.led.filter(c => !c.barred && !c.held && !c.spent);
    // Or, of a buyer who will not deal with them yet, what brings him round.
    const sale = needs.sale ? Laden.row(open, needs.sale, page.here)
      : needs.shut ? open.find(c => !!c.sale) : undefined;
    const owed = open.find(c => this.due(page, c.leaves?.owed))
      ?? open.find(c => ['way', 'travel'].includes(c.kind) && c.whys.includes('owed'));
    const tired = !bed && (needs.weary || needs.hurt.size > 0 || page.screen.party.some(CompanyLodging.grown)
      || (needs.night && !!gold && CompanyLodging.payable(page.campaign) && this.abroad(page)));
    // What feeds a company with none in its pack is had with the coin of the sale, and by whoever buys, most often.
    const food = needs.bare ? open.find(c => c.leaves?.hungry) ?? open.find(c => c.whys.includes('hungry')) : undefined;
    const abed = tired ? open.find(c => c.leaves?.night) ?? open.find(c => c.whys.includes('night')) : undefined;
    return [...owed ? [this.for(owed, 'owed')] : [], ...sale ? [Promotion.ledFor(sale, 'spoils', ['spoils', ...sale.whys])] : [],
      ...food && food.choice !== gold?.choice ? [this.for(food, 'hungry')] : [],
      ...abed ? [this.for(abed, 'night')] : []].map(a => Served.of(a, page)).map(a => a.choice === gold?.choice ? gold : a)
      .filter((a, i, all) => all.findIndex(b => b.choice === a.choice) === i)
      .toSorted((a, b) => Number(this.goes(a)) - Number(this.goes(b)));
  }
  // Owed for something done: a job on offer, its first coin in hand, is a row like any other.
  private static due({ campaign }: Town, act: string | undefined): boolean {
    return !!act && Owed.due(campaign.module, act.replace(/\(.*$/, ''));
  }
  private static for(c: Candidate, why: 'owed' | 'hungry' | 'night'): Promoted {
    const act = c.leaves?.[why];
    // Whatever else that act is led for, its colours with it: a letter owed that carries the aim on too was green alone
    // in the four, and green and blue in the talk it is given in (DR-008; the thread census, s0's order).
    const whys = act ? c.whys.filter(w => w !== why && c.leaves![w] === act) : [];
    return Promotion.ledFor(act ? { ...c, for: act } : c, why, [why, ...whys]);
  }
}
