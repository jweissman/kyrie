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
import { TakingUp } from '../../src/session/taking-up';
import { ActionTime } from '../../src/time/action-time';
import { ScreenModel } from '../../src/ui/screen-model';

// A press made at once after a life's first page waits for no more of what the world held through that page than it
// needs (PendingPlacements.needs, OR-7850), and comes to the same page as one made after all of it is in: the same
// words, rows, marks, ways, plan and faces, at every act of a walk through the life's first hour.
export class AtOnce {
  readonly told: string[] = [];
  private constructor(readonly once: PlaySession, readonly after: PlaySession, private seed: number,
    private readonly read?: Record<'once' | 'after', number>) {}
  static async of(life: PlaySession, seed: number): Promise<AtOnce> {
    const pair = new AtOnce(life.copy(), life.copy(), seed);
    await pair.after.soon();
    return pair;
  }
  // Two lives of one world pressed at once, the clock of the machine saying of the one that its page had been read long
  // enough, and of the other that it had not, at every press (TakingUp.reading): the other takes up along with a press
  // that needs none the fewest another needs (PendingPlacements.alongside), however many they are here.
  static clocked(life: PlaySession, seed: number): AtOnce {
    return new AtOnce(life.copy(), life.copy(), seed, { once: -Infinity, after: Infinity });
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
  // Whether an act done by the one pressed at once would leave none of it held.
  private empties(a: Operator, needs: ReadonlyMap<string, readonly string[]>): boolean {
    const held = PendingPlacements.held(this.once.campaign).filter(p => p.soon), ids = needs.get(a.id) ?? [];
    return held.length > 0 && held.every(p => ids.includes(p.id));
  }
  // What may be done within the hour and stays within the town, a way three times in four. keeping: no way into where
  // all that is held stands, which would end the walk's claim: on s0 the smith's shop is such a one since a band's
  // price is put on a door there, and both walks went in by their fourth act.
  private next(keeping = false): Operator | undefined {
    const { campaign } = this.after, left = 60 - campaign.tickState.current.elapsed * 10;
    const needs = keeping ? PendingPlacements.needs(this.once.campaign) : new Map<string, readonly string[]>();
    const acts = campaign.offered().filter(a => ActionTime.minutes(a, campaign.world) <= left
      && !/^(attack|rest)/.test(a.id) && !this.crosses(a) && !(keeping && this.empties(a, needs)));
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
  private async pressed(which: 'once' | 'after', key: string): Promise<Commanded> {
    const { reading } = TakingUp, { along } = PendingPlacements;
    if (this.read) { TakingUp.reading = this.read[which]; PendingPlacements.along = Infinity; }
    try { return await this[which].command({ key }); } finally {
      TakingUp.reading = reading; PendingPlacements.along = along;
    }
  }
  // What each took up, and at which of its steps.
  taken(): string[][] {
    return [this.once, this.after].map(s => s.transcript.steps.flatMap((x, i) =>
      x.command.startsWith('take-up:') ? [`${i} ${x.command}`] : []));
  }
  // Two walks of nine acts, each pressed at once and after all is in. More than half of the acts are done with some
  // still held, so that the sameness says something.
  static async same(world: string): Promise<void> {
    const life = await this.life(world);
    let early = 0;
    for (const seed of [7, 1016]) {
      const pair = await this.of(life, seed);
      early += await pair.walk(9);
      expect(await this.settled(pair.once)).toBe(await this.settled(pair.after));
    }
    expect(early).toBeGreaterThan(9);
  }
  // Whether a press that needs none takes some up along with it turns on how long the page has been read, by the clock
  // of the machine (TakingUp.reading): neither the world, the faces nor the words do, at any press or once all is in.
  // The two did take up otherwise, or nothing would be said by it.
  static async whicheverClock(world: string): Promise<void> {
    const pair = this.clocked(await this.life(world), 7), early = await pair.walk(9), [read, hurried] = pair.taken();
    expect(early).toBeGreaterThan(4);
    expect(hurried).not.toEqual(read);
    expect(await this.settled(pair.once)).toBe(await this.settled(pair.after));
    expect(this.page(pair.once, undefined)).toBe(this.page(pair.after, undefined));
  }
  // Each act done by both, their pages compared; how many of them were done with something still held.
  async walk(steps: number): Promise<number> {
    let early = 0;
    for (let i = 0; i < steps; i++) {
      const key = this.next(i < 6)?.id;
      if (!key) { break; }
      const now = await this.pressed('once', key), then = await this.pressed('after', key);
      early += Number(AtOnce.held(this.once) > 0);
      this.told.push(key);
      expect([...this.told, AtOnce.page(this.once, now)])
        .toEqual([...this.told, AtOnce.page(this.after, then, this.once)]);
    }
    return early;
  }
}
