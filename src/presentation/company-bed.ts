import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import type { Campaign } from '../campaign/campaign';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import type { Candidate } from './promotion';
import type { Screen } from './screen-types';
import { VisitedPlaces } from './visited-places';

// Where help is for one of the company who lies senseless (OR-6020): the first town, where the notice on the well-post
// is, a healer, a shrine's pallet and an inn, where the company has seen it (OR-881); and the way toward a healer from
// here. The scene lays the journey there beside the aim's while one is down (Itineraries.bed), and the aim's gold
// leads by it (AimCare).
export class CompanyBed {
  // been: else the first town the company has been in (s0's first town has no well-post by that name).
  static home(campaign: Campaign, byId: Map<string, Entity> = EntityIndex.of(campaign.module.entities).byId,
    been = true): string | undefined {
    const post = campaign.module.entities.find(e => /_u_notice_post$/.test(e.id))?.id;
    const posted = post ? this.town(byId, CompanyRecall.where(campaign, post) ?? '') : undefined;
    return posted ?? (been ? [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')]
      .map(id => this.town(byId, id)).find(Boolean) : undefined);
  }
  private static town(byId: Map<string, Entity>, id: string): string | undefined {
    return Spatial.ancestry(byId, id).find(e => e.space?.kind === 'settlement')?.id;
  }
  // The way toward help from here: a healer's dressing (services.kyr's take_healing, asked within the talk with them,
  // as for one hurt); else a way or journey to where a healer is; else the journey into the first town, the scene's own
  // where it lays one (Itineraries.aimed lays it while one is down), though no reason of the aim's makes it a candidate
  // (Affordances.journeys: only to where the aim names).
  // dying: someone down whose wounds are not bound, whom a night's sleep could kill (AimCare.dying): a healer only.
  static way(campaign: Campaign, screen: Screen, cands: Candidate[], dying = false): Candidate | undefined {
    // Only where the company can pay for the help: a healer whose fee it cannot meet had been led to and away from
    // again (the hole on s0, 8 December: see below).
    const open = cands.filter(c => !c.barred), home = this.home(campaign), purse = CompanySenses.purse(campaign);
    const healers = CompanySenses.healers(campaign, purse);
    const ways = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    const laid = home ? (screen.destinations ?? []).find(d => d.id === home) : undefined;
    return open.find(c => [c.command, c.for].some(x => /^take_healing\(/.test(x ?? '')))
      // Else a bed here (a shrine's pallet, an inn's room: a night under a roof mends whoever lies senseless, once
      // their wounds are bound; unbound, it could kill them), or the talk with whoever heals, or gives a bed, here, for
      // what the purse holds, in which either is asked. At the shrine of Lugh, a drummer senseless and the binding not
      // come off, the care had said "no way to a bed or a healer is known from here" beside its pallet and its keeper,
      // so the aim's gold led away to the army's road, where the care led back to the shrine, a healer's place: four
      // times round (the hole on s0, 8 December).
      ?? (dying ? undefined : open.find(c => [c.command, c.for].some(x => /^take_lodging(_guest)?\(/.test(x ?? ''))))
      ?? open.find(c => /#talk$/.test(c.choice)
        && CompanySenses.helps(campaign, c.choice.slice(0, -'#talk'.length), { purse, bed: !dying }))
      ?? open.find(c => healers.has(this.to(c, ways) ?? ''))
      ?? open.find(c => c.kind === 'travel' && !!home && this.to(c, ways) === home)
      ?? (laid ? { choice: `travel:${laid.id}`, command: `travel:${laid.id}`, kind: 'travel', order: 0,
        label: `Set out for ${laid.name}`, minutes: laid.minutes, marks: [], whys: [] } : undefined);
  }
  private static to(c: Candidate, ways: Map<string, string>): string | undefined {
    return c.exit ? ways.get(c.exit) : /^travel:(.+)$/.exec(c.choice)?.[1];
  }


}
