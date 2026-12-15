#!/usr/bin/env bun
// The oracle of OR-8712's first step: the aim's lead read from where the company stands as the world has it
// (world: KnownWays' status, by PassageModel, and AimLeading.bar) against the lead read from the page's exits
// (AimLeading.stand), at every reading of the lead the page makes on
// the warrior's golden walk and the first quarter hour's walks, for the aim followed and every aim held. Each
// disagreement is printed with the ways the two readings part on; the count is what the switch waits on.
//   bun scripts/aim-stand-oracle.ts [--callings warrior,monk]
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { AsMeant } from '../test/support/as-meant';
import { GoldenWalk } from '../test/support/golden-walk';
import { Earned, ObservationText } from 'kyr-lang';
import { PassageModel } from '../src/presentation/passage-model';
import { Passages } from '../src/presentation/passages';
import type { Stand } from '../src/presentation/stand';
import { AimLeading } from '../src/presentation/aim-lead';
import { Undertakings } from '../src/presentation/undertakings';
import type { Campaign } from '../src/campaign/campaign';
import { FirstQuarter } from './first-quarter';

interface Tally { asks: number; apart: string[]; followed: number }

export class AimStandOracle {
  static tally: Tally = { asks: 0, apart: [], followed: 0 };
  private static busy = false;
  private static readonly seen = new Set<string>();
  static watch(): void {
    AimLeading.stand = this.reading.bind(this, AimLeading.stand.bind(AimLeading));
  }
  private static reading(page: typeof AimLeading.stand, campaign: Campaign, screen: Parameters<typeof page>[1]): Stand {
    const stand = page(campaign, screen);
    if (this.busy) { return stand; }
    this.busy = true;
    try { this.compare(campaign, stand); } finally { this.busy = false; }
    return stand;
  }
  // The candidate: where the company stands as the world has it. A way is barred where every way the company knows
  // there is blocked, guarded or wants what it has not got (a hazard is crossed at a risk), what bars it the world's
  // bar; in the order the page lists its exits (Passages.exits): the open first, the nearest kind of way, by name.
  static world(c: Campaign, here: string): Stand {
    const actor = c.playerActor ?? 'party', w = c.world, entities = ObservationText.presented(w);
    const shut = new Map<string, boolean>();
    for (const way of new PassageModel(w, actor, entities).ways(here)) {
      shut.set(way.to, (shut.get(way.to) ?? true) && ['blocked', 'guarded', 'needs'].includes(way.status));
    }
    const passages = new Passages(entities, w, actor), order = this.order;
    const ways = [...shut].map(([to, barred]) => {
      const bars = barred ? AimLeading.bar(c, here, to) : undefined;
      return { to, barred, ...bars ? { bars } : {}, rank: order.indexOf(passages.transition(here, to)),
        name: entities.get(to)?.name ?? to };
    }).sort((a, b) => Number(a.barred) - Number(b.barred) || a.rank - b.rank || a.name.localeCompare(b.name));
    return { here, ways: ways.map(({ to, barred, bars }) => ({ to, barred, ...bars ? { bars } : {} })) };
  }
  private static readonly order = ['walk', 'enter', 'leave', 'level', 'ascend', 'descend', 'travel', 'cross_plane'];
  private static compare(c: Campaign, page: Stand): void {
    const current = c.tickState.current, kept = current.following, world = this.world(c, page.here);
    try {
      for (const o of Undertakings.held(c)) {
        const key = `${c.history.length}|${page.here}|${o.id}|${JSON.stringify(page)}`;
        if (this.seen.has(key)) { continue; }
        this.seen.add(key);
        current.following = { id: o.id, chosen: true };
        const a = JSON.stringify(AimLeading.lead(c, page, o)), b = JSON.stringify(AimLeading.lead(c, world, o));
        this.tally.asks++;
        if (a === b) { continue; }
        if (kept?.id === o.id) { this.tally.followed++; }
        const ways = page.ways.filter(w => JSON.stringify(w) !== JSON.stringify(world.ways.find(x => x.to === w.to)));
        this.tally.apart.push(`${page.here} ${o.id}${kept?.id === o.id ? ' (followed)' : ''}\n  page  ${a}\n  world ${b}`
          + `\n  ways  ${JSON.stringify(ways)} | ${JSON.stringify(ways.map(w => world.ways.find(x => x.to === w.to)))}`);
      }
    } finally {
      if (kept) { current.following = kept; } else { delete current.following; }
    }
  }
  static async golden(): Promise<void> {
    const o = PlayTool.parse(GoldenWalk.args()), { journey } = await PlayTool.start({ ...o, earned: false });
    Earned.grant(journey.session.campaign);
    const r = new Runner(journey.session);
    r.said();
    for (const line of GoldenWalk.lines()) { await AsMeant.ask(r, line); r.idle(); }
  }
  static async main(argv: string[]): Promise<number> {
    this.watch();
    await this.golden();
    for (const calling of FirstQuarter.option(argv, '--callings', 'warrior,monk').split(',')) {
      for (const origin of ['drove', 'debt', 'kin', 'herbs', 'order', 'wanderer']) {
        await FirstQuarter.walk('iscoed', origin, calling, 60).catch((e: Error) => console.error(`${origin}: ${e.message}`));
      }
    }
    for (const line of this.tally.apart) { console.log(line); }
    console.log(`${this.tally.asks} readings, ${this.tally.apart.length} apart (${this.tally.followed} of the aim followed)`);
    return this.tally.apart.length ? 1 : 0;
  }
}

if (import.meta.main) { process.exit(await AimStandOracle.main(process.argv.slice(2))); }
