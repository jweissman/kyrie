import type { CampaignView } from '../campaign-view';
import { type Module, type Operator, type Predicate, type Value, ModuleWriter, SaidOut } from 'kyr-lang';
import type { PublicChoice } from './action-presentation';
import { PlayerView } from './player-view';
import { PlayerRevision } from './player-revision';

// A choice the company could make if it had the coin: a purchase, a toll, a hire, a bed. What it costs and what the
// company has.
export interface Short { choice: PublicChoice; action: Operator; cost: number; have: number }

// What the company cannot afford here, read as SkillReading reads what it lacks a skill for: the same legal commands
// grounded once in a world where the company has coin to spare, keeping those that open there and not here. Tessary's
// W21: Pounce's draft for six coin was never offered to a player with five, and nothing was said.
export class CoinReading {
  // The comparisons of the company's coin with a price in what an act asks: quantity(actor, gold) >= price, written
  // there or under a name (Wrayford's printReady(actor): OR-11556).
  private static asked(module: Module, a: Operator) { return this.prices(SaidOut.every(module, a.requires)); }
  private static prices(p: Predicate, out: { right: Value; actor: string }[] = []) {
    if (p.kind === 'compare' && ['>=', '>'].includes(p.operator) && p.left.kind === 'call'
      && p.left.name === 'quantity' && p.left.args[1] === 'gold') { out.push({ right: p.right, actor: p.left.args[0]! }); }
    if (p.kind === 'and' || p.kind === 'or') { this.prices(p.left, out); this.prices(p.right, out); }
    return out;
  }
  // Kept for the player's revision it was read in. schemas: the kinds of act asked for (a counter's wares), the rest
  // never grounded: grounding every priced act in a world rich enough for each had cost a still turn 1.8 ms, for rows
  // only the counter's were kept of. None named, every priced act.
  static read(campaign: CampaignView, schemas?: ReadonlySet<string>): Short[] {
    return PlayerRevision.of(campaign).reading(`coin short ${schemas ? [...schemas].join(' ') : '*'}`,
      () => this.short(campaign, schemas));
  }
  private static short(campaign: CampaignView, schemas?: ReadonlySet<string>): Short[] {
    const world = campaign.world, actor = campaign.playerActor;
    const priced = this.priced(campaign.module, schemas);
    if (!actor || !priced.size || !world.module.measures.some(m => m.name === 'quantity')) { return []; }
    const have = world.number(ModuleWriter.call('quantity', actor, 'gold'));
    // The same purse supposed whatever it holds, so that a coin spent asks no price again.
    const rich = world.apply([{ kind: 'set', call: ModuleWriter.call('quantity', actor, 'gold'),
      value: { kind: 'number', value: CoinReading.enough + (have < CoinReading.enough ? 0 : have) } }]);
    const legal = new Set(PlayerRevision.of(campaign).offered.map(a => a.id));
    const opened = campaign.operators.applicable(rich, actor, priced).filter(op => !legal.has(op.id));
    // As the page would offer them: of what the company sees, named as it would name them (the architecture review's
    // A20: they bypassed what the page keeps from the company).
    const short = PlayerView.offer(campaign, opened).map(row => ({ ...row, have,
      cost: Math.max(0, ...this.asked(campaign.module, row.action).filter(p => p.actor === actor)
        .map(p => world.number(p.right))) }));
    return short;
  }
  // A purse that any price is met from.
  private static readonly enough = 100000;
  // The actions with a price, found once for a module's actions (again where they grow), not for every page.
  private static readonly pricing = new WeakMap<readonly Operator[], { length: number; priced: Operator[] }>();
  private static priced(module: Module, schemas?: ReadonlySet<string>): Set<string> {
    const actions = module.actions;
    let had = this.pricing.get(actions);
    if (had?.length !== actions.length) {
      had = { length: actions.length, priced: actions.filter(a => this.asked(module, a).length) };
      this.pricing.set(actions, had);
    }
    return new Set(had.priced.filter(a => !schemas || schemas.has(a.schema ?? a.id)).map(a => a.id));
  }
  // Why it cannot be done: "It costs 6 coin, and you have 5."
  static why(s: Short): string { return `It costs ${s.cost} coin, and you have ${s.have}.`; }
}
