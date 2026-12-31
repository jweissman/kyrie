import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import { type Entity, EntityIndex, Spatial, ItemNames } from 'kyr-lang';
import { Undertakings } from './undertakings';
import { Means, type Lead } from './means';
import { CompanyRecall } from './company-recall';
import { WayNames } from './way-names';
import { KnownWays } from './known-ways';
import { WayOut } from './way-out';
import { Words } from './words';

// The threshold of the place the followed aim is about: what bars the way on, and the ways that leave it.
export class Threshold {
  // A way on not yet taken, in a site or a place the aim names, that nothing open crosses and something barred would:
  // what that would take, said with what the company needs. A ranger alone at Ironkeep's portcullis had found push,
  // pull, listen and search all empty, and only the way out, while heaving it up needed brawn and the breach in the
  // curtain wall climbing or rope, said nowhere (the terminal's human session, 15 November).
  // With who sells what it needs, where the world says (Means): "…: needs climbing or a coil of rope; Orm Ashby
  // sells a coil of rope".
  static barred(screen: Screen, named: Set<string>, campaign?: CampaignView): string[] {
    const ways = this.ways(screen, named, campaign);
    const leads = campaign && ways.length ? Means.leads(campaign, screen, new Set(ways.map(e => e.id))) : [];
    const all = campaign?.module.entities;
    return ways.flatMap(e => {
      const barred = e.acts.find(a => a.disabled), way = Threshold.upper(e.way ?? e.name);
      const from = leads.find(l => l.way === e.id)?.from[0], kind = from && campaign?.catalog.find(from.kind)?.name;
      const who = from && EntityIndex.of(all!).byId.get(from.seller)?.name;
      const had = who && kind ? `; ${Words.seller(who)} sells ${ItemNames.called(kind)}` : '';
      if (barred) { return [`${barred.label === 'Go' ? way : barred.label}: ${this.clause(barred.disabled!, all)}${had}`]; }
      return !e.acts.length && e.blocked ? [`${way}: ${this.clause(e.blocked, all)}${had}`] : [];
    });
  }
  // The same, typed, for every client and pin: each barred way on, what it needs, and who has it (Glance's leads).
  static leads(campaign: CampaignView, screen: Screen, named: Set<string>): { leads?: Lead[] } {
    const ways = this.ways(screen, named, campaign);
    const leads = ways.length ? Means.leads(campaign, screen, new Set(ways.map(e => e.id))) : [];
    return leads.length ? { leads } : {};
  }
  // In a town, a barred way at the place the aim names is the aim's only where it goes toward something the aim names
  // (the corn-store's padlock, said at Porthalen's landing as the need of the reeve's claim, which names the landing
  // and nothing behind that door: S3-0, GR-11); in a site every way on not yet taken is.
  private static ways(screen: Screen, named: Set<string>, campaign?: CampaignView): Screen['exits'] {
    const site = screen.path.some(p => p.kind === 'site'), at = named.has(screen.place.id);
    if (!at && !site && !campaign) { return []; }
    // Or, been by before or not, the one way out from here that the company could take if it had what it wants.
    const out = campaign && WayOut.wanting(campaign, screen.place.id);
    return screen.exits.filter(e => (!e.visited || e.destination.id === out) && !e.crosses
      && !e.acts.some(a => a.moves && !a.disabled)
      && (e.acts.some(a => a.disabled) || (!e.acts.length && !!e.blocked && !this.scenic(campaign, screen, e)))
      && (site || !campaign || (at && this.toward(campaign, screen, named, e.destination.id))
        || this.into(campaign, e.destination.id)));
  }
  // Whether what bars a way is scenery: nothing a company could try, and told by the scene itself. A forge whose floor
  // is turned from four of its bridges had said of each that the fire was in the way (OR-13736).
  private static scenic(campaign: CampaignView | undefined, screen: Screen, e: Screen['exits'][number]): boolean {
    const bar = campaign && KnownWays.bar(campaign, screen.place.id, e.destination.id);
    return !!bar && EntityIndex.of(campaign.module.entities).byId.get(bar)?.type === 'scenery';
  }
  // Whether a way goes to a place the aim names, or to where the company knows something it names to lie or stand
  // (OR-881: never where it stands unseen).
  private static toward(campaign: CampaignView, screen: Screen, named: Set<string>, to: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return named.has(to) || [...named].some(id => id !== screen.place.id
      && [id, CompanyRecall.where(campaign, id) ?? ''].some(at => Spatial.ancestry(byId, at).some(a => a.id === to)));
  }
  // Or, wherever the company stands, a way into the site of a place the aim is to come to or find something in
  // (OR-8980: at Cloudtower's foot the broken stair to the door, wanting climbing or a coil of rope, is the only way
  // toward the ring-room above, and was said nowhere; the lead there is whoever sells what opens it, AimMeans).
  private static into(campaign: CampaignView, to: string): boolean {
    const byId = EntityIndex.of(campaign.module.entities).byId, site = this.site(byId, to);
    const { searched, reached } = Undertakings.waits(campaign);
    return !!site && [...searched, ...reached].some(p => this.site(byId, p) === site);
  }
  private static site(byId: Map<string, Entity>, id: string): string | undefined {
    return Spatial.ancestry(byId, id).find(e => e.space?.kind === 'site')?.id;
  }
  // "Needs brawn: no one in the company can use it now." and "You would need climbing or a coil of rope." alike.
  // Where two ways go there, both barred, what each wants (Passages): the climb past a portal stone wanted a rope, and
  // the page had left off at "Or by the gap over the portal stone" (OR-12212).
  private static clause(reason: string, entities?: readonly Entity[]): string {
    const [first, ...round] = reason.split(/ Or by (?=[^:.]+: )/);
    return [this.wants(first!, entities), ...round.map(by => { const at = by.indexOf(': ');
      return `or by ${by.slice(0, at)}: ${this.wants(this.upper(by.slice(at + 2)), entities)}`; })].join('; ');
  }
  private static wants(reason: string, entities?: readonly Entity[]): string {
    const said = (reason.split(':')[0] ?? reason).replace(/\.$/, '');
    return WayNames.clause(said.replace(/^(Needs|You would need)\b/, 'needs'), entities);
  }
  private static upper(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
  // Where the company stands at a place the followed aim names, or inside the site it names something in: the ways
  // that leave it (not those further in). There, a grave choice is the place's real business, promoted into the four
  // with its grave mark and no gold, and the way back out is not gilded: gold is the next step of what is followed, and
  // leaving is not that (the lead's ruling, 15 November, on Mistlake's speaking door: push, pull and listen spent, the
  // four had been the way out to the woods, a wait and a spell, the riddle's words buried in the rest).
  static leaving(campaign: CampaignView, screen: Screen, named: Set<string>): Set<string> | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId, here = screen.place.id;
    const sites = new Set([...named].flatMap(id => {
      const at = CompanyRecall.where(campaign, id);
      return at ? Spatial.ancestry(byId, at).filter(e => e.space?.kind === 'site').map(e => e.id) : [];
    }));
    const scope = named.has(here) ? here : screen.path.find(p => p.kind === 'site' && sites.has(p.id))?.id;
    if (!scope) { return undefined; }
    return new Set(screen.exits.filter(e => !e.destination.underground && !['enter', 'descend'].includes(e.transition)
      && !Spatial.ancestry(byId, e.destination.id).some(a => a.id === scope)).map(e => e.id));
  }
}
