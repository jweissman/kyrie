#!/usr/bin/env bun
// The oracle of OR-8712's first step: the aim's lead read from where the company stands as the world has it
// (KnownWays.stand, the lead's since 19 December) against the lead read as it was from the page's exits (rows, kept
// here), at every reading of the lead the page makes on
// the warrior's golden walk and the first quarter hour's walks, for the aim followed and every aim held. Each
// disagreement is printed with the ways the two readings part on; the count is what the switch waits on.
//   bun scripts/aim-stand-oracle.ts [--callings warrior,monk]
import '../src/boot/preload';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { AsMeant } from '../test/support/as-meant';
import { GoldenWalk } from '../test/support/golden-walk';
import { Earned } from 'kyr-lang';
import { KnownWays } from '../src/presentation/known-ways';
import type { ExitRow, Screen } from '../src/presentation/screen-types';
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
  private static reading(world: typeof AimLeading.stand, campaign: Campaign, screen: { place: { id: string } }): Stand {
    const stand = world(campaign, screen);
    if (this.busy || !('exits' in screen)) { return stand; }
    this.busy = true;
    try { this.compare(campaign, this.rows(campaign, screen as Screen), stand); } finally { this.busy = false; }
    return stand;
  }
  // As the page's exits had it: a way barred where no act at it moves the company and something there is wanting, and
  // what bars it the world's bar, else what the acts at it are done to. A snare's way with one way of making it safe
  // wanting gear was barred so: the lead's ruling of 19 December crosses it at a risk, and the specs re-pinned on it
  // (the barrow's passage to the chamber) read apart here.
  static rows(c: Campaign, screen: Pick<Screen, 'place' | 'exits'>): Stand {
    const here = screen.place.id;
    return { here, ways: screen.exits.map(e => {
      const barred = !e.acts.some(a => a.moves && !a.disabled) && (!!e.blocked || e.acts.some(a => a.disabled));
      const bars = barred ? KnownWays.bar(c, here, e.destination.id) ?? this.done(e.acts)[0] : undefined;
      return { to: e.destination.id, barred, ...bars ? { bars } : {} };
    }) };
  }
  private static done(acts: ExitRow['acts']): string[] {
    return [...new Set(acts.flatMap(a => [...a.targets ?? [], ...this.done(a.children ?? [])]))];
  }
  private static compare(c: Campaign, page: Stand, world: Stand): void {
    const current = c.tickState.current, kept = current.following;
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
