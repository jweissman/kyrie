import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Itineraries } from '../../src/presentation/itinerary';
import { ScreenModel } from '../../src/ui/screen-model';
import { Doable } from '../../src/presentation/doable';
import { ChartLaid, type ChartSent } from '../../src/frame/chart-laid';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame, Message, Request } from '../../src/creation/protocol';
import { EngineHost } from '../../web/engine/engine-host';
import { ChartHeld } from '../../web/reader/chart-held';
import type { ReaderApp } from '../../web/reader/reader-app';

// The map's chart and a life that has the map (OR-11326): it had paid for the whole chart on every page, the map open
// or not. The page's frame goes with the journeys its rows draw and no more; the chart follows it by itself, and is
// what the map drew before, row for row. Hythe in the fen about it, a tanyard spoken of within the hex and a long mound
// in the next, the aim, with open country about it that only the map draws.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region at 0, 0.
  Place t1 "the fen about Hythe" is wilderness within region at 1, 0.
  Place t2 "the far fen" is wilderness within region at 2, 0.
  Place hythe "Hythe" is settlement within region at 1, 0.
  Place green "the green" is room within hythe at 0, 0 outdoors.
  Place lane "Tanners' Lane" is room within hythe at 1, 0 outdoors.
  Place yard "the tanyard" is room within hythe at 2, 0 outdoors.
  Passage green_lane "the lane's end" is path between green and lane.
  Passage lane_yard "the yard gate" is path between lane and yard.
  Place barrow "Lacrimerecs" is site within region at 0, 0.
  Place mouth "a door of stone in a long mound" is room within barrow at 0, 0 outdoors.
  Entity heard: fact "a long mound out in the near fen".
  Initially Assert established(heard). Initially Assert leadsTo(heard, barrow). Initially Assert knows(party, heard).
  Entity yard_heard: fact "a tanyard behind the lane".
  Initially Assert established(yard_heard). Initially Assert leadsTo(yard_heard, yard).
  Initially Assert knows(party, yard_heard).
  Passage green_out "the town's end" is path between green and t1.
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t1_t2 "the causeway" is path between t1 and t2.
  Passage t0_mouth "the mound's foot" is path between t0 and mouth.
  Company party "You" of 1 at green.
  Relation looked(entity). Objective mound when not looked(barrow) toward barrow "Look into the long mound.".
  Goal false.`;
const land = { width: 3, height: 1, cover: '...', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, t2: 2, hythe: 1, barrow: 0 } };
const out = 'go(t__green_out,t__t1)', back = 'go(t__green_out,t__green)';

// The page's host on that world, its aim followed, and the charts it has sent since.
const hosted = async (earned = true) => {
  const t = await Tiny.start(fen, { horizon: [], chart: land, earned }), sent: ChartSent[] = [];
  const host = new EngineHost((m: Message) => { if (m.kind === 'chart') { sent.push(m.chart); } });
  host.adopt(t.session);
  const ask = <T>(request: Request) => host.handle(request) as Promise<T>;
  const go = (command: string) => ask<Frame>({ kind: 'perform', command });
  if (earned) { await go('follow:t__mound'); }
  await Bun.sleep(60);
  sent.length = 0;
  return { c: t.campaign, sent, host, ask, go };
};
// The places a journey is planned to while a run goes.
const plans = async <T>(run: () => Promise<T>): Promise<{ of: T; planned: string[] }> => {
  const o = Itineraries as unknown as Record<string, (...a: unknown[]) => unknown>, f = o.plan!, planned: string[] = [];
  o.plan = function (this: unknown, ...a: unknown[]) { planned.push(a[1] as string); return f.apply(this, a); };
  try { return { of: await run(), planned }; } finally { o.plan = f; }
};
// A frame as it came whole, its chart within it: the oracle.
const whole = (c: Awaited<ReturnType<typeof hosted>>['c'], frame: Frame): Frame => {
  const { destinations, roads, mapped } = Itineraries.charted(c, ScreenModel.build(c));
  return MenuTree.framed({ ...frame, screen: { ...frame.screen, destinations, roads, mapped } });
};
describe('the map\'s chart, sent apart from its frame', () => {
  it('is no part of the frame, which plans the aim\'s journey and the leads within the hex, and no other', async () => {
    const { go, sent, host } = await hosted();
    const { of: frame, planned } = await plans(() => go(out));
    expect(ChartLaid.wanted(frame)).toBe(true);
    expect(frame.screen.mapped).toBeUndefined();
    // The gold's own (AimActing), and the lead its menu may offer to set out for: neither Hythe, which the road goes
    // to, nor the fen about, nor the town's places, which are the map's.
    expect([...new Set(planned)].sort()).toEqual(['t__barrow', 't__yard']);
    // The mound, in the next hex, is known to be had, and its row opens the map before the chart has come.
    expect(frame.screen.destinations!.find(d => d.id === 't__barrow')).toMatchObject({ crosses: true, legs: [] });
    expect(Doable.flat(Doable.of(frame.leaf.glance!, frame.screen)).find(r => r.led)?.does).toBe('view:map:t__barrow');
    expect(sent).toEqual([]);
    await host.letGo();
  });
  it('comes after it, all that the map drew when it was in the frame', async () => {
    const { c, go, sent, host } = await hosted();
    const frame = await go(out);
    await Bun.sleep(60);
    expect(sent).toHaveLength(1);
    const laid = ChartLaid.on(frame, sent[0]!)!, was = whole(c, frame);
    expect(laid.screen).toEqual(was.screen);
    expect(laid.question).toEqual(was.question);
    expect(laid.screen.mapped!.map(d => d.id)).toContain('t__t2');
    expect(laid.question!.marks!.journeys!['travel:t__barrow']!.length).toBeGreaterThan(0);
    expect(ChartLaid.wanted(laid)).toBe(false);
    // Gone on from there, it is the chart of a page left behind, and is laid on no other.
    const on = await go(back);
    expect(ChartLaid.on(on, sent[0]!)).toBeUndefined();
    await host.letGo();
  });
  it('comes at once where the map is opened before it has come, the same, and is not sent again', async () => {
    const { c, ask, go, sent, host } = await hosted();
    const frame = await go(out), asked = { n: 0 };
    const request = (r: Request) => { asked.n++; return ask<ChartSent | null>(r); };
    const held = new ChartHeld({ engine: { request } } as unknown as ReaderApp);
    expect(held.laid(frame)).toBeUndefined();
    const map = await held.had(frame), was = whole(c, frame);
    expect({ screen: map.screen, question: map.question }).toEqual({ screen: was.screen, question: was.question });
    // Shut and opened again on the same page, it is there, and nothing is asked for.
    expect(await held.had(frame)).toEqual(map);
    expect(asked.n).toBe(1);
    await Bun.sleep(60);
    expect(sent).toEqual([]);
    await host.letGo();
  });
  it('is laid for no life without the map', async () => {
    const { ask, go, sent, host } = await hosted(false), frame = await go(out);
    expect(ChartLaid.wanted(frame)).toBe(false);
    expect(frame.screen).toMatchObject({ roads: [], mapped: [] });
    await Bun.sleep(60);
    expect(sent).toEqual([]);
    expect(await ask<ChartSent | null>({ kind: 'chart' })).toBeNull();
    await host.letGo();
  });
});
