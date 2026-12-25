import { describe, expect, it } from 'bun:test';
import { EntityIndex, Spatial } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { ChartModel } from '../src/presentation/chart-model';
import { LandModel } from '../src/presentation/land-model';
import { LandWalk } from '../src/presentation/land-walk';
import { Travel } from '../src/session/travel';
import { Itineraries, type Leg } from '../src/presentation/itinerary';
import { ScreenModel } from '../src/ui/screen-model';
import { PlaySession, type SessionCheckpoint } from '../src/session/play-session';
import { TravelCensus } from '../scripts/travel-census';
import { Played } from './support/played';
import type { CreatureStore } from '../src/creature-store';

// Travel continuity (the owner's trust contracts, 18 November, E and G): a journey is a sequence of real steps. Each
// leg travelled moves the company from where it was to where the leg goes, spends the leg's time, has the company know
// the land from where it now stands (and nothing it has not come near), and is a point where the journey can be
// stopped by the world as it now is: not by a roll made when it set out, nor one put off to its end. And what comes
// on the way that asks nothing of the player (a pedlar's wave far off) is told with the leg, and the journey goes on.
class Walked {
  // a1 begun once, and each case from that beginning again (PlaySession.resume).
  private static begun?: Promise<SessionCheckpoint>;
  static async start(): Promise<PlaySession> {
    this.begun ??= PlayTool.start(PlayTool.parse(['--world', 'a1', '--as', 'human/warrior/Wenna']))
      .then(x => x.journey.session.checkpoint());
    return PlaySession.resume(structuredClone(await this.begun));
  }
  // A stretch of open country six to eight hexes off, chosen on the map (see TravelCensus.open).
  static far(s: PlaySession): string {
    const c = s.campaign;
    return TravelCensus.open(c, ScreenModel.build(c), 1)[0]!.id;
  }
  static hurt(s: PlaySession) {
    const c = s.campaign, one = c.readout.creatures.find(x => c.readout.partyIds.includes(x.id))!.id;
    const lease = (c as unknown as { creatures: CreatureStore }).creatures.acquire([one]);
    try { lease.creatures[0]!.state.hp -= 1; lease.commit(lease.creatures); } finally { lease.release(); }
  }
  static land(s: PlaySession) { return ScreenModel.build(s.campaign).region!.land!; }
  static hexes(width: number, a: number, b: number): number {
    return TravelCensus.span({ width, here: a }, { width, here: b });
  }
}

describe('a journey travelled', () => {
  it('moves, spends its time and knows the land from each leg, as each leg is made', async () => {
    const s = await Walked.start(), c = s.campaign, to = Walked.far(s), plan = Itineraries.plan(c, to)!;
    const broken: string[] = [];
    let n = 0;
    const done = await Travel.go({ campaign: c, perform: async (command: string) => {
      const leg: Leg = plan.legs[n++]!, was = c.world.one('at', c.playerActor!), from = c.readout.elapsed;
      const before = Walked.land(s), event = await Played.perform(s, command), after = Walked.land(s);
      const here = c.world.one('at', c.playerActor!), spent = (c.readout.elapsed - from) * 10;
      if (here === was || here !== leg.to) { broken.push(`leg ${n}: at ${here}, not ${leg.to}`); }
      if (spent < leg.minutes - 10 || spent <= 0) { broken.push(`leg ${n}: ${spent} minutes of ${leg.minutes}`); }
      // Known from where it stands: the cell come to and those about it, and nothing it knew forgotten.
      const about = [after.here!, ...Array.from({ length: after.width * after.height }, (_, i) => i)
        .filter(x => Walked.hexes(after.width, x, after.here!) === 1 && after.cover[x] !== undefined)];
      if (!after.known.includes(after.here!)) { broken.push(`leg ${n}: the cell come to, ${after.here}, unknown`); }
      if (!about.some(x => !before.known.includes(x)) && !before.known.includes(after.here!)) {
        broken.push(`leg ${n}: nothing learned of the land come to`);
      }
      if (before.known.some(x => !after.known.includes(x))) { broken.push(`leg ${n}: land forgotten`); }
      return event;
    } }, to);
    expect(broken).toEqual([]);
    expect(done.legs.length).toBeGreaterThanOrEqual(5);
  }, 60000);
  // The counterexample a roll made up front, or one put off to the journey's end, would fail: a hurt that comes on the
  // third leg stops the journey there, not before it and not legs later.
  it('is stopped by what the world has come to at the leg it comes on', async () => {
    const s = await Walked.start(), c = s.campaign, to = Walked.far(s);
    let n = 0;
    const done = await Travel.go({ campaign: c, perform: async (command: string) => {
      const event = await Played.perform(s, command);
      // The hurt written through the store (a lease committed), never in place: a record lent lies frozen (OR-10220).
      if (++n === 3) { Walked.hurt(s); }
      return event;
    } }, to);
    expect([done.legs.length, done.stopped]).toEqual([3, 'Someone was hurt on the way']);
  }, 60000);
  // A pedlar seen far off on the sheep-track, with nothing to be had of them but news, is told with the leg it was
  // seen on and the journey goes on: it had stopped this one at the fourth leg, to be set out on again. Its
  // counterexample is the same leg with something there that asks the player (Travel.weighty): it would stop.
  // Cloudreach's march-stone by its name: laid since AR-21 by no second road it only touched (as quick across the
  // country), it is ten hexes off, past the census's six to eight.
  // Since OR-810 the stone is on no fresh life's map (nobody in a1 tells of it, and it is ten hexes off: OR-811), so
  // it is set out for by its id, as a journey told it would be; what the map offers is map-draws-knowledge's.
  it('goes on past what asks nothing of the player, and tells it with the leg', async () => {
    const s = await Walked.start(), c = s.campaign;
    const stone = c.module.entities.find(e => e.space && /Cloudreach/.test(e.name))!;
    const done = await Travel.go({ campaign: c, perform: (command: string) => Played.perform(s, command) }, stone.id);
    // Whatever else the way holds (on 25 December a danger, three legs on), she does not stop it: legs come after hers.
    const met = done.legs.findIndex(l => /pedlar/.test(l.passed ?? ''));
    expect(met).toBeGreaterThanOrEqual(0);
    expect(done.legs.length).toBeGreaterThan(met + 1);
    expect(done.stopped ?? '').not.toMatch(/pedlar/);
  }, 60000);
  // Open (TC row): a road is one place, and coming onto it anywhere has the map know the whole of it and the land
  // beside it: on a1 the second leg, onto the road between Lowmouth and Mistshaw at its junction, made known hexes
  // three beyond where the company turned off it into the open country (26, 27, 47, 66, 67). Passes the day the map
  // knows no more than the company has come near.
  it.failing('knows nothing new far from where each leg comes', async () => {
    const s = await Walked.start(), c = s.campaign, far: string[] = [];
    await Travel.go({ campaign: c, perform: async (command: string) => {
      const before = Walked.land(s), event = await Played.perform(s, command), after = Walked.land(s);
      far.push(...after.known.filter(x => !before.known.includes(x) && Walked.hexes(after.width, x, after.here!) > 3)
        .map(x => `${command}: ${x}`));
      return event;
    } }, Walked.far(s));
    expect(far).toEqual([]);
  }, 60000);
  // Open (TC row): a road leg goes all its hexes at once, the company on the way and at none of them, so nothing on
  // the road between its ends can meet it and the land along it is known only once it has come (iscoed's road to the
  // Tolleth gate: seven hexes, one leg of 230 minutes). Passes the day every leg is a hex.
  it.failing('goes one hex a leg, by road as across country', async () => {
    const s = (await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']))).journey.session;
    const c = s.campaign, road = TravelCensus.far(c, 1)[0]!, spans: number[] = [];
    await Travel.go({ campaign: c, perform: async (command: string) => {
      const before = Walked.land(s), event = await Played.perform(s, command), after = Walked.land(s);
      spans.push(Walked.hexes(after.width, before.here!, after.here!));
      return event;
    } }, road.id);
    expect(Math.max(...spans)).toBeLessThanOrEqual(1);
  }, 60000);
});

// The land gone through on a journey is known from its start to its end (OR-10760; the owner, 28 December: "not all
// terrain getting illuminated as we travel, leaving gaps between the source and destination -- so how did we actually
// get there?"). A trail through wild country is one leg of a journey however many hexes it runs, and only the hexes
// about its two ends had been lit. Held of every long trail of a few countries: both its ends gone to, each hex
// between them is lit, and the known land joins the one to the other.
describe('the land of a trail gone along', () => {
  it.each(['a1', 'kite', 's0'])('is known from end to end, on every trail of %s', async seed => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Wenna']));
    const c = journey.session.campaign, w = c.world;
    const byId = EntityIndex.of(c.module.entities).byId;
    const model = () => new ChartModel(w, c.playerActor!, byId);
    const { chart } = model().land(new Set())!;
    const cell = (id: string) => Spatial.ancestry(byId, id).map(e => chart.places[e.id]).find(x => x !== undefined);
    const tracks = w.related('passageKind').filter(r => r.args[1] === 'way_track').flatMap(r => w.related('connects')
      .filter(x => x.args[0] === r.args[0])).map(x => ({ id: x.args[0]!, a: x.args[1]!, b: x.args[2]! }));
    const span = (from: number, to: number) => TravelCensus.span({ width: chart.width, here: from },
      { width: chart.width, here: to });
    const long = tracks.map(t => ({ ...t, from: cell(t.a), to: cell(t.b) }))
      .filter(t => t.from !== undefined && t.to !== undefined && span(t.from, t.to) > 3);
    expect(long.length).toBeGreaterThan(0);
    const broken = long.flatMap(t => {
      const known = model().land(new Set([t.a, t.b]))!.known, joined = new Set([t.from!]);
      for (const at of joined) { LandModel.round(chart, at).filter(x => known.has(x)).forEach(x => joined.add(x)); }
      const dark = LandWalk.between(chart, t.from!, t.to!).filter(x => !known.has(x));
      return dark.length || !joined.has(t.to!) ? [`${t.id}: dark ${dark.join()}, joined ${joined.has(t.to!)}`] : [];
    });
    expect(broken).toEqual([]);
  }, 60000);
});
