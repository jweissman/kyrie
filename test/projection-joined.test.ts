import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Projection } from '../src/campaign/projection';
import { CreatureFacts } from '../src/campaign/creature-facts';
import { QuantityOrigins } from '../scripts/quantity/origins';
import { MapPlay } from './support/map-play';

// A module joined to the world (an installation) projects again only the actors whose projection reads what it
// declares or writes (Redeclared; OR-5060, OR-4970): its newcomers, those the facts it writes name, and those whose
// things, calling or people it declares otherwise; everyone only where it changes what anyone's could turn on. Under
// the oracle (Projection.oracle) every install is held to every actor projected again, fact for fact and in order
// (it throws otherwise): every life creation offers on s0 and s4, two on Iscoed and on kite, and a built elf mage on
// each; and the crossings into the country beyond (kite's southern march-stone) and into a province (Calamy's gate),
// each of whose installs had projected every actor of the world again (590 on kite's, eight times over).
// Played each week and by no night (test/lanes.json): each night test/small/projection-joined holds the same of a small
// world, and test/census-walks of every install of the golden walk.
// The actors projected as the game projects them: the oracle's own projection of everyone is not counted.
const projected = { actors: 0, oracle: false };
const start = (seed: string, origin: string, raceId = 'human', classId = 'warrior') =>
  DrawnWorld.start(seed, { origin, party: [{ name: 'Aud', raceId, classId }] }, NodeBundleSource.shared);
type Whole = (...a: unknown[]) => void;
describe('a module joined, projected for what it declares', () => {
  const project = CreatureFacts.project.bind(CreatureFacts), held = Projection as unknown as { whole: Whole };
  const whole = held.whole.bind(Projection);
  beforeAll(() => {
    Projection.oracle = true;
    CreatureFacts.project = (w, actors, store, turned) => {
      const relieved = [...turned?.values() ?? []].filter(turns => turns.has('remedy')).length;
      if (!projected.oracle) { projected.actors += actors.length - relieved; }
      return project(w, actors, store, turned);
    };
    held.whole = (...a) => { projected.oracle = true; try { whole(...a); } finally { projected.oracle = false; } };
  });
  afterAll(() => { Projection.oracle = false; CreatureFacts.project = project; held.whole = whole; });
  for (const seed of ['s0', 's4']) {
    it(`begins every life creation offers on ${seed}, and a built one, as everyone projected again`, async () => {
      for (const origin of await QuantityOrigins.offered(seed)) { await start(seed, origin); }
      await start(seed, (await QuantityOrigins.offered(seed))[0]!, 'elf', 'mage');
    }, 120000);
  }
  for (const seed of ['iscoed', 'kite']) {
    it(`begins lives on ${seed} as everyone projected again`, async () => {
      for (const origin of ['wanderer', 'debt']) { await start(seed, origin); }
      await start(seed, 'wanderer', 'elf', 'mage');
    }, 120000);
  }
  // Over the march: its eight installs had each projected the world's 590 actors again (4,796 in all, 1.6 s); now
  // its newcomers and those whose things or facts it touches, fewer than the world holds. A potion of barkskin in a
  // hoard beyond relieves anyone: everyone is read for that alone (not under the oracle, which reads all of everyone:
  // so this crossing is played without it, and held to everyone afresh at its end).
  it('crosses into the country beyond as everyone projected again, projecting fewer than the world holds', async () => {
    const j = await MapPlay.start('kite', 'debt'), installs = j.campaign.installed.length;
    projected.actors = 0; Projection.oracle = false;
    const reached = await MapPlay.reach(j, 'region__edge_south').finally(() => { Projection.oracle = true; });
    expect(reached.arrived).toBe(true);
    expect(j.campaign.installed.length - installs).toBeGreaterThan(4);
    expect(projected.actors).toBeLessThan(j.campaign.actors.length);
    const { definition, creatures } = j.campaign.tickState;
    const left = Projection.against(j.campaign.world, definition.actors, creatures);
    expect([left.missing, left.extra]).toEqual([[], []]);
    await j.step('^To the march-stone of ');
    expect(MapPlay.at(j)).toMatch(/^x0y1__/);
  }, 120000);
  it('goes in at a province\'s gate as everyone projected again', async () => {
    const j = await MapPlay.start('kite', 'wanderer');
    expect((await MapPlay.reach(j, 'region__gate_calamy')).arrived).toBe(true);
    await j.step('^To the causeway');
    expect(MapPlay.at(j)).toMatch(/^pcalamy__/);
  }, 120000);
});
