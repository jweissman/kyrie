#!/usr/bin/env bun
import '../../src/boot/preload';
import { createHash } from 'node:crypto';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import type { Campaign } from '../../src/campaign/campaign';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { PlaySession } from '../../src/session/play-session';
import { StockOpenings } from '../../src/world/stock-openings';
import { AsMeant } from '../../test/support/as-meant';
import { GoldenWalk } from '../../test/support/golden-walk';
import { HonestPlayer } from '../../test/support/honest-player';
import { Played } from '../../test/support/played';

// The oracle for a cut in the world's questions (OR-8596): the record after every command, byte for byte, over the
// golden walk and the lazy placements' walks (eager and lazy), and the glance's continuance and gold over walks by the
// page's lead (HonestPlayer), each said as a hash a line. Run on a base and a branch and compare the output whole.
//   bun scripts/performance/asks-oracle.ts > out.txt
class AsksOracle {
  private static hash(v: unknown): string { return createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 16); }
  static async golden(): Promise<string[]> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session), out: string[] = [];
    r.said();
    for (const line of GoldenWalk.lines()) {
      await AsMeant.ask(r, line);
      out.push(`golden ${this.hash(journey.session.campaign.history)}`);
      r.idle();
    }
    return out;
  }
  static async lazy(lazy: boolean): Promise<string[]> {
    const s = (await PlaySession.start('test/fixtures/lazy-placements/world.campaign.json', 'lazy', this.source,
      lazy ? { lazy: true } : {})).extend({ expand: this.nearing.bind(this),
      due: PendingPlacements.due.bind(PendingPlacements), takeUp: this.takeUp.bind(this) });
    const walk = [...Array<string>(64).fill('wait_hour(party)'), 'go(party,home__green_road,home__green,home__road)',
      'wait_hour(party)', 'go(party,home__road_far,home__road,home__far_green)', 'wait_hour(party)'];
    const out: string[] = [];
    for (const c of walk) { await Played.perform(s, c); out.push(`lazy ${lazy} ${this.hash(s.campaign.history)}`); }
    return out;
  }
  // As test/lazy-placements extends its sessions.
  private static readonly source = NodeBundleSource.shared;
  private static nearing(c: Campaign): Promise<string[]> { return PendingPlacements.nearing(c, this.source); }
  private static takeUp(c: Campaign, ids: readonly string[], stop?: Parameters<typeof PendingPlacements.takeUp>[3]) {
    return PendingPlacements.takeUp(c, ids, this.source, stop);
  }
  static async led(seed: string, steps: number): Promise<string[]> {
    const opening = seed === 'iscoed' ? GoldenWalk.opening : StockOpenings.none;
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna',
      '--opening', opening]));
    const s = journey.session, h = new HonestPlayer(s), out: string[] = [];
    for (let i = 0; i < steps && s.campaign.running; i++) {
      const g = h.glanced.glance;
      out.push(`led ${seed} ${this.hash({ continuance: g.continuance, gold: g.acts.map(a => [a.label, a.command,
        a.for, a.why, a.continues]) })} ${this.hash(s.campaign.history)}`);
      try { if (!await h.step()) { break; } } catch (e) { out.push(`led ${seed} ${String(e).slice(0, 80)}`); break; }
    }
    return out;
  }
  static async main(): Promise<number> {
    const out = [...await this.golden(), ...await this.lazy(false), ...await this.lazy(true)];
    for (const seed of (process.env.SEEDS ?? 'iscoed,a1,thorn,kite,wren').split(',')) {
      out.push(...await this.led(seed, Number(process.env.STEPS ?? 80)));
    }
    console.log(out.join('\n'));
    return 0;
  }
}

if (import.meta.main) { process.exit(await AsksOracle.main()); }
