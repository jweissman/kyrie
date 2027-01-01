import { Services } from '../record';
import { Carriers } from './carriers';
import type { CampaignView } from '../campaign-view';
import { EntityIndex, type Module, type Objective, type Operator } from 'kyr-lang';
import { InstalledBy } from '../installed-by';
import { Acts, Processes } from '../process';
import { Undertakings } from './undertakings';
import { AimChain } from './aim-chain';
import { AimLeads } from './aim-leads';
import { PlayerRevision } from './player-revision';
import { ChoiceWording } from './choice-wording';
import { CompanyRecall } from './company-recall';
import { KnownWays } from './known-ways';
import { PlayerView } from './player-view';

// Which of the acts offered now advance the aim followed (see Glance): what it waits on, made so or unmade by them.
export class AimAdvances {
  // What, done, changes what the aim followed waits on: its effects assert or retract, or change a measure, of a
  // relation its condition reads (telling the drover's wife what was found, told(wife); giving the brothers' letter,
  // expects(priest, party)). Where the company goes is not it: every way asserts at.
  // Whether an act brings it about is the process's own to say (ProcessView.advancedBy).
  // (Of another aim held, where one is given: what the talk sets apart as weighty, see TalkWeight.)
  static of(campaign: CampaignView, rows: readonly { choice: { id: string }; action: Operator }[],
    def = Undertakings.followed(campaign)): Set<string> {
    const led = this.advancing(campaign, rows, def);
    for (const r of this.ends(campaign, rows, led)) { led.delete(r.choice.id); }
    return this.possible(campaign, rows, led);
  }
  // The ends of its story offered now that would bring an aim held about.
  static endings<R extends { choice: { id: string }; action: Operator }>(campaign: CampaignView, rows: readonly R[],
    def: Objective | undefined): R[] {
    return this.ends(campaign, rows, this.advancing(campaign, rows, def));
  }
  // One of the ends a story may come to is for the player to choose, and never the aim's step (OR-11112).
  private static ends<R extends { choice: { id: string }; action: Operator }>(campaign: CampaignView,
    rows: readonly R[], led: ReadonlySet<string>): R[] {
    return rows.filter(r => led.has(r.choice.id) && Processes.ending(campaign, r.action));
  }
  // Whether all there is to do here for the aim followed is to end it, one way or another: the ends offered are of its
  // own story, or bring about what it waits on, and nothing else here does. With the aim's place elsewhere (away), an
  // end of its story is no more than one more act here, unless the aim waits on it (OR-11751: an orchard's end offered
  // aboard a boat at the bottom lock was said, in a kitchen at the top one, to be where the aim was, and nothing led).
  static forked(campaign: CampaignView, rows: readonly { choice: { id: string }; action: Operator }[], away = false):
    boolean {
    const def = Undertakings.followed(campaign);
    const ends = def ? rows.filter(r => Processes.ending(campaign, r.action)) : [];
    if (!def || !ends.length) { return false; }
    const led = this.advancing(campaign, rows, def), story = InstalledBy.of(def);
    return ends.some(r => led.has(r.choice.id) || (!away && !!story && r.action.identity?.installation === story))
      && [...led].every(id => ends.some(r => r.choice.id === id));
  }
  // Never a check the engine reads beyond the company, where an act offered beside it changes what it must beat (the
  // oubliette's last match "beyond you", gold, and the back turned to the draught that brings it within reach plain:
  // OR-7924): that act is the step, and the check after it.
  private static possible(campaign: CampaignView, rows: readonly { choice: { id: string }; action: Operator }[],
    led: Set<string>): Set<string> {
    const out = new Set(led);
    for (const r of rows.filter(x => led.has(x.choice.id))) {
      const check = r.action.resolve?.name === 'check' ? r.action.resolve : undefined;
      if (!check || !ChoiceWording.beyond(campaign, check)) { continue; }
      const easing = rows.filter(x => x !== r && x.action.success.some(c => (c.kind === 'set' || c.kind === 'decrease')
        && c.call.name === 'toBeat' && c.call.args[0] === check.args[2]));
      if (!easing.length) { continue; }
      out.delete(r.choice.id);
      for (const x of easing) { out.add(x.choice.id); }
    }
    return out;
  }
  private static advancing(campaign: CampaignView, rows: readonly { choice: { id: string }; action: Operator }[],
    def: Objective | undefined): Set<string> {
    if (!def) { return new Set(); }
    const process = Processes.of(campaign, def), { calls, coin } = process.waitsOn;
    if (!calls.length && !coin) { return new Set(); }
    const followed = def.id === Undertakings.followed(campaign)?.id;
    // An aim short of coin is advanced by selling (the debtor home with the hold's music box, at Tuck's, who buys such
    // things, had been led to ask him every question he knew: Mission 20), or by an act that itself puts coin in the
    // purse (Marsh Howe's den cleared, "Search Marsh Howe for what was dragged in" had been only under `all`, and the
    // foreground only the way out: PL-25); never by what a rule pays for (PL-21). Nor ever by spending (what the debt
    // carries would sell; a ten-foot pole bought is not that).
    const actor = campaign.playerActor ?? 'party';
    // Never what someone has on or in hand: a debt is not paid by selling the weapon that is to be lived by (the owner,
    // 15 November: gold is a viable step, not any act that raises the purse).
    const none = new Set<string>(), worn = coin ? Carriers.worn(campaign) : none;
    // Read only where a thing could be bought here: who sells it is what the company recalls, a whole perception (a
    // journey's leg asks of its way alone, and builds none: OR-1361).
    const { kinds, grown } = process.waitsOn.supply;
    const wanted = rows.some(r => r.action.schema === 'buy_item') && AimLeads.sellers(campaign, def).length ? kinds : none;
    // Save a thing bought that someone the aim waits on keeping wants (feverwort for the fevered child: PL-28), or the
    // same gathered where it grows (OR-12552).
    // Nor an order given to one who goes along (stay, come on, go your own way): what it does to who travels is not
    // the aim's step.
    return new Set(rows.filter(r => !r.action.movement && !Services.toCompany.has(r.action.schema ?? '') && ((r.action.schema === 'buy_item'
      && wanted.has(r.action.bindings?.form ?? '')) || (r.action.schema === 'gather' && grown.length > 0
      && kinds.has(r.action.bindings?.form ?? '')) || (!/^buy_/.test(r.action.schema ?? '')
      && (process.advancedBy(r.action) || (followed && AimChain.steps(PlayerRevision.of(campaign), r.action))
        || this.takes(campaign, r.action, process.about, actor)
        || (coin && !worn.has(r.action.bindings?.ware ?? '') && this.raises(campaign, r.action, actor)))))).map(r => r.choice.id));
  }
  // The schemas whose rows of could be among of's (OR-5412: what the attention grounds for the aim, not every act):
  // those that could bring about what it waits on (ProcessView.advancesBy).
  static schemas(campaign: CampaignView, def = Undertakings.followed(campaign)): Set<string> {
    if (!def) { return new Set(); }
    // Buying, only where of reads it: something someone the aim waits on keeping wants, sold where the company knows.
    const process = Processes.of(campaign, def), { byId } = EntityIndex.of(campaign.module.entities);
    return new Set([...process.advancesBy, ...AimChain.schemas(PlayerRevision.of(campaign), def),
      ...this.taking(campaign.module)
      .filter(([, to]) => [...process.about].some(id => KnownWays.within(byId, to, id))).map(([act]) => act),
      ...AimLeads.sellers(campaign, def).length ? ['buy_item'] : [],
      ...process.waitsOn.supply.grown.length ? ['gather'] : []]);
  }
  // Or an act, no way, that takes the company into a place the aim names from out of it: the sergeant asked to let them
  // up on the leads, where the three they would bury hang. At the foot of his stair, its door locked, the gold had gone
  // off along the bridge and back (OR-11106). Never one that may fail or hurt: the drain swum past Kell is the
  // company's own to choose.
  private static takes(campaign: CampaignView, action: Operator, about: ReadonlySet<string>, actor: string): boolean {
    if (action.resolve) { return false; }
    const to = action.success.flatMap(c => (c.kind === 'assert' && c.call.name === 'at' && c.call.args[0] === actor
      ? [c.call.args[1]!] : []));
    if (!to.length) { return false; }
    const { byId } = EntityIndex.of(campaign.module.entities), here = PlayerView.observe(campaign).location?.id ?? '';
    const into = [...about].filter(id => !KnownWays.within(byId, here, id));
    return to.some(place => into.some(id => KnownWays.within(byId, place, id)));
  }
  // The module's acts, no ways, that take whoever does them to one place its author names, each with that place.
  private static taking(module: Module): readonly [string, string][] {
    const kept = this.takers.get(module) ?? module.actions.filter(a => !a.movement).flatMap(a => a.success
      .flatMap((c): [string, string][] => (c.kind === 'assert' && c.call.name === 'at' && c.call.args[0] === 'actor'
        ? [[a.id, c.call.args[1]!]] : [])));
    this.takers.set(module, kept);
    return kept;
  }
  private static readonly takers = new WeakMap<object, readonly [string, string][]>();
  // Coin raised for the aim: a sale only of what is worth the selling, as the debt's own Kyr says it (worthSelling:
  // worth five coin or more), else an act that pays. The reference town's debtor had been led to sell the torch, the
  // pole and the candle for a coin each, then to buy a torch for the dark and sell it again, sixteen times, and had
  // gone up to the stones with no light (OR-1504).
  static readonly worthy = 5;
  private static raises(campaign: CampaignView, action: Operator, actor: string): boolean {
    if (!/^sell/.test(action.schema ?? '')) { return Acts.pays(action, actor); }
    // Its worth as the catalog says it, by the kind the sale names (its form): a kind the catalog does not price is
    // the module's own, and sells.
    const value = campaign.catalog.find(action.bindings?.form ?? '')?.value;
    return value === undefined || value >= this.worthy;
  }
  // Where what the aim followed waits on to be known is to be learned, not yet known (the pillar whose marks tell the
  // Water-Wardens' history), or taught: somewhere in a site, it is known to lie within it (see AimLeads.within).
  static taughtAt(campaign: CampaignView): string[] {
    return [...Undertakings.waits(campaign).learned, ...this.teachers(campaign)];
  }
  // Where the company knows one to be who would teach what the aim followed waits on, where it is seen only in what
  // the company cannot read: the steward, who reads the grant in the press aloud, for a warrior without the lore
  // (OR-8840).
  static teachers(campaign: CampaignView): string[] {
    return Undertakings.waits(campaign).teachers.flatMap(who => CompanyRecall.where(campaign, who) ?? []);
  }
}
