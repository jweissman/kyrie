import { expect } from 'bun:test';
import { type Operator, EntityIndex } from 'kyr-lang';
import { Crossing } from '../../src/campaign/crossing';
import { PendingPlacements } from '../../src/campaign/pending-placements';
import { PlayTool } from '../../src/cli/play-tool';
import { Runner } from '../../src/cli/runner';
import { HexBoundary } from '../../src/hex-boundary';
import { Itineraries } from '../../src/presentation/itinerary';
import { PlayerView } from '../../src/presentation/player-view';
import type { Commanded } from '../../src/session/command-coordinator';
import type { PlaySession } from '../../src/session/play-session';
import { ActionTime } from '../../src/time/action-time';
import { ScreenModel } from '../../src/ui/screen-model';

// A press made at once after a life's first page waits for no more of what the world held through that page than it
// needs (PendingPlacements.needs, OR-7850), and comes to the same page as one made after all of it is in: the same
// words, rows, marks, ways, plan and faces, at every act of a walk through the life's first hour.
export class AtOnce {
  readonly told: string[] = [];
  private constructor(readonly once: PlaySession, readonly after: PlaySession, private seed: number) {}
  static async of(life: PlaySession, seed: number): Promise<AtOnce> {
    const pair = new AtOnce(life.copy(), life.copy(), seed);
    await pair.after.soon();
    return pair;
  }
  static async life(world: string): Promise<PlaySession> {
    const o = PlayTool.parse(['--world', world, '--as', 'human/warrior/Wenna', '--frame']);
    return (await PlayTool.start(o)).journey.session;
  }
  // made: whose places are told. A quarter lists its places for the row that goes to one (LensDrawn, WaysLed), and none
  // goes to a place still held: the other's list is read for the places both have.
  static page(s: PlaySession, done: Commanded | undefined, made = s): string {
    const said = new Runner(s).said(done ? 'act' : 'look'), screen = ScreenModel.of(s.framed(done));
    const { byId } = EntityIndex.of(made.campaign.module.entities);
    const quarters = screen.quarters?.map(q => ({ ...q, places: q.places.filter(p => byId.has(p)) }));
    return JSON.stringify({ said, rows: PlayerView.choices(s.campaign), screen: { ...screen, quarters },
      charted: { ...Itineraries.charted(s.campaign, screen), quarters } });
  }
  static held(s: PlaySession): number { return PendingPlacements.held(s.campaign).filter(p => p.soon).length; }
  private draw(n: number): number {
    this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
    return this.seed % n;
  }
  // A way into another hex is a journey's, set out on from the map, and waits for all.
  private crosses(a: Operator): boolean {
    const { module, world } = this.after.campaign, to = Crossing.whither(a);
    return !!to && HexBoundary.crosses(module, world.one('at', 'party') ?? '', to);
  }
  // What may be done within the hour and stays within the town, a way three times in four.
  private next(): Operator | undefined {
    const { campaign } = this.after, left = 60 - campaign.tickState.current.elapsed * 10;
    const acts = campaign.offered().filter(a => ActionTime.minutes(a, campaign.world) <= left
      && !/^(attack|rest)/.test(a.id) && !this.crosses(a));
    const ways = acts.filter(a => Crossing.whither(a)), from = ways.length && this.draw(4) ? ways : acts;
    return from[this.draw(from.length)];
  }
  // The world a watch after all that lies near is in, what is held to its day with it.
  static async settled(s: PlaySession): Promise<string> {
    const near = PendingPlacements.held(s.campaign).filter(p => p.soon || p.due !== undefined).map(p => p.id);
    if (near.length) { await s.command({ key: `take-up:${near.join(',')}` }); }
    await s.command({ key: 'wait' });
    return s.campaign.world.key();
  }
  // Each act done by both, their pages compared; how many of them were done with something still held.
  async walk(steps: number): Promise<number> {
    let early = 0;
    for (let i = 0; i < steps; i++) {
      const key = this.next()?.id;
      if (!key) { break; }
      const [now, then] = [await this.once.command({ key }), await this.after.command({ key })];
      early += Number(AtOnce.held(this.once) > 0);
      this.told.push(key);
      expect([...this.told, AtOnce.page(this.once, now)])
        .toEqual([...this.told, AtOnce.page(this.after, then, this.once)]);
    }
    return early;
  }
}
