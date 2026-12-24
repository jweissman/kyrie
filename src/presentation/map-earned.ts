import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import { Leaves } from './leaves';
import type { Candidate } from './promotion';
import { EntityIndex, Spatial, type Predicate } from 'kyr-lang';
import { PlayerFrame } from './player-frame';
import { Knowing } from './knowing';
import { KnownWays } from './known-ways';
import { CompanySenses, type MapTelling } from './company-senses';

// The acts that earn the map of the land (the owner, 2 December: "you could earn a map quickly hopefully — l. 3 should
// probably just come with one, or you could visit a surveyor, or a library etc."), each an ordinary act whose
// consequence is a map carried, which is what earns the world map (Earned, CreatureFacts): one bought of a surveyor
// (data/rules/belongings.kyr's buy_survey; Surveyors places them), or the country's map copied out at a library
// (copy_map); no level earns it (OR-7814). Where the aim's step lies across the hex and no map
// is carried (KnownWays.across), the act here that earns one is the step, else the first known way toward where one is
// earned (AimContinuity.mapless): the opening re-pointed within the hex, to the map that reaches the rest.
export class MapEarned {
  static readonly acts: readonly string[] = ['buy_survey', 'copy_map'];
  static earns(command?: string): boolean {
    return !!command && this.acts.some(a => command.startsWith(`${a}(`));
  }
  // The act here that earns the map, else the row of the first way toward a place known where one is earned (first:
  // the first place on the known way to the nearest such place, KnownWays.first).
  static way(campaign: CampaignView, screen: Screen, cands: Candidate[],
    first: (to: (id: string) => boolean) => string | undefined): Candidate | undefined {
    const open = cands.filter(c => !c.barred && !c.held), here = this.here(campaign, open);
    if (here) { return here; }
    // Never toward a surveyor the company cannot pay: it had gone up the stair and down again, turn after turn, with
    // too little coin to buy (the census's gold walk, three coin to the map's five).
    const places = CompanySenses.mapSources(campaign, screen.purse.coin >= this.price(campaign));
    if (places.has(screen.place.id)) { return undefined; }
    const next = places.size ? first(id => places.has(id)) ?? this.told(campaign, places, first) : undefined;
    const ways = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    // With no known way to one, finding out where one is (sought, OR-8852: the first town's surveyor, asked after).
    return next ? open.find(c => (!!c.exit && ways.get(c.exit) === next) || c.choice === `travel:${next}`)
      : this.sought(campaign, screen, open, first);
  }
  // Toward one who draws maps that the company was told of where it began (surveyor_told), the stair up to them seen
  // only from the town's heart: a step at a time, as it was told (KnownWays.told). On the causeway into the town the
  // first aim of a life whose reason lies across the country had led nowhere, the map one door on. Never while where
  // one is had is still to be found out (sought's), nor to a library not yet come to.
  private static told(campaign: CampaignView, places: Set<string>,
    first: (to: (id: string) => boolean) => string | undefined): string | undefined {
    if (CompanySenses.mapTellings(campaign).length) { return undefined; }
    const kept = CompanySenses.mapSources(campaign, false);
    for (const place of places) {
      const next = kept.has(place) ? undefined : KnownWays.told(campaign, place);
      const step = next && first(id => id === next);
      if (step) { return step; }
    }
    return undefined;
  }
  // The coin a map is bought for: buy_survey's own price, as its precondition asks it of the company's purse.
  static price(campaign: CampaignView): number {
    const op = campaign.module.actions.find(a => a.id === 'buy_survey');
    return (op && this.coin(op.requires)) ?? 0;
  }
  // Where a map is had only for coin, of one the company knows the way to, and the purse does not come to its price:
  // the price, and what is in the purse.
  static short(campaign: CampaignView): { price: number; have: number } | undefined {
    const price = this.price(campaign), have = Knowing.coin(campaign, campaign.playerActor ?? 'party') ?? 0;
    if (have >= price || this.known(campaign, CompanySenses.mapSources(campaign, false))) { return undefined; }
    return this.known(campaign, CompanySenses.mapSources(campaign, true)) ? { price, have } : undefined;
  }
  private static known(campaign: CampaignView, places: Set<string>): boolean {
    const here = Knowing.here(campaign);
    return !!here && places.size > 0 && (places.has(here) || !!KnownWays.first(campaign, here, id => places.has(id)));
  }
  private static coin(p: Predicate): number | undefined {
    if (p.kind === 'and') { return this.coin(p.left) ?? this.coin(p.right); }
    return p.kind === 'compare' && p.left.kind === 'call' && p.left.name === 'quantity' && p.left.args[1] === 'gold'
      && p.right.kind === 'number' ? p.right.value : undefined;
  }
  // The act here that earns it: its own row (a library's copy), or the talk with one who draws maps, led for the map
  // bought of them (held within their talk, as a lodging is: Promoted.for), where the company can buy it now.
  static here(campaign: CampaignView, cands: Candidate[]): Candidate | undefined {
    const open = cands.filter(c => !c.barred && !c.held);
    const own = open.find(c => this.earns(c.command) || this.earns(c.for));
    if (own) { return own; }
    const legal = new Set(PlayerFrame.of(campaign).rows.map(r => r.choice.id));
    const talk = open.find(c => c.kind === 'talk' && !!c.subject && legal.has(`buy_survey(${c.subject})`));
    return talk && Leaves.word(talk, `buy_survey(${talk.subject})`);
  }
  // Where the map of the land is to be had, but the company does not yet know the way there (OR-8852: the first town's
  // surveyor, whose stair is found only once it is known where they are): the gold goes to finding out, never to a stop
  // at "no map". What tells it is read from what the world's acts do, not named by an author
  // (CompanySenses.mapTellings: a fact that leads to a place where a map is had, and the act that teaches it, said by
  // whom). Here, that telling is the step, held within the talk with the teller (as a map bought is: Promoted.for);
  // else the way toward where its grounds are seen (the map pinned up by the inn's door), or toward the teller; and
  // where the way there is not yet known, toward the town it is in.
  // The candidate here that finds out where a map is had, or the way toward where it is found out; none where the
  // world tells nothing of it, or the company knows it all already.
  static sought(campaign: CampaignView, screen: Screen, cands: Candidate[],
    first: (to: (id: string) => boolean) => string | undefined): Candidate | undefined {
    const tellings = CompanySenses.mapTellings(campaign);
    if (!tellings.length) { return undefined; }
    const open = cands.filter(c => !c.barred && !c.held), told = this.telling(campaign, open, tellings);
    if (told) { return told; }
    const targets = new Set(tellings.flatMap(t => t.toward));
    if (!targets.size || targets.has(screen.place.id)) { return undefined; }
    const towns = this.towns(campaign, targets), ways = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    const next = first(id => targets.has(id)) ?? (towns.has(this.town(campaign, screen.place.id) ?? '') ? undefined
      : first(id => towns.has(this.town(campaign, id) ?? '')));
    return next ? open.find(c => (!!c.exit && ways.get(c.exit) === next) || c.choice === `travel:${next}`) : undefined;
  }
  // The talk here with the one who tells it, led for the telling, where it can be asked now.
  private static telling(campaign: CampaignView, open: Candidate[], tellings: MapTelling[]): Candidate | undefined {
    const by = new Map(tellings.map(t => [t.act, t]));
    for (const r of PlayerFrame.of(campaign).rows.filter(x => by.has(x.action.schema ?? x.action.id))) {
      const own = open.find(c => c.choice === r.choice.id || c.command === r.choice.id);
      if (own) { return own; }
      const teller = by.get(r.action.schema ?? r.action.id)?.teller;
      const talk = open.find(c => c.kind === 'talk' && !!c.subject && c.subject === teller);
      if (talk) { return Leaves.word(talk, r.choice.id); }
    }
    return undefined;
  }
  private static towns(campaign: CampaignView, places: Set<string>): Set<string> {
    return new Set([...places].flatMap(p => this.town(campaign, p) ?? []));
  }
  private static town(campaign: CampaignView, place: string): string | undefined {
    const byId = EntityIndex.of(campaign.module.entities).byId;
    return Spatial.ancestry(byId, place).find(e => e.space?.kind === 'settlement')?.id;
  }
}
