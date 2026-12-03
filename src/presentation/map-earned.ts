import type { Campaign } from '../campaign/campaign';
import type { Screen } from '../ui/screen-types';
import type { Candidate } from '../ui/promotion';
import type { Predicate } from 'kyr-lang';
import { PlayerFrame } from './player-frame';
import { CompanySenses } from './company-senses';

// The acts that earn the map of the land (the owner, 2 December: "you could earn a map quickly hopefully — l. 3 should
// probably just come with one, or you could visit a surveyor, or a library etc."), each an ordinary act whose
// consequence is a map carried, which is what earns the world map (Earned, CreatureFacts): one bought of a surveyor
// (data/rules/belongings.kyr's buy_survey; Surveyors places them), or the country's map copied out at a library
// (copy_map). The third, a level's own (Earned.drawn), is no act. Where the aim's step lies across the hex and no map
// is carried (KnownWays.across), the act here that earns one is the step, else the first known way toward where one is
// earned (AimContinuity.mapless): the opening re-pointed within the hex, to the map that reaches the rest.
export class MapEarned {
  static readonly acts: readonly string[] = ['buy_survey', 'copy_map'];
  static earns(command?: string): boolean {
    return !!command && this.acts.some(a => command.startsWith(`${a}(`));
  }
  // The act here that earns the map, else the row of the first way toward a place known where one is earned (first:
  // the first place on the known way to the nearest such place, KnownWays.first).
  static way(campaign: Campaign, screen: Screen, cands: Candidate[],
    first: (to: (id: string) => boolean) => string | undefined): Candidate | undefined {
    const open = cands.filter(c => !c.barred && !c.held), here = this.here(campaign, open);
    if (here) { return here; }
    // Never toward a surveyor the company cannot pay: it had gone up the stair and down again, turn after turn, with
    // too little coin to buy (the census's gold walk, three coin to the map's five).
    const places = CompanySenses.mapSources(campaign, screen.purse.coin >= this.price(campaign));
    if (!places.size || places.has(screen.place.id)) { return undefined; }
    const next = first(id => places.has(id)), ways = new Map(screen.exits.map(e => [e.id, e.destination.id]));
    return next ? open.find(c => (!!c.exit && ways.get(c.exit) === next) || c.choice === `travel:${next}`) : undefined;
  }
  // The coin a map is bought for: buy_survey's own price, as its precondition asks it of the company's purse.
  static price(campaign: Campaign): number {
    const op = campaign.module.actions.find(a => a.id === 'buy_survey');
    return (op && this.coin(op.requires)) ?? 0;
  }
  private static coin(p: Predicate): number | undefined {
    if (p.kind === 'and') { return this.coin(p.left) ?? this.coin(p.right); }
    return p.kind === 'compare' && p.left.kind === 'call' && p.left.name === 'quantity' && p.left.args[1] === 'gold'
      && p.right.kind === 'number' ? p.right.value : undefined;
  }
  // The act here that earns it: its own row (a library's copy), or the talk with one who draws maps, led for the map
  // bought of them (held within their talk, as a lodging is: Promoted.for), where the company can buy it now.
  static here(campaign: Campaign, cands: Candidate[]): Candidate | undefined {
    const open = cands.filter(c => !c.barred && !c.held);
    const own = open.find(c => this.earns(c.command) || this.earns(c.for));
    if (own) { return own; }
    const legal = new Set(PlayerFrame.of(campaign).rows.map(r => r.choice.id));
    const talk = open.find(c => c.kind === 'talk' && !!c.subject && legal.has(`buy_survey(${c.subject})`));
    return talk && { ...talk, for: `buy_survey(${talk.subject})` };
  }
}
