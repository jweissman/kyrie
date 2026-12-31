import { EntityIndex, Spatial, type Entity, type Objective } from 'kyr-lang';
import { AimRoute } from './aim-route';
import { AimWaits } from './aim-waits';
import { AimWords } from './aim-words';
import { CompanyRecall } from './company-recall';
import type { GlancePage } from './glance-page';
import { Processes } from '../process';
import { SiteOutsides } from './site-outsides';
import { Stakes } from './stakes';
import { SupplySought } from './supply-sought';
import { Undertakings } from './undertakings';

type At = Pick<GlancePage, 'campaign' | 'screen'>;
// The places and people the aim followed is about, as the company knows of them (GlanceReading): what it names, where
// each of those is, seen or told, and the places that hold them. Which way goes to any of them is WaysLed's.
export class AimPlaces {
  // What the aim followed names, and where the company would go for it: its own names, whoever sells a light where one
  // is wanted (sellers), here, where its words say here; each led to where they stand; by the road it is gone to by.
  static of(at: At, sellers?: Iterable<string> | null): Set<string> {
    const named = new Set([...this.named(at.campaign), ...sellers ?? [], ...this.saidHere(at)]);
    return AimRoute.routed(at.campaign, at.screen, this.inside(at, this.whereabouts(at, named, this.addressed(at))));
  }
  // What the aim followed names (see Undertakings): "your aim" is that one's, and no other's.
  private static named(campaign: At['campaign']): Set<string> {
    const def = Undertakings.followed(campaign);
    // Not the company itself, which an aim's condition names as whoever must get somewhere.
    return new Set([...def ? this.names(campaign, def) : []].filter(id => id !== campaign.playerActor));
  }
  // Whom the aim followed names leads to where they stand, where the company knows the place: the merchant with the
  // corn-store's key, in his shop off the green, had been one face among many, and nothing on the green led to him
  // (the owner's play, 6 November: M19-86).
  // Not where the aim names a place of its own: "ask at the inn" of a debt is the inn, and the creditor named in it had
  // led back to the shop just left with nothing to pay (the owner, 7 November). Where the aim gives their address
  // ("Lothar at Brockfield"), they are sought there until they are seen.
  private static whereabouts({ campaign, screen }: At, ids: Set<string>, addresses: Set<string>): Set<string> {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    if ([...ids].some(id => byId.get(id)?.space?.kind === 'room')) { return ids; }
    const known = new Set([...screen.map.map(p => p.id), ...screen.exits.map(e => e.destination.id)]);
    // Where the company last saw them, or, never seen, the most particular address the aim's words give: never where
    // they went unseen (OR-880), nor the room within the address the world has them in, never told (OR-881).
    const at = [...ids].map(id => CompanyRecall.whereabouts(campaign, screen, id))
      .filter((s): s is string => !!s && known.has(s) && !ids.has(s));
    const unseen = [...ids].some(id => !byId.get(id)?.space && !CompanyRecall.whereabouts(campaign, screen, id));
    const told = unseen ? [...addresses].filter(a => !['region', 'plane'].includes(byId.get(a)?.space?.kind ?? '')
      && ![...addresses].some(b => b !== a && Spatial.ancestry(byId, b).some(e => e.id === a))) : [];
    return at.length || told.length ? new Set([...ids, ...at, ...told]) : ids;
  }
  // An aim at the place a site stands at (the heath the lone tower stands on) is, to a company inside the site, an aim
  // at the site itself: what it asks is in there, not out by the way in. In the crypt under the tower, following
  // "Something is wrong at Lapisspira", the page had led out by the postern (the fresh playtest of 7 November).
  static inside({ campaign, screen }: At, ids: Set<string>): Set<string> {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = SiteOutsides.siteOf(byId, screen.place.id);
    if (!site || ids.has(site)) { return ids; }
    const fronts = this.fronts(campaign, byId, site, screen.place.id);
    return [...ids].some(id => fronts.has(id)) ? new Set([...[...ids].filter(id => !fronts.has(id)), site]) : ids;
  }
  // The places that hold what the aim names (its town, its site), and the outside a site it names is entered from (the
  // ground before Lunalac's door, set out for to bring its reading-glass up): a journey to any of them is toward it.
  // Where the company knows them to be (OR-880).
  static holding({ campaign, screen }: At, named: Set<string>): Set<string> {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return new Set([...named].flatMap(id => {
      const at = CompanyRecall.whereabouts(campaign, screen, id);
      const held = at ? Spatial.ancestry(byId, at).filter(e => !['region', 'plane'].includes(e.space?.kind ?? '')) : [];
      // Only where a site is among them is the land read for its way in.
      return held.flatMap(e => [e.id, ...e.space?.kind === 'site' ? this.fronts(campaign, byId, e.id, at!) : []]);
    }));
  }
  // The places outside a site it is entered from, on the way to this one of its places: to one above the ground, none
  // under it, be it open ground or a house. The stair under the fallen stones comes up in the old woods, and with an
  // aim at their old ride the village's gold set out for the stair, whose only known way on was back through the crypt
  // under the church: round and round (OR-13334); and again to Undley House, a house among those woods, three times
  // down into the crypt with nothing to see by (OR-14008).
  private static fronts(campaign: At['campaign'], byId: Map<string, Entity>, site: string, at: string): Set<string> {
    const doors = [...SiteOutsides.outside(campaign.world, byId, site)];
    const above = at !== site && !this.under(byId, at);
    return new Set(above ? doors.filter(door => !this.under(byId, door)) : doors);
  }
  private static under(byId: Map<string, Entity>, id: string): boolean {
    return byId.get(id)?.space?.shelter === 'underground';
  }
  // Of the journeys toward what the aim names, those to its own places, where there are any, and none to the town they
  // are by: on the Maing road, bound for the turf-hut on Fenvillage Moss, a cleric was led to Fenvillage, with the
  // hut's own journey on the page below it (OR-12903).
  static straight<T extends { id: string }>(going: T[], named: ReadonlySet<string>): T[] {
    const own = going.filter(d => named.has(d.id));
    return own.length ? own : going;
  }
  private static addressed({ campaign, screen }: At): Set<string> {
    const def = Undertakings.followed(campaign);
    return def ? Stakes.addresses(campaign, def, id => CompanyRecall.whereabouts(campaign, screen, id)) : new Set();
  }
  // Where the company stands, where the words of the aim followed say it: "the den in the quarry adit under the old
  // quarry pit", the adit reached, is the aim's place, and its ways on its way (down in thorn's adit nothing had led on
  // to the den, and the gold had gone back up to the pit: OR-326). Never of an aim that only waits (AimWaits.only): a
  // novice at the dead carter's side, his penny down in a Mint for a company of the tenth level, was led in to it, and
  // died in its first room (OR-12492).
  private static saidHere({ campaign, screen }: At): string[] {
    const def = Undertakings.followed(campaign), here = screen.place.id;
    if (!def || AimWaits.only(campaign, def)) { return []; }
    return Processes.of(campaign, def).words.places.includes(here) ? [here] : [];
  }
  // Nor whoever a promise was made to (AimWords.promised): it is kept by its deed, and the way back to them is no step.
  // Asked of the world as it stands, which keeps it (Process.about): kept once for a module, it had gone on naming the
  // shepherd's boy after he came along, never his home, and no row led there for twenty acts (OR-11106).
  private static names(campaign: At['campaign'], def: Objective): Set<string> {
    const about = AimWords.promised(def) ? [] : Processes.of(campaign, def).about;
    return new Set([...about, ...SupplySought.places({ campaign }, def)]);
  }
}
