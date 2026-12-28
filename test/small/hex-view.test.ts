import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import { ScreenViews } from '../../src/presentation/screen-views';
import { PartyAside } from '../../src/creation/party-aside';
import { DoableJourneys } from '../../src/presentation/doable-journeys';
import type { HexDrawn, Screen } from '../../src/presentation/screen-types';
import type { Frame, Message } from '../../src/creation/protocol';
import { EngineHost } from '../../web/engine/engine-host';

// The hex the company is in, as it knows it (OR-10939's and OR-9205's first form; DR-313, DR-380, DR-409): an engine
// view every client has in the party's aside, read from the module's own places and ways. Only what is known is on it,
// each place always at the same spot, and nothing on it changes a row of the page. Hythe in the fen about it: a town of
// two rooms, a barrow with an open mouth and a chamber under it, an old weir nobody has spoken of, and a day's walk
// east to the bounds; the near fen, over the edge.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region.
  Place t1 "the fen about Hythe" is wilderness within region.
  Place hythe "Hythe" is settlement within region.
  Place green "the green" is room within hythe outdoors.
  Place inn "the inn" is room within hythe.
  Place barrow "Lacrimerecs" is site within region.
  Place mouth "the mound's mouth" is room within barrow outdoors.
  Place chamber "the chamber" is room within barrow underground 1 down.
  Place weir "the old weir" is site within region.
  Place sluice "the broken sluice" is room within weir outdoors.
  Place bounds "the bounds of Hythe" is site within region.
  Place half "the empty hayfold" is room within bounds outdoors.
  Place edge "the east bounds of Hythe" is room within bounds outdoors.
  Passage inn_door "the inn door" is door between green and inn.
  Passage green_out "the town's end" is path between green and t1.
  Passage t1_t0 "the fen" is path between t1 and t0 taking 60 minutes.
  Passage t1_mouth "the mound path" is path between t1 and mouth taking 40 minutes.
  Passage mouth_down "the low stair" is stair between mouth and chamber.
  Passage mouth_weir "the overgrown path" is path between mouth and sluice taking 20 minutes hidden until weir_known.
  Entity weir_known: fact "an old weir past the mound".
  Passage walk_out "the walk east" is path between t1 and half taking 10 hours.
  Passage walk_on "the walk on east" is path between half and edge taking 10 hours.
  Initially Assert edgeward(walk_out, edge). Initially Assert edgeward(walk_on, edge).
  Company party "You" of 1 at green.
  Relation looked(entity). Objective mound when not looked(chamber) toward chamber "Look under the long mound.".
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {}, places: { t0: 0, t1: 1, hythe: 1 } };
const start = (more = '') => Tiny.start(fen + more, { chart, horizon: ['belongings', 'care'] });
const laid = (t: Tiny) => ScreenViews.drawn(t.campaign, t.screen, ['chart', 'hex']);
const hex = (t: Tiny): HexDrawn => laid(t).hex!;
const go = (t: Tiny, way: string, to: string) => t.perform(`go(t__${way},t__${to})`);
const ids = (h: HexDrawn) => h.places.map(p => p.id.replace('t__', '')).sort();
const place = (h: HexDrawn, id: string) => h.places.find(p => p.id === `t__${id}`)!;
describe('the hex the company is in', () => {
  it('has the town whole and what is known from it, and nothing the company has not heard of', async () => {
    const t = await start();
    expect(ids(hex(t))).toEqual(['hythe', 't1']);
    expect(place(hex(t), 'hythe')).toMatchObject({ kind: 'town', name: 'Hythe', here: true, been: true, x: 0.5, y: 0.5 });
    await go(t, 'green_out', 't1');
    const h = hex(t);
    // Never the weir, whose path is unfound, nor the next hex over, which is the world map's.
    expect(ids(h)).toEqual(['half', 'hythe', 'mouth', 't1']);
    expect(place(h, 't1')).toMatchObject({ kind: 'open', here: true });
    expect(h.name).toBe('the fen about Hythe');
    expect(h.ways.find(w => w.id === 't__t1_mouth')).toEqual({ id: 't__t1_mouth', from: 't__t1', to: 't__mouth',
      kind: 'path', minutes: 40 });
  });
  it('has every place and way of the hex for whoever carries a map of the district, but what has to be found', async () => {
    const t = await start(`
      Item chart "a map of the district" is map at green.`);
    expect(ids(hex(t))).toEqual(['hythe', 't1']);
    await t.perform('take_item(t__chart,t__member_party_1)');
    const h = hex(t);
    expect(ids(h)).toEqual(['barrow', 'edge', 'half', 'hythe', 'mouth', 't1']);
    expect(h.places.filter(p => p.been).map(p => p.name)).toEqual(['Hythe']);
    expect(h.ways.map(w => w.id.replace('t__', ''))).toEqual(['green_out', 'mouth_down', 't1_mouth', 'walk_on', 'walk_out']);
    // It is a thing to read, and opens no way: the page's rows are those of a company without one.
    const rows = (x: Tiny) => laid(x).exits.map(e => e.acts.map(a => a.command));
    expect(rows(t)).toEqual(rows(await start()));
  });
  it('keeps each place where it stood as more is found, and draws a deep by its site', async () => {
    const t = await start();
    await go(t, 'green_out', 't1');
    const before = hex(t);
    await go(t, 't1_mouth', 'mouth');
    await go(t, 'mouth_down', 'chamber');
    const after = hex(t);
    expect(ids(after)).toEqual(['barrow', 'half', 'hythe', 'mouth', 't1']);
    expect(place(after, 'barrow')).toMatchObject({ kind: 'deep', here: true });
    for (const p of before.places) {
      const { x, y } = after.places.find(q => q.id === p.id)!;
      expect([p.id, x, y]).toEqual([p.id, p.x, p.y]);
    }
  });
  it('marks where the aim followed goes', async () => {
    const t = await start();
    await go(t, 'green_out', 't1');
    expect(hex(t).places.some(p => p.aim)).toBe(false);
    await Played.leg(t.session, 'follow:t__mound');
    await go(t, 't1_mouth', 'mouth');
    expect(hex(t).places.filter(p => p.aim).map(p => p.id)).toEqual(['t__barrow']);
  });
  // The stair written in the town and an hour from it (careful-reader-v3-13, P102: "Brookland (your aim)" to a company
  // standing over it; OR-12766).
  it('draws a room of the town that opens on none of its others as itself, and the aim down it there', async () => {
    const t = await start(`Place stair "the stair under the mound" is room within hythe underground 1 down.
      Passage mouth_stair "the cut steps" is stair between mouth and stair.
      Objective below when not looked(stair) toward stair "Go down the cut steps.".`);
    await go(t, 'green_out', 't1');
    await Played.leg(t.session, 'follow:t__below');
    await go(t, 't1_mouth', 'mouth');
    expect(hex(t).places.filter(p => p.aim).map(p => [p.id, p.name, p.kind]))
      .toEqual([['t__stair', 'the stair under the mound', 'deep']]);
    await go(t, 'mouth_stair', 'stair');
    expect(place(hex(t), 'stair')).toMatchObject({ here: true });
    expect(place(hex(t), 'hythe')).not.toHaveProperty('here');
  });
  // The overturned cart is written in its town, eighty minutes down the pay road from the inn (careful-reader-v3-14,
  // P101: "Here: Streamvillage"; OR-12961).
  it('draws a room of the town that only a longer way than a street opens on as itself', async () => {
    const t = await start(`Place cart "the overturned cart" is room within hythe outdoors.
      Passage pay_road "the pay road" is path between inn and cart taking 80 minutes.`);
    await go(t, 'inn_door', 'inn');
    expect(place(hex(t), 'hythe')).toMatchObject({ here: true });
    await go(t, 'pay_road', 'cart');
    expect(place(hex(t), 'cart')).toMatchObject({ here: true, name: 'the overturned cart' });
    expect(place(hex(t), 'hythe')).not.toHaveProperty('here');
  });
  it('has the side walked out to on the rim, on the side it lies', async () => {
    const t = await start();
    await go(t, 'green_out', 't1');
    const half = place(hex(t), 'half');
    expect(half.x).toBeGreaterThan(0.7);
    expect(half.y).toBeCloseTo(0.5, 2);
  });
  it('is in the party\'s aside, said in a line for a client that prints, and leaves the page\'s rows as they were', async () => {
    const t = await start(), was = t.screen;
    await go(t, 'green_out', 't1');
    const now = t.screen, seen = laid(t), shown = PartyAside.of({ screen: seen, leaf: {} });
    expect(shown.hex!.drawn).toBe(seen.hex!);
    expect(PartyAside.lines(shown).at(-1)).toMatch(/^Known hereabouts: Hythe; the fen about Hythe \(you are here\); /);
    expect({ ...seen, hex: undefined, chart: undefined }).toEqual({ ...now, hex: undefined, chart: undefined });
    expect(was.exits.some(e => DoableJourneys.beyond(was, { command: e.acts[0]?.command }))).toBe(false);
  });
  // OR-11323: laid within the frame, it had been 200 ms of a life's first page, before anything on the page drew it.
  it('is sent the page only while its aside is open, after the frame, and never in it or in the press that opens it', async () => {
    const t = await start(), sent: Extract<Message, { kind: 'hex' }>[] = [];
    const host = new EngineHost(m => { if (m.kind === 'hex') { sent.push(m); } });
    // Each thing asked of it, and how many times the hex had been sent as it was answered, and once it was let be:
    // until as many have come as are to (a slow runner had not laid one in 30 ms), and a moment for one too many.
    const asked = async (ask: () => unknown, due = 0) => {
      const value = await ask(), then = sent.length;
      for (let ms = 0; sent.length < due && ms < 3000; ms += 10) { await Bun.sleep(10); }
      await Bun.sleep(30);
      return { value, sent: [then, sent.length] };
    };
    const walk = async (way: string, to: string, due: number) => {
      const command = `go(t__${way},t__${to})`, done = await asked(() => host.handle({ kind: 'perform', command }), due);
      return { ...done, screen: (done.value as Frame).screen };
    };
    // The hex, as the view has it of the screen that frame was told with.
    const as = (screen: Screen) => ({ kind: 'hex', at: screen.place.id,
      hex: ScreenViews.drawn(t.campaign, screen, ['hex']).hex }) as const;
    const first = await asked(() => host.adopt(t.session)), { screen } = first.value as Frame;
    expect(screen.hex).toBeUndefined();
    expect(first.sent).toEqual([0, 0]);
    expect(await asked(() => host.handle({ kind: 'hex', open: true }), 1)).toEqual({ value: null, sent: [0, 1] });
    expect(sent[0]).toEqual(as(screen));
    expect(sent[0]!.hex!.places.find(p => p.here)!.id).toBe('t__hythe');
    const out = await walk('green_out', 't1', 2);
    expect(out.screen.hex).toBeUndefined();
    expect(out.sent).toEqual([1, 2]);
    expect(sent[1]).toEqual(as(out.screen));
    expect(sent[1]!.hex!.places.find(p => p.here)!.id).toBe('t__t1');
    // Put away, it is laid no more; opened again, it is sent as it now is.
    await asked(() => host.handle({ kind: 'hex', open: false }));
    const back = await walk('green_out', 'green', 2);
    expect(back.sent).toEqual([2, 2]);
    await asked(() => host.handle({ kind: 'hex', open: true }), 3);
    expect(sent.at(-1)).toEqual(as(back.screen));
    await host.letGo();
  });
});
