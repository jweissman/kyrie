import { PresenterNode } from './presenter-graph';
import { DeclaredReads, type Predicate, type World, EntityIndex, Spatial, type Entity } from 'kyr-lang';
import { Knowing } from './knowing';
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
    for (const post of this.posts.of(campaign.world, campaign.playerActor ?? 'party')) {
      const where = CompanyRecall.where(campaign, post), town = where && this.town(byId, where);
      if (town) { return town; }
    }
    return been ? [...VisitedPlaces.of(campaign, campaign.playerActor ?? 'party')]
      .map(id => this.town(byId, id)).find(Boolean) : undefined;
  }
  // Keep the declared posts while the same facts name their givers. The company's
  // recollection of a post changes independently as it travels.
  private static readonly posts = new PresenterNode<string, string[]>('posted leads', { read: CompanyBed.signs });
  private static signs(this: void, world: World, actor: string): string[] {
    const leads = new Set(DeclaredReads.optional(world, 'askedOf').map(r => r.args[0]!));
    if (!leads.size) { return []; }
    return (world.module.observations ?? []).flatMap(o => o.aspect === 'sign' && o.about
      && CompanyBed.posted(o.when, leads, actor) ? [o.about] : []);
  }
  // The sign is up until the company knows the lead that names whom to ask.
  private static posted(p: Predicate, leads: Set<string>, actor: string): boolean {
    if (p.kind === 'and') { return this.posted(p.left, leads, actor) || this.posted(p.right, leads, actor); }
    return p.kind === 'not' && p.value.kind === 'call' && p.value.name === 'knows'
      && p.value.args[0] === actor && leads.has(p.value.args[1]!);
  }
  private static town(byId: Map<string, Entity>, id: string): string | undefined {
    return Spatial.ancestry(byId, id).find(e => e.space?.kind === 'settlement')?.id;
  }
  // Who gives care where the company stands (services.kyr's offers: a healer's dressing, a host's bed), and what: the
  // world's one answer to where the company can be healed or rest here, which the banner's care (AimCare), the gold
  // (way) and the talk's rows (TradeUse.care) agree with (CareClaims, OR-10190).
  static here(campaign: Campaign): { who: string; service: string; kind: 'healing' | 'lodging' }[] {
    return Knowing.caring(campaign);
  }
  // The way toward help from here: a healer's dressing (services.kyr's take_healing, asked within the talk with them,
  // as for one hurt); else a way or journey to where a healer is; else the journey into the first town, the scene's own
  // where it lays one (Itineraries.aimed lays it while one is down), though no reason of the aim's makes it a candidate
  // (Affordances.journeys: only to where the aim names).
  static way(campaign: Campaign, screen: Screen, cands: Candidate[]): Candidate | undefined {
    const open = cands.filter(c => !c.barred), home = this.home(campaign), healers = CompanySenses.healers(campaign);
    const ways = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    const laid = home ? (screen.destinations ?? []).find(d => d.id === home) : undefined;
    return this.had(open, /^take_healing\(/) ?? open.find(c => healers.has(this.to(c, ways) ?? ''))
      ?? this.had(open, /^take_lodging(_guest)?\(/)
      ?? open.find(c => c.kind === 'travel' && !!home && this.to(c, ways) === home)
      ?? (laid ? { choice: `travel:${laid.id}`, command: `travel:${laid.id}`, kind: 'travel', order: 0,
        label: `Set out for ${laid.name}`, minutes: laid.minutes, marks: [], whys: [] } : undefined);
  }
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
