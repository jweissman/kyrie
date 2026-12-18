import { afterEach, describe, expect, it } from 'bun:test';
import { WorldMemo } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Twins } from '../support/twins';
import { ScreenModel } from '../../src/ui/screen-model';
import { PlayerView } from '../../src/presentation/player-view';
import { KeptParts } from '../../src/presentation/kept-parts';
import { PresenterNode } from '../../src/presentation/presenter-graph';
import type { Campaign } from '../../src/campaign/campaign';

// The chart beside the screen is incremental (OR-10280): the region's chart is a node of the presenter graph kept by
// what it read, and what the company knows of the country (the places told of, the ways told, the places its aims
// name, what it has looked out over) a node of its own for each part, so that a fact learnt or a flag an aim's
// condition reads, written with nothing the chart draws changed, works out that part alone and the chart holds (early
// cutoff). After every command of a seeded walk the region kept is the region worked out cold (nothing kept: no node,
// no part, no reading carried from one world to the next); every node asked is held to itself worked out whole
// besides (PresenterNode.oracle); and the chart is drawn again for fewer commands than the walk took.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region at 0, 0.
  Place t1 "the fen about Hythe" is wilderness within region at 1, 0.
  Place t2 "the far fen" is wilderness within region at 2, 0.
  Place t3 "the salt marsh" is wilderness within region at 3, 0.
  Place hythe "Hythe" is settlement within region at 1, 0.
  Place green "the green" is room within hythe at 0, 0 outdoors.
  Place lane "Tanners' Lane" is room within hythe at 1, 0 outdoors.
  Place yard "the tanyard" is room within hythe at 2, 0 outdoors.
  Passage green_lane "the lane's end" is path between green and lane.
  Passage lane_yard "the yard gate" is path between lane and yard.
  Place barrow "Lacrimerecs" is site within region at 0, 0.
  Place mouth "a door of stone in a long mound" is room within barrow at 0, 0 outdoors.
  Place ashby "Ashby" is settlement within region at 3, 0.
  Place cross "Ashby cross" is room within ashby at 0, 0 outdoors.
  Passage green_out "the town's end" is path between green and t1.
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t1_t2 "the causeway" is path between t1 and t2.
  Passage t2_t3 "the dyke" is path between t2 and t3.
  Passage t3_cross "the cross lane" is path between t3 and cross.
  Passage t0_mouth "the mound's foot" is path between t0 and mouth.
  Entity heard: fact "a long mound out in the near fen".
  Initially Assert established(heard). Initially Assert leadsTo(heard, barrow).
  Entity ashby_told: fact "Ashby lies at the end of the dyke.".
  Initially Assert established(ashby_told). Initially Assert leadsTo(ashby_told, cross).
  Entity rain: fact "rain is coming over the fen".
  Initially Assert established(rain).
  Person reeve "Odo" at green { Role "the reeve of Hythe". Ancestry human. Peaceable. Pronouns he. }
  Topic ask_east with reeve "Ask Odo what lies east" when true once {
    Says "'Ashby, past the salt marsh,' he says.".
    On discuss { Assert knows(actor, ashby_told). }
  }
  Topic ask_sky with reeve "Ask Odo about the sky" when true once {
    Says "'Rain,' he says.".
    On discuss { Assert knows(actor, rain). }
  }
  Relation looked(entity).
  Objective mound when not looked(barrow) toward barrow "Look into the long mound.".
  Action gaze(actor: group) "Gaze out over the reeds" { Requires at(actor, green). Time 1.
    On success { Assert looked(t2). } Result "The reeds bow in the wind.". }
  Company party "You" of 1 at green.
  Goal false.`;
const chart = { width: 4, height: 1, cover: '....', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, t2: 2, t3: 3, hythe: 1, barrow: 0, ashby: 3 } };
// The region as the screen draws it, and worked out cold: nothing kept anywhere, nothing read carried over.
const region = (c: Campaign) => JSON.stringify(ScreenModel.build(c).region ?? null);
const cold = async (c: Campaign) => {
  const was = { nodes: PresenterNode.keeping, parts: KeptParts.keeping, carrying: WorldMemo.carrying };
  PresenterNode.keeping = false; KeptParts.keeping = false; WorldMemo.carrying = false;
  try { return await Twins.afresh(() => region(c)); } finally {
    PresenterNode.keeping = was.nodes; KeptParts.keeping = was.parts; WorldMemo.carrying = was.carrying;
  }
};
// A seeded draw, the same each run: which offered act the walk takes next.
const draws = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
// The region's chart drawn while a run goes (a node of the presenter graph worked out, for the region).
const drawing = async <T>(run: () => Promise<T>): Promise<{ out: T; drawn: number }> => {
  const told = PresenterNode.told;
  let drawn = 0;
  PresenterNode.told = (node, key) => { if (node === 'chart part' && key.startsWith('region')) { drawn++; } };
  try { return { out: await run(), drawn }; } finally { PresenterNode.told = told; }
};
afterEach(() => { PresenterNode.oracle = false; });

describe('the chart beside the screen, kept by what it read, against the cold chart', () => {
  it('agrees after every command of a seeded walk, and is drawn again for fewer commands than were taken', async () => {
    const t = await Tiny.start(fen, { horizon: [], chart }), c = t.campaign, next = draws(10280);
    expect(JSON.parse(region(c))?.areas?.length).toBeGreaterThan(1);
    expect(region(c)).toBe(await cold(c));
    PresenterNode.oracle = true;
    const { out: commands, drawn } = await drawing(async () => {
      let n = 0;
      for (let step = 0; step < 30 && c.running; step++) {
        const offered = PlayerView.choices(c).filter(r => !r.choice.id.startsWith('wait') && !r.choice.id.startsWith('view:'));
        if (!offered.length) { break; }
        await t.perform(offered[Math.floor(next() * offered.length)]!.choice.id);
        n++;
        PresenterNode.oracle = false;
        expect(region(c), `after ${n} commands`).toBe(await cold(c));
        PresenterNode.oracle = true;
      }
      return n;
    });
    expect(commands).toBeGreaterThan(15);
    expect(drawn).toBeLessThan(commands);
  }, 30000);
  it('holds where a fact learnt or a flag an aim reads is written, and the chart draws nothing new', async () => {
    const t = await Tiny.start(fen, { horizon: [], chart }), c = t.campaign;
    const before = region(c);
    // Told of the rain (a fact that leads nowhere), and the reeds gazed over (a flag the aim's condition reads, the
    // aim held still): the region had been drawn again for each, every fact and flag it read written.
    const quiet = await drawing(async () => {
      await t.perform(PlayerView.choices(c).find(r => r.choice.id.includes('ask_sky'))!.choice.id);
      await t.perform(PlayerView.choices(c).find(r => r.choice.id.includes('gaze'))!.choice.id);
      return region(c);
    });
    expect(quiet.out).toBe(before);
    expect(quiet.drawn).toBe(0);
    expect(quiet.out).toBe(await cold(c));
    // Told of Ashby, the chart is drawn again, and Ashby is on it.
    const told = await drawing(async () => {
      await t.perform(PlayerView.choices(c).find(r => r.choice.id.includes('ask_east'))!.choice.id);
      return region(c);
    });
    expect(told.drawn).toBeGreaterThan(0);
    expect(JSON.parse(told.out).areas.map((a: { id: string }) => a.id)).toContain('t__ashby');
    expect(told.out).toBe(await cold(c));
  });
});
