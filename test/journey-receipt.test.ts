import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import { EngineTakeUp } from '../web/engine/engine-take-up';
import type { Frame, Message } from '../src/creation/protocol';
import type { PlaySession } from '../src/session/play-session';
import { Digest } from '../src/session/digest';
import { Costs } from '../src/costs';
import { Heard } from './support/heard';
import { Itineraries } from '../src/presentation/itinerary';

// A journey's leg told by its receipt, its frame built only where the journey ends (AX-05; platform-separation.md,
// the trust thread's second step), against the journey as it was, every leg's frame built whole (EngineHost.wholeLegs,
// the oracle). The brief's rule: no performance shortcut may break simulation truth. The same journeys, set out on
// from the same world, come to the same frames (the route, each leg as the page tells it, the stop and why, the place,
// the threats and marks, the time, the purse, the narration and the story) and the same game (its digest), and with
// fewer screens built. Played on through arrivals and every kind of stop kite's roads meet in a dozen journeys: pikes
// let down across the road, danger where it comes, night, and the company set upon on the way, and the journey held
// gone on with after each stop. (Wren's fifteen had met a bar, danger and the set-upon; in today's world it
// meets the first two only in some twenty-five, and the set-upon not in forty-five.)
// (Since OR-632 the places the map alone lays a way to are the screen's mapped, which the page's map lists with its
// roads and destinations, and so are set out for here; twenty-five journeys, since the stops ArrivalAttention adds
// come before the pikes and the danger in fifteen.)
// (In the world of 26 November every seventh place no longer met the pikes, and no journey came to harm on the way
// within twenty-five: every eleventh, twenty-seven journeys meet the pikes, the danger, night and a band that sets
// upon the company, OR-962.) (Since the map draws what the company knows, OR-810, the company is told of every town
// as the milestones tell them, and thirty-six journeys meet a bar, the danger, night and harm on the way; the bar
// now the cudgel-men standing in the road as often as the pikes.)
class Both {
  static readonly alone = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }];
  static readonly two = [...Both.alone, { name: 'Tam', raceId: 'human', classId: 'thief' }];
  // An origin is one member's reason to come, and takes no second (OR-13998): two begin with none.
  static async begin(whole: boolean, party = Both.alone): Promise<{ host: EngineHost; frame: Frame }> {
    // A fight on the way is the page's to choose in: pressed through by the company's own tactics, as the page can.
    const host: EngineHost = new EngineHost((m: Message) => {
      if (m.kind === 'frame' && m.frame.combat) { setTimeout(() => void host.handle({ kind: 'fight', through: true }), 0); }
    });
    host.wholeLegs = whole;
    await host.handle({ kind: 'begin', campaign: 'world', seed: 'kite',
      ...party.length > 1 ? {} : { origin: 'wanderer' }, party });
    // On the earned stage (OR-1245): the places set out for are the map's (charted).
    const earned = await host.handle({ kind: 'earn' }) as Frame;
    // What the world held through the first frame is in before either sets out, in the same steps: a journey set out on
    // as it comes in takes up all that is left in one, and the page between frames in two (PendingPlacements.parts).
    const { up, session } = host as unknown as { up: EngineTakeUp; session: PlaySession };
    await up.first(session);
    // The first journey is to a place its map had before the towns were told of. A frame's chart is laid when it is
    // asked for, no longer as the frame is made (OR-11326): asked for after them it offered four places more, and
    // every journey after the first went elsewhere, with neither the pikes nor the night on its roads.
    const frame = { ...earned, screen: Both.charted(host, earned) };
    // Told of every town, as the milestones tell them: the journeys are the matter here, not how the company hears of
    // where they go (the map draws what the company knows since OR-810, and a fresh wanderer's offered few).
    Heard.towns((host as unknown as { session: PlaySession }).session.campaign);
    return { host, frame };
  }
  // Let go within the spec's own time: the country beyond where the last journey ends is being drawn ahead, 13 s of it
  // on a busy machine, and the hook that lets go of every host (test/support/hosts-let-go) has a lane's few seconds.
  static async letGo(...both: { host: EngineHost }[]): Promise<void> {
    for (const { host } of both) { await host.letGo(); }
  }
  static digest(host: EngineHost): string {
    return Digest.of((host as unknown as { session: PlaySession }).session.campaign);
  }
  // What the page's story keeps of the game (the transcript's entries), as each way told it.
  static entries(host: EngineHost): string {
    return JSON.stringify((host as unknown as { log: unknown[] }).log);
  }
  static campaign(host: EngineHost) { return (host as unknown as { session: PlaySession }).session.campaign; }
  // The map's chart, read at once and asked of neither host.
  static charted(host: EngineHost, frame: Frame) { return Itineraries.charted(this.campaign(host), frame.screen); }
  // The frame as the page is given it, but for how long its parts took to build.
  static shown(frame: Frame): string { return JSON.stringify({ ...frame, timing: undefined }); }
  // Where a journey from here sets out for: the way held, gone on with; else one of the places the map offers (its
  // mapped too, the places the map alone lays a way to since OR-632, as the page's map lists them: MapView).
  // Every eleventh by id: the map lists its places in the order the world came to hold them, and the company's own
  // (the home town's outskirts and undertown, its part: OR-4544) are held after the country's other modules since the
  // country is made apart from who comes, where one module whole had held them among the country's. Picked by that
  // order, the journeys had encoded the entanglement itself (seam-1130: the same places offered, four listed later,
  // and the journeys met nothing but arrivals); picked by id, the journeys are those main took, stop for stop.
  static whither(host: EngineHost, frame: Frame, n: number): string | undefined {
    const screen = Both.charted(host, frame);
    // The country's own places, not the provinces' ways in (region__gate_…), as the companion's journeys below: every
    // adventure placed adds a way in, and had moved which place every eleventh was (integrate3-1201).
    const offered = [...screen.roads ?? [], ...screen.destinations ?? [], ...screen.mapped ?? []]
      .filter(p => !p.id.startsWith('region__gate_')).sort((x, y) => x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
    // From within a site the map sets out for nowhere until its way out is walked: the walks about the town, then (the
    // journeys had ended on top of the old stones, 29 legs in).
    const from = offered.length ? offered : screen.around ?? [];
    return frame.bound?.id ?? from[(n * 11) % Math.max(1, from.length)]?.id;
  }
}

describe('a journey told leg by leg from its receipts', () => {
  // What a world held back is taken up by the journeys alone, never by a timer while the other of the two hosts is at
  // its own (EngineTakeUp.at): which of them had the time to had turned on how long the other's journey took.
  const grace = EngineTakeUp.grace;
  beforeAll(() => { EngineTakeUp.grace = 1e9; });
  afterAll(() => { EngineTakeUp.grace = grace; });
  it('comes to the frames and the game the journey built leg by leg came to, with fewer screens', async () => {
    const whole = await Both.begin(true), told = await Both.begin(false);
    expect(Both.shown(told.frame)).toBe(Both.shown(whole.frame));
    const stops = new Set<string>(), screens = { whole: 0, told: 0 };
    let [a, b] = [whole.frame, told.frame], legs = 0, held = 0;
    for (let n = 0; n < 36 && a.screen.running; n++) {
      const to = Both.whither(whole.host, a, n);
      if (!to) { break; }
      if (a.bound) { held++; }
      const before = Costs.mark();
      a = await whole.host.handle({ kind: 'travel', destination: to }) as Frame;
      const between = Costs.mark();
      b = await told.host.handle({ kind: 'travel', destination: to }) as Frame;
      screens.whole += Costs.since(before).screen!.n - (Costs.since(between).screen?.n ?? 0);
      screens.told += Costs.since(between).screen!.n;
      expect([n, Both.shown(b)]).toEqual([n, Both.shown(a)]);
      expect([n, Both.digest(told.host)]).toEqual([n, Both.digest(whole.host)]);
      expect([n, Both.entries(told.host)]).toEqual([n, Both.entries(whole.host)]);
      stops.add((a.travel!.stopped ?? (a.travel!.arrived ? 'arrived' : '')).split(/[,.:]/)[0]!);
      legs += a.travel!.legs.length;
    }
    // Each kind of stop met (so that the equality is not of arrivals alone), and legs told without their frames. A bar
    // across the road is the pikes let down or a band standing in it (the cudgel-men out of the hedge). Harm on a leg
    // (OR-773's case) is not met on these journeys since a road's roll is the band's fortune for the day (OR-1345):
    // kite's road bands stop the journey before they set upon it, which the danger and the bar here are. (Since the
    // country's footpads stand on its roads, OR-12097, they are the bar, and a day's road ends weary before the night.)
    expect([...stops]).toEqual(expect.arrayContaining(['arrived', 'There is danger here', 'You are weary']));
    const bar = /^Pikes come down across the road|stand in the road$|^Ahead on the road /;
    expect([...stops].some(s => bar.test(s))).toBe(true);
    expect(held).toBeGreaterThan(0);
    expect(legs).toBeGreaterThan(30);
    expect(screens.told).toBeLessThan(screens.whole - legs / 2);
    await Both.letGo(whole, told);
  }, 600000);
  // A company of two on the same roads, other journeys (every thirteenth place): the pikes, night, weariness, and a
  // band that sets upon the company on the way, its fight with what one of the two calls out in it (a bark), each leg
  // told by its receipt where it can be and the same frames, story and game as every leg's frame built whole (OR-1361).
  // The places set out for are the country's own, not the provinces' ways in (region__gate_…): every adventure placed
  // adds a way in to what the map offers, and so moved which place every seventh was (integrate-1129: Woadsel, Selve
  // and Sennow's three ways in made 123 places 127, and the company set out for Wrayford's gate at the fourth journey
  // and was set upon there before night came on, every frame, story and game still the same both ways). Without the
  // ways in, the journeys do not move as adventures are placed; every thirteenth met all four in seventeen. Since a way
  // about a town takes a short walk's minutes (OR-8151) and a town's ways follow its quarters (OR-8098), every
  // thirteenth meets no band on the way within forty-five; every seventeenth meets all four, and weariness and the
  // danger, by the twenty-second, its band's fight ending the life.
  // (Every seventeenth met no band on the way within forty-five once the map left out the rooms of a site whose way in
  // it marks, OR-13880, 31 December, for the places are counted off that map. A mark more or fewer is no part of what
  // is held here: each fifteen journeys go by a stride of their own, and they end once all four have been met.)
  // With a companion beside, the twentieth journey had ended with another act gold: the pages the engine worked out on
  // the way were remembered as shown to the player where every leg's frame was built, and not where a receipt told the
  // leg (LedPages, OR-13908). Two meet no pikes in ninety journeys and nobody sets upon them, so theirs are counted.
  const alike = async (party: typeof Both.alone, wanted: string[], least: number) => {
    const whole = await Both.begin(true, party), told = await Both.begin(false, party);
    const stops = new Set<string>(), strides = [17, 13, 19, 11, 23, 7];
    let [a, b] = [whole.frame, told.frame];
    for (let n = 0; n < 90 && a.screen.running && (n < least || !wanted.every(s => stops.has(s))); n++) {
      // Nor a grown story's (region__lk…), offered once somebody has brought its trouble up as the company went by
      // (OR-11113), which moved every seventeenth.
      const screen = Both.charted(whole.host, a);
      const offered = [...screen.roads ?? [], ...screen.destinations ?? [], ...screen.mapped ?? []]
        .filter(p => !/^region__(?:gate_|lk)/.test(p.id));
      const to = a.bound?.id ?? offered[(n * strides[Math.floor(n / 15)]!) % Math.max(1, offered.length)]?.id;
      if (!to) { break; }
      a = await whole.host.handle({ kind: 'travel', destination: to }) as Frame;
      b = await told.host.handle({ kind: 'travel', destination: to }) as Frame;
      expect([n, Both.shown(b)]).toEqual([n, Both.shown(a)]);
      expect([n, Both.digest(told.host)]).toEqual([n, Both.digest(whole.host)]);
      expect([n, Both.entries(told.host)]).toEqual([n, Both.entries(whole.host)]);
      stops.add((a.travel!.stopped ?? (a.travel!.arrived ? 'arrived' : '')).split(/[,.:]/)[0]!);
    }
    expect([...stops]).toEqual(expect.arrayContaining(wanted));
    await Both.letGo(whole, told);
    return Both.campaign(told.host).history;
  };
  it('comes to the same frames, story and game through a fight on the way', async () => {
    const history = await alike(Both.alone,
      ['arrived', 'Pikes come down across the road', 'Night has come on', 'You were set upon on the way'], 0);
    expect(history.some(e => e.prelude && (e.voiced ?? []).some(v => v.kind === 'bark'))).toBe(true);
  }, 600000);
  it('comes to the same with a companion beside', async () => {
    const history = await alike(Both.two, ['arrived', 'There is danger here', 'Night has come on'], 24);
    expect(history.length).toBeGreaterThan(24);
  }, 600000);
});
