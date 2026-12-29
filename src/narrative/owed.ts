import type { CampaignView } from '../campaign-view';
import type { Change, Module, Objective, Operator, Predicate, World } from 'kyr-lang';
import { Valuable } from './valuable';
import type { ItemCatalog } from '../item-catalog';

// Who has something for the company now (the owner, 7 November: the wagoner got out of the ditch would pay two coin
// to be told so, and nothing showed it; "a payoff waiting is invisible"): someone with a thing to be said to them,
// open now, that pays the company: coin or goods it counts, or a thing of worth put in its hands. Only what the world
// would do if it were said, never a guess from its words ("Walk on", said to the wagoner, is no one's payment);
// and not the tools of an errand (the key to a quarry an innkeeper hands over with the job is no reward).
export class Owed {
  static of(campaign: CampaignView): Set<string> {
    return new Set(Owed.paying(campaign).map(o => o.speaker!));
  }
  // And what is to be said to them that pays: the talk leads with it, marked as the likeness is, so that the mark on
  // someone is a thing that can be said (the owner's play of 10 November: a likeness marked green, and nothing in the
  // talk that answered it).
  static topics(campaign: CampaignView): string[] {
    return [...new Set(Owed.paying(campaign).map(o => o.id.replace(/\(.*$/, '')))];
  }
  static shown(campaign: CampaignView): { paying?: string[] } {
    const paying = Owed.topics(campaign);
    return paying.length ? { paying } : {};
  }
  private static paying(campaign: CampaignView) {
    const actor = campaign.playerActor, world = campaign.world;
    if (!actor) { return []; }
    const paying = Owed.paid(campaign, campaign.offeredOf(Owed.spoken(campaign.module)) ?? [], actor, world);
    if (Owed.checking) { Owed.check(paying, Owed.paid(campaign, Owed.checking(campaign), actor, world)); }
    return paying;
  }
  private static paid(campaign: CampaignView, offered: readonly Operator[], actor: string, world: World): Operator[] {
    const said = Owed.spoken(campaign.module);
    return offered.filter(o => said.has(o.id.replace(/\(.*$/, '')) && Owed.pays(o, actor, world, campaign.catalog));
  }
  // The oracle (a spec's): what pays, of the topics alone, held to what pays of every act on offer, as the spec gives
  // them (PlayerRevision's offered: the presentation it is of stands above this reading).
  static checking: ((campaign: CampaignView) => readonly Operator[]) | undefined;
  static readonly checked = { asked: 0, differ: [] as string[] };
  private static check(some: readonly Operator[], whole: readonly Operator[]) {
    this.checked.asked++;
    const a = some.map(o => o.id).join(), b = whole.map(o => o.id).join();
    if (a !== b) { this.checked.differ.push(`${a} != ${b}`); }
  }
  // The schemas that could pay: Topics, with someone to speak them, and an act said to someone of its own that names
  // the thing it is paid for (a bounty, by the band; OR-13479). Only those grounded (OR-5412: the telling had
  // grounded every act the company could take, to read a few), through the line the whole is (Campaign.offeredOf).
  private static spoken(module: Module): ReadonlySet<string> { return this.said(module).spoken; }
  // And what each aim promises: both what the module says, which nothing in play changes, read of its acts once.
  private static readonly sayings = new WeakMap<Module, { spoken: ReadonlySet<string>;
    promised: WeakMap<Objective, { who: string; coin: number }[]> }>();
  private static said(module: Module) {
    let kept = this.sayings.get(module);
    if (!kept) {
      kept = { spoken: new Set(module.actions.filter(a => a.speaker && (a.topic || this.names(a))).map(a => a.id)),
        promised: new WeakMap() };
      this.sayings.set(module, kept);
    }
    return kept;
  }
  private static names({ parameters = [], speaker }: Module['actions'][number]): boolean {
    return !parameters.some(p => p.name === speaker) && parameters.some(p => !['actor', 'site'].includes(p.name));
  }
  // Whether doing it pays the company: more of what it counts (coin, rations), so many of a kind given, or a thing
  // of worth given. Not where it takes coin for it, which is a purchase: "Buy the measure from the surveyor's son" had
  // been led on kite's green, before the aim, as something owed.
  static pays(o: Operator, actor: string, world: World, catalog: ItemCatalog): boolean {
    return o.success.some(c => Owed.gives(c, actor, world, catalog)) && !o.success.some(c => Owed.costs(c, actor));
  }
  private static costs({ kind, call: { name, args: [who, what] } }: Change, actor: string): boolean {
    return kind === 'decrease' && name === 'quantity' && who === actor && what === 'gold';
  }
  private static gives(c: Change, actor: string, world: World, catalog: ItemCatalog): boolean {
    const name = c.call.name.replace(/^.*__/, ''), [what, to] = c.call.args;
    if (c.kind === 'increase') {
      const more = c.value.kind !== 'number' || c.value.value > 0;
      return more && ((name === 'quantity' && what === actor) || (name === 'gifts' && to === actor));
    }
    return c.kind === 'assert' && name === 'handed' && to === actor && Owed.worth(world, catalog, what!);
  }
  // Whether a topic that pays is for something done (a cart righted, a band put down, a thing brought back), and not
  // on offer to whoever has heard of it, has the coin, comes on the day or is of a trade: an advance on a job, a
  // digger's first pay, the bread that one of a craft gives another for talking shop.
  static due(module: Module, topic: string): boolean {
    return this.done(module.actions.find(a => a.id === topic)?.requires);
  }
  // What the company knows that it is owed: of the aims it holds, each that ends as somebody is told that a thing is
  // done, and pays for it; who pays, and how much coin.
  static debts(module: Module, held: readonly Objective[]): { who: string; coin: number }[] {
    const kept = this.said(module).promised;
    return held.flatMap(o => {
      const had = kept.get(o) ?? this.promise(module, o);
      kept.set(o, had);
      return had;
    });
  }
  // What one aim promises, which debts keeps (OR-13572: read of all the acts at every page of a town, for every aim).
  private static promise(module: Module, o: Objective): { who: string; coin: number }[] {
    const wants = new Set([...this.denied(o.when), ...o.until?.kind === 'call' ? [this.key(o.until)] : []]);
    const pays = module.actions.find(a => !!a.speaker && wants.size > 0 && this.spoken(module).has(a.id)
      && a.success.some(c => c.kind === 'assert' && wants.has(this.key(c.call))) && this.done(a.requires));
    const coin = (pays?.success ?? []).reduce((n, c) => n + (c.kind === 'increase' && c.value.kind === 'number'
      && c.call.name === 'quantity' && c.call.args[0] === 'actor' && c.call.args[1] === 'gold' ? c.value.value : 0), 0);
    return coin > 0 ? [{ who: pays!.speaker!, coin }] : [];
  }
  // What an aim waits to have so, where its author names no other end: the calls its condition denies.
  private static denied(p: Predicate): string[] {
    return p.kind === 'and' ? [...this.denied(p.left), ...this.denied(p.right)]
      : p.kind === 'not' && p.value.kind === 'call' ? [this.key(p.value)] : [];
  }
  private static key({ name, args }: { name: string; args: readonly string[] }): string { return [name, ...args].join('\u0000'); }
  private static done(p: Predicate | undefined): boolean {
    switch (p?.kind) {
      case 'and': return this.done(p.left) || this.done(p.right);
      case 'call': return !this.open.has(p.name) && !(p.name === 'at' && ['actor', 'party'].includes(p.args[0]!));
      case 'not': return p.value.kind === 'call' && p.value.name === 'able';
      case 'compare': return p.left.kind === 'call' && !p.left.args.some(x => ['clock', 'gold'].includes(x));
      default: return false;
    }
  }
  private static readonly open: ReadonlySet<string> = new Set(['able', 'distinct', 'knows', 'capable', 'craft', 'lowly']);
  // A thing given that is worth something: a treasure, or of a kind the catalog prices.
  private static worth(world: World, catalog: ItemCatalog, thing: string): boolean {
    const kind = world.module.relations.some(r => r.name === 'itemKind') ? world.one('itemKind', thing) : undefined;
    return Valuable.is(world, thing) || (catalog.find((kind ?? thing).replace(/^.*__/, ''))?.value ?? 0) > 0;
  }
}
