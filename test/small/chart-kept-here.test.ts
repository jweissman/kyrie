import { afterEach, describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ChartModel } from '../../src/presentation/chart-model';
import { KeptParts } from '../../src/presentation/kept-parts';
import { ScreenModel } from '../../src/ui/screen-model';
import { ScreenViews } from '../../src/presentation/screen-views';

// Each probe on the kernel and the packages it reads (OR-407).
const start: typeof Tiny.start = (kyr, options = {}) => Tiny.start(kyr, { horizon: [], ...options });

// Where the company stands, marked on a chart kept without it (OR-1601): a step between rooms the company has been to
// draws no plan again, only the place marked as here; the chart so marked is the one drawn afresh; and the same plan
// marked at the same place is the same chart, so that what is kept by it is kept still. A hold off the moor, its door
// barred to the company in the dark of the hall beyond, so that what bars a way is told by whether the company is in
// the dark where it stands.
const hold = `
  Place moor "the moor" is room at 0, 0 outdoors.
  Place hold "the hold" is site at 1, 0.
  Place door "the door of the hold" is room within hold at 0, 0 outdoors.
  Place hall "the hall" is room within hold at 1, 0 indoors.
  Place crack "a spy-crack" is room within hold at 2, 0 indoors.
  Passage track "the moor track" is path between moor and door.
  Passage way_in "the way in" is door between door and hall.
  Passage cleft "a cleft in the wall" is path between hall and crack.
  Company party "You" of 1 at door.
  Goal false.`;
const plans = { n: 0 };
// The rooms' plan is a view the page draws (ScreenViews), laid on the screen where it is drawn.
const proto = ChartModel.prototype as unknown as { rooms: (...a: unknown[]) => unknown };
const plan = proto.rooms;
proto.rooms = function (this: ChartModel, ...a: unknown[]) { plans.n++; return plan.apply(this, a); };
const drawn = (t: Tiny) => ScreenViews.drawn(t.campaign, t.screen);
const here = (t: Tiny) => drawn(t).chart?.places.filter(p => p.here).map(p => p.id);

describe('the chart kept without where the company stands', () => {
  it('draws no plan again for a step between rooms been to, and marks where the company stands', async () => {
    const t = await start(hold);
    await t.play('To the hall');
    here(t);
    await t.play('To the door of the hold');
    here(t);
    const drawn = plans.n;
    await t.play('To the hall');
    expect(here(t)).toEqual(['t__hall']);
    await t.play('To the door of the hold');
    expect(here(t)).toEqual(['t__door']);
    expect(plans.n).toBe(drawn);
  });
  it('is the chart drawn afresh, wherever the company stands', async () => {
    const t = await start(hold);
    for (const step of ['To the hall', 'To the door of the hold', 'To the hall', 'To a spy-crack', 'To the hall']) {
      await t.play(step);
      const kept = ScreenViews.drawn(t.campaign, ScreenModel.build(t.campaign));
      KeptParts.keeping = false;
      try {
        const fresh = ScreenViews.drawn(t.campaign, ScreenModel.build(t.campaign));
        expect({ step, chart: kept.chart, region: kept.region })
          .toEqual({ step, chart: fresh.chart, region: fresh.region });
      } finally { KeptParts.keeping = true; }
    }
  });
  it('is the same chart where the same plan is marked at the same place', async () => {
    const t = await start(hold);
    await t.play('To the hall');
    await t.play('To the door of the hold');
    const atDoor = drawn(t).chart;
    await t.play('To the hall');
    expect(drawn(t).chart).not.toBe(atDoor);
    await t.play('To the door of the hold');
    expect(drawn(t).chart).toBe(atDoor!);
  });
});

// The page's views worked out when drawn (OR-8587; ply-framework-2026-12-14.md): the rooms' plan, which only the page
// draws, is laid on the screen where a client draws it (ScreenViews.drawn, as the page's host frames a turn), never
// by every turn's screen (ScreenModel.build), which the runner, the terminal and the rules read. Laid, it is the
// plan drawn whole, at every step; a turn that draws it not works none of it out; and the oracle, which works every
// view out whole beside the one kept, finds a kept view that is not the whole.
const steps = ['To the hall', 'To a spy-crack', 'To the hall', 'To the door of the hold', 'To the hall'];
// How often the rooms' plan is drawn (ChartModel's own, kept or not) while a run goes.
const counted = async (run: () => Promise<void>): Promise<number> => {
  const proto = ChartModel.prototype as unknown as { rooms: (...a: unknown[]) => unknown }, rooms = proto.rooms;
  let n = 0;
  proto.rooms = function (this: ChartModel, ...a: unknown[]) { n++; return rooms.apply(this, a); };
  try { await run(); return n; } finally { proto.rooms = rooms; }
};

describe('the page\'s views, worked out when drawn', () => {
  afterEach(() => { ScreenViews.oracle = false; });
  it('lays the rooms\' plan where it is drawn, the plan drawn whole, and not on every turn\'s screen', async () => {
    const t = await start(hold);
    for (const step of steps) {
      await t.play(step);
      const built = ScreenModel.build(t.campaign), drawn = ScreenViews.drawn(t.campaign, built);
      expect(built.chart).toBeUndefined();
      expect(drawn.region).toBe(built.region);
      expect(drawn.chart?.places.find(p => p.here)?.id).toBe(t.screen.place.id);
      ScreenViews.oracle = true;
      expect(() => ScreenViews.drawn(t.campaign, ScreenModel.build(t.campaign))).not.toThrow();
      ScreenViews.oracle = false;
      expect(ScreenViews.drawn(t.campaign, built).chart).toBe(drawn.chart);
    }
  });
  it('works none of it out for turns that do not draw it', async () => {
    const t = await start(hold);
    expect(await counted(async () => { for (const step of steps) { await t.play(step); } })).toBe(0);
    expect(await counted(async () => { ScreenViews.drawn(t.campaign, t.screen); })).toBe(1);
  });
  it('is held by its oracle to the view worked out whole', async () => {
    const t = await start(hold);
    await t.play('To the hall');
    const stale = ScreenViews.drawn(t.campaign, ScreenModel.build(t.campaign)).chart!;
    await t.play('To a spy-crack');
    const o = ChartModel as unknown as { rooms: (...a: unknown[]) => unknown }, rooms = o.rooms;
    o.rooms = () => ({ chart: stale });
    ScreenViews.oracle = true;
    try {
      const drawing = () => ScreenViews.drawn(t.campaign, ScreenModel.build(t.campaign));
      expect(drawing).toThrow(/not the view worked out whole/);
    } finally { o.rooms = rooms; }
  });
});
