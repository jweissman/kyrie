import type { CampaignView } from '../campaign-view';
import { type Module, type Objective, type Predicate, ModuleWriter, World } from 'kyr-lang';
import { FictionalTime } from '../campaign/fictional-time';
import { CompanySenses } from './company-senses';
import { Knowing } from './knowing';

// What an aim that ends on a day wants by then, read of the rules that end it (OR-10378): "Keep 100 coin for your
// house's creditor. His man comes on the fifth day" is met by no act, only by the day (watch(clock) >= 576) and the
// coin in the purse then (quantity(party, gold) >= 100). The page had said that what it waits on was still to be
// found, at every place, for the whole of an heir's first days.
interface Due { watch: number; coin?: number }
export class AimDue {
  private static readonly read = new WeakMap<Module, Map<string, Due | undefined>>();
  // The first day a rule ends the aim by, and the coin any that does so asks for; none where no clock ends it.
  private static of(module: Module, def: Objective): Due | undefined {
    const kept = this.read.get(module) ?? this.read.set(module, new Map()).get(module)!;
    if (kept.has(def.id)) { return kept.get(def.id); }
    const waits = new Set<string>();
    ModuleWriter.conditionCalls(def.when, c => { waits.add(World.key(c)); return c; });
    const ends = CompanySenses.making(module, waits);
    const days = ends.flatMap(r => this.least(r.when, 'watch', 'clock'));
    const coin = ends.flatMap(r => this.least(r.when, 'quantity', 'gold'));
    const due = !days.length ? undefined
      : { watch: Math.min(...days), ...coin.length ? { coin: Math.max(...coin) } : {} };
    kept.set(def.id, due);
    return due;
  }
  // Whether the aim waits for a day at all: with no place its words or its rules name, no room is explored for it.
  static dated(campaign: CampaignView, def: Objective): boolean { return !!this.of(campaign.module, def); }
  // The numbers a condition wants a measure of its last argument to come to, under its ands.
  private static least(p: Predicate, name: string, last: string): number[] {
    if (p.kind === 'and') { return [...this.least(p.left, name, last), ...this.least(p.right, name, last)]; }
    return p.kind === 'compare' && p.operator === '>=' && p.left.kind === 'call' && p.left.name === name
      && p.left.args.at(-1) === last && p.right.kind === 'number' ? [p.right.value] : [];
  }
  // Whether the coin it wants by its day is not in the purse yet: what raises coin is its step (AimAdvances).
  static short(campaign: CampaignView, def: Objective): boolean {
    const coin = this.of(campaign.module, def)?.coin;
    return coin !== undefined && this.purse(campaign) < coin;
  }
  // What stands, said: how long until its day, and the coin it wants then.
  static said(campaign: CampaignView, def: Objective): string | undefined {
    const due = this.of(campaign.module, def), now = campaign.elapsed;
    if (!due || due.watch <= now) { return undefined; }
    const days = FictionalTime.day(due.watch) - FictionalTime.day(now);
    const when = days > 1 ? `in ${days} days` : days ? 'tomorrow' : 'today', have = this.purse(campaign);
    return due.coin === undefined ? `Your aim waits for its day, ${when}.`
      : have < due.coin ? `Your aim wants ${due.coin} coin ${when}. You have ${have}.`
        : `Your aim waits for its day, ${when}. You have the ${due.coin} coin it wants.`;
  }
  private static purse(campaign: CampaignView): number {
    return Knowing.coin(campaign, campaign.playerActor ?? 'party') ?? 0;
  }
}
