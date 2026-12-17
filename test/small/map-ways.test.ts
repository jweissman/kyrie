import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MapWays } from '../../src/presentation/map-ways';
import { Narrator } from '../../src/presentation/narrator';
import { PlayerView } from '../../src/presentation/player-view';
import { Serve } from '../../src/cli/serve';
import { MapView } from '../../web/reader/map-view';
import { Played } from '../support/played';

// The map's ways across country are the engine's rows, never composed by the page (OR-7610): a hex crossed into, the
// country walked across, a hex not made out struck toward, and setting out from a town said as leaving it. The page's
// map (MapView.way) had written its own `travel:` choices for them, which the terminal and the runner never offered;
// MapWays gives them for every client. A land of five stretches of fen, Hythe in the second, drawn by hand.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region at 0, 0.
  Place t1 "the fen about Hythe" is wilderness within region at 1, 0.
  Place t2 "the far fen" is wilderness within region at 2, 0.
  Place t3 "the marsh edge" is wilderness within region at 3, 0.
  Place t4 "the salt marsh" is wilderness within region at 4, 0.
  Place hythe "Hythe" is settlement within region at 1, 0.
  Place green "the green" is room within hythe at 0, 0 outdoors.
  Place barrow "Lacrimerecs" is site within region at 0, 0.
  Place mouth "a door of stone in a long mound" is room within barrow at 0, 0 outdoors.
  Entity heard: fact "a long mound out in the near fen".
  Initially Assert established(heard). Initially Assert leadsTo(heard, barrow).
  Initially Assert knows(party, heard).
  Passage green_out "the town's end" is path between green and t1.
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t1_t2 "the fen" is path between t1 and t2.
  Company party "You" of 1 at green.
  Goal false.`;
const chart = { width: 5, height: 1, cover: '.....', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, t2: 2, t3: 3, t4: 4, hythe: 1, barrow: 0 } };
const glance = (t: Tiny) => Narrator.leaf(t.campaign, t.screen).glance;
const walk = async (t: Tiny, way: string) => {
  await Played.leg(t.session, PlayerView.choices(t.campaign).find(r => r.choice.id.includes(way))!.choice.id);
  t.look();
};
describe('the map\'s ways across country', () => {
  it('are the engine\'s rows: across the country, toward a hex not made out, and leaving the town', async () => {
    const t = await Tiny.start(fen, { chart, horizon: [] });
    // Set out from the town, the company leaves where it is, in the engine's words.
    expect(MapWays.of(t.screen, 'hex:1', glance(t)).go?.label)
      .toBe('Leave the green and set out for the fen about Hythe');
    expect(MapWays.of(t.screen, 't__barrow', glance(t)).go).toMatchObject({ label: 'Go across country to Lacrimerecs',
      command: 'travel:t__t0' });
    await walk(t, 'green_out');
    await walk(t, 't1_t2');
    const g = glance(t);
    expect(MapWays.of(t.screen, 'hex:3', g).go).toMatchObject({ command: 'travel:t__t3',
      label: 'Go across country to open fields east of Hythe' });
    expect(MapWays.of(t.screen, 'hex:4', g).go).toMatchObject({ command: 'travel:t__t3',
      label: 'Strike out toward open fields east of Hythe' });
    // The page plays the engine's row and composes none (test/small/instrument-commands counts none in map-view).
    for (const c of ['hex:0', 'hex:3', 'hex:4', 't__barrow']) {
      expect(MapView.way(t.screen, c, g).go).toEqual(MapWays.of(t.screen, c, g).go);
    }
  });
  it('cross into the next hex by its way, set out on as a journey, where no row of the map\'s goes', async () => {
    const t = await Tiny.start(fen, { chart, horizon: [] });
    await walk(t, 'green_out');
    // No glance and no plan laid (no row of MapRows', no journey of the screen's): the way out of this stretch into
    // the next is still the engine's, set out on leg by leg.
    const bare = { ...t.screen, destinations: [], roads: [], around: [], mapped: [] };
    expect(MapWays.of(bare, 'hex:2').go).toMatchObject({ command: 'travel:t__t2', label: 'Go to the far fen' });
  });
  it('are offered alike by serve and the terminal, a row each', async () => {
    const t = await Tiny.start(fen, { chart, horizon: [] });
    await walk(t, 'green_out');
    await walk(t, 't1_t2');
    const ways = MapWays.all(t.screen, glance(t))
      .map(({ chosen, go }) => ({ chosen, id: go.command, label: go.label }));
    expect(ways.map(w => w.label)).toEqual(expect.arrayContaining(['Go across country to Lacrimerecs',
      'Strike out toward open fields east of Hythe']));
    const serve = new Serve();
    await serve.handle({ op: 'resume', checkpoint: t.session.checkpoint() });
    expect((serve.view() as unknown as { ways: unknown }).ways).toEqual(ways);
  });
});
