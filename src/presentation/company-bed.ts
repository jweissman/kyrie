import { EntityIndex, Spatial, type Entity } from 'kyr-lang';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import type { CampaignView } from '../campaign-view';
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
  static home(campaign: CampaignView, byId: Map<string, Entity> = EntityIndex.of(campaign.module.entities).byId,
    been = true): string | undefined {
    for (const post of Knowing.postedLeads(campaign)) {
      const where = CompanyRecall.where(campaign, post), town = where && this.town(byId, where);
      if (town) { return town; }
    }
    return been ? [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')]
      .map(id => this.town(byId, id)).find(Boolean) : undefined;
  }
  private static town(byId: Map<string, Entity>, id: string): string | undefined {
    return Spatial.ancestry(byId, id).find(e => e.space?.kind === 'settlement')?.id;
  }
  // Who gives care where the company stands (services.kyr's offers: a healer's dressing, a host's bed), and what: the
  // world's one answer to where the company can be healed or rest here, which the banner's care (AimCare), the gold
  // (way) and the talk's rows (TradeUse.care) agree with (CareClaims, OR-10190).
  static here(campaign: CampaignView): { who: string; service: string; kind: 'healing' | 'lodging' }[] {
    return Knowing.caring(campaign);
  }
  // The way toward help from here: a healer's dressing (services.kyr's take_healing, asked within the talk with them,
  // as for one hurt), or a host's bed, through whose night the fallen are tended as well (DR-366); else a way or
  // journey to where a healer is; else the journey into the first town, the scene's own
  // where it lays one (Itineraries.aimed lays it while one is down), though no reason of the aim's makes it a candidate
  // (Affordances.journeys: only to where the aim names).
  // cures: none but a bed, where it is a night that is wanted.
  static way(campaign: CampaignView, screen: Screen, cands: Candidate[], cures = true): Candidate | undefined {
    const open = cands.filter(c => !c.barred), home = this.home(campaign);
    const healers = cures ? CompanySenses.healers(campaign) : new Set<string>();
    const ways = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    const laid = home ? (screen.destinations ?? []).find(d => d.id === home) : undefined;
    return (cures ? this.had(open, /^take_healing\(/) : undefined)
      ?? this.had(open, /^take_lodging(_guest|_on_word|_owed)?\(/)
      // Or worked for, by a company with no coin (s0's Wenna, down at the shrine, had no bed known to her there).
      ?? this.had(open, /^work_keep\(/)
      ?? open.find(c => healers.has(this.to(c, ways) ?? ''))
      ?? this.told(campaign, open, ways, healers)
      ?? open.find(c => c.kind === 'travel' && !!home && this.to(c, ways) === home)
      ?? (laid ? { choice: `travel:${laid.id}`, command: `travel:${laid.id}`, kind: 'travel', order: 0,
        label: `Set out for ${laid.name}`, minutes: laid.minutes, marks: [], whys: [] } : undefined);
  }
  // The way toward a healer the company was told of when it asked after one (services.kyr's toldWhere; DR-528): its
  // first step from here by the ways it knows, else toward the place one way on from the nearest it has been in
  // (KnownWays.told), as an aim is led to a place only told of.
  private static told(campaign: CampaignView, open: Candidate[], ways: Map<string, string>, healers: Set<string>):
    Candidate | undefined {
    const told = [...Knowing.toldPlaces(campaign)].filter(p => healers.has(p)), here = Knowing.here(campaign);
    if (!here || !told.length || told.includes(here)) { return undefined; }
    const first = KnownWays.first(campaign, here, id => told.includes(id), { able: true })
      ?? told.flatMap(p => KnownWays.told(campaign, p)?.to ?? [])
        .flatMap(next => KnownWays.first(campaign, here, id => id === next, { able: true }) ?? [])[0];
    return first ? open.find(c => this.to(c, ways) === first) : undefined;
  }
  // Somebody here to ask where one is, in talk with them: nobody tends the company where it stands, and it knows of
  // nobody who would.
  static asking(open: Candidate[]): Candidate | undefined { return this.had(open, /^ask_after\(/); }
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
  private static to(c: Candidate, ways: Map<string, string>): string | undefined {
    return c.exit ? ways.get(c.exit) : /^travel:(.+)$/.exec(c.choice)?.[1];
  }


}
