import type { CampaignView } from '../campaign-view';
import { ItemNames, type Objective, type Operator } from 'kyr-lang';
import { type ChainLink, type ProcessChain, Processes, WayFinds } from '../process';
import type { Answer } from './aim-answer';
import type { AimCase } from './aim-case';
import { AimInstead } from './aim-instead';
import type { AimLead } from './aim-lead';
import { CompanyRecall } from './company-recall';
import { CompanySenses } from './company-senses';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { Means } from './means';
import { PlayerRevision } from './player-revision';
import type { Stand } from './stand';
import { Undertakings } from './undertakings';

// A step of the aim's chain that the company can take: the place it is taken at (none: wherever it stands), whoever
// sells the thing it is, and that thing's kind.
interface Placed { link: ChainLink; at?: string; seller?: string }
interface Chained { steps: readonly Placed[]; lacks: readonly (readonly string[])[] }

// What the aim followed wants done or had first, where no act would end it yet (ProcessWaits.chain, OR-11332), as far
// as the company knows where that is: the makings of the supper put in the pot, then the pot cooked, and then the
// supper; each made or fetched where it can be, the nearest thing wanted before the way back with it. Where some of it
// is to be had nowhere the company knows and can go to, nothing is led toward the rest, and that is said: a supper
// half made for want of a fish leads nobody on.
export class AimChain {
  static of(campaign: CampaignView, def = Undertakings.followed(campaign)): Chained | undefined {
    const chain = def && Processes.of(campaign, def).waitsOn.chain;
    if (!def || !chain) { return undefined; }
    // What the company knows is the log's as well as the world's (CompanyRecall): once for the player's revision.
    return PlayerRevision.of(campaign).reading(`aim chain|${def.id}`, () =>
      this.read(campaign, chain, Processes.of(campaign, def).about));
  }
  private static read(campaign: CampaignView, chain: ProcessChain, named: ReadonlySet<string>): Chained | undefined {
    const placed = new Map<ChainLink, Placed | undefined>();
    const next = chain.next(link => {
      if (!placed.has(link)) { placed.set(link, this.placed(campaign, link, named)); }
      return !!placed.get(link);
    });
    return next && { steps: next.steps.map(link => placed.get(link)!), lacks: next.lacks };
  }
  // Here, where any of it can be done; else the nearest thing to be had; else the nearest place it is done at.
  static lead(campaign: CampaignView, stand: Stand, def: Objective): AimLead | undefined {
    const steps = this.of(campaign, def)?.steps ?? [], aim = def.id;
    if (!steps.length) { return undefined; }
    const here = steps.filter(s => s.at === undefined || s.at === stand.here), near = here.length ? here
      : this.nearest(campaign, stand.here, steps);
    const seller = near.find(s => s.seller);
    return seller ? { aim, source: 'means', next: [seller.seller!], kinds: [seller.link.thing!] }
      : here.length ? { aim, source: 'here', next: [stand.here] } : { aim, source: 'toward', next: [near[0]!.at!] };
  }
  private static nearest(campaign: CampaignView, here: string, steps: readonly Placed[]): Placed[] {
    const far = steps.map(s => ({ s, made: Number(!s.link.thing),
      off: KnownWays.way(campaign, here, id => id === s.at, { roam: true })?.minutes ?? Infinity }));
    return far.toSorted((a, b) => a.made - b.made || a.off - b.off).slice(0, 1).map(x => x.s);
  }
  // Whether an act as offered is one of those steps.
  static steps(campaign: CampaignView, action: Operator): boolean {
    const def = Undertakings.followed(campaign), next = def ? this.of(campaign, def)?.steps ?? [] : [];
    return !!def && next.length > 0 && Processes.of(campaign, def).takes(action, next.map(s => s.link));
  }
  // Every act of the chain, by its schema: those that could be a step of it somewhere.
  static schemas(campaign: CampaignView, def: Objective): ReadonlySet<string> {
    const steps = this.of(campaign, def)?.steps ?? [];
    return new Set(steps.flatMap(({ link }) => link.act ?? (link.thing ? ['take_item'] : [])));
  }

  // Where the company knows a step is taken and can go, or its aim names, or nowhere.
  private static placed(campaign: CampaignView, link: ChainLink, named: ReadonlySet<string>): Placed | undefined {
    if (link.thing) { return this.had(campaign, link, link.thing); }
    const [whom] = link.whom ?? [], at = link.at ?? (whom && CompanyRecall.where(campaign, whom));
    // Whoever its aim names is gone to by its words, the company knowing where they are or not.
    if (!at) { return !whom ? { link } : named.has(whom) ? { link, at: whom } : undefined; }
    return named.has(at) || this.open(campaign, at) ? { link, at } : undefined;
  }
  private static had(campaign: CampaignView, link: ChainLink, kind: string): Placed | undefined {
    const lies = this.lying(campaign, kind).find(at => this.open(campaign, at));
    if (lies) { return { link, at: lies }; }
    const purse = Knowing.coin(campaign, campaign.playerActor ?? 'party') ?? 0;
    const sold = Means.sources(campaign, [kind]).find(s => s.at && this.open(campaign, s.at)
      && CompanySenses.asks(campaign, s) <= purse);
    return sold && { link, at: sold.at!, seller: sold.seller };
  }
  private static lying(campaign: CampaignView, kind: string): string[] {
    return WayFinds.of(campaign, campaign.playerActor ?? 'party', [kind])
      .flatMap(f => f.teller ? [] : CompanyRecall.where(campaign, f.item) ?? []);
  }
  private static open(campaign: CampaignView, at: string): boolean {
    const here = Knowing.here(campaign);
    return !!here && (here === at || !!KnownWays.way(campaign, here, id => id === at, { roam: true }));
  }

  // What the aim lacks, a rule of its order (AimOrder): said, and nothing led toward the rest.
  static lacking(c: AimCase): Answer | undefined {
    const lacks = this.of(c.campaign)?.lacks ?? [];
    return lacks.length ? AimInstead.said(c, this.said(c.campaign, lacks)) : undefined;
  }
  private static said(campaign: CampaignView, lacks: readonly (readonly string[])[]): string {
    const [first, ...more] = lacks.map(any =>
      this.list(any.map(k => ItemNames.called(campaign.catalog.find(k)?.name ?? k)), 'or'));
    const seen = lacks.flat().flatMap(k => this.lying(campaign, k))[0];
    return `Your aim wants ${first} first${more.length ? ', and more besides' : ''}, and ${seen
      ? `the way to ${CompanySenses.label(campaign, seen)}, where the company saw it, is shut`
      : `you do not know where ${more.length ? 'any of it' : 'that'} is to be had`}.`;
  }
  private static list(names: readonly string[], by: string): string {
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} ${by} ${names.at(-1)}` : names[0]!;
  }
}
