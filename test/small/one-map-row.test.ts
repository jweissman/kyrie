import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import { Narrator } from '../../src/presentation/narrator';
import { Doable, type Row } from '../../src/presentation/doable';
import { Played } from '../support/played';
import { Glanced } from '../support/glanced';
import { MenuTree } from '../../src/frame/menu-tree';

// One row opens the map, never two (the owner's playtest, 25 November, OR-804: the first town's landing offered "Open
// the map", a way into the next hex led as a filler of the four, beside "Open the world map"). The aim's way across in
// its gold where the aim leads there; else the map's own row. Out in the fen about Hythe, its way on into the near fen
// leaving the hex.
const fen = `
  Place region "the Reedlands" is region.
  Place t0 "the near fen" is wilderness within region.
  Place t1 "the fen about Hythe" is wilderness within region.
  Place hythe "Hythe" is settlement within region.
  Place green "the green" is room within hythe outdoors.
  Place barrow "Lacrimerecs" is site within region.
  Place mouth "a door of stone in a long mound" is room within barrow outdoors.
  Entity heard: fact "a long mound out in the near fen".
  Initially Assert established(heard). Initially Assert leadsTo(heard, barrow).
  Initially Assert knows(party, heard).
  Passage green_out "the town's end" is path between green and t1.
  Passage t1_t0 "the fen" is path between t1 and t0.
  Passage t0_mouth "the mound's foot" is path between t0 and mouth.
  Company party "You" of 1 at green.
  Relation looked(entity). Objective mound when not looked(barrow) toward barrow "Look into the long mound.".
  Goal false.`;
// Out on the moor past the town's own hex, the one way on the way back over into it.
const moor = `
  Place region "the Reedlands" is region.
  Place t0 "the fen about Hythe" is wilderness within region.
  Place t1 "the high moor" is wilderness within region.
  Place hythe "Hythe" is settlement within region.
  Place green "the green" is room within hythe outdoors.
  Passage green_out "the town's end" is path between green and t0.
  Passage t0_t1 "the moor road" is path between t0 and t1.
  Company party "You" of 1 at green.
  Goal false.`;
const chart = { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
  places: { t0: 0, t1: 1, hythe: 1, barrow: 0 } };
const maps = (rows: Row[]) => Doable.flat(rows).filter(r => /^view:map(:|$)/.test(r.does ?? ''));
const rows = async (aim?: string, earned = true) => {
  // On the earned stage (OR-1245): the map is hidden until it is earned.
  const t = await Tiny.start(fen, { horizon: [], chart, earned }), c = t.campaign;
  await Played.leg(t.session, PlayerView.choices(c).find(r => r.choice.id.includes('green_out'))!.choice.id);
  // Taken up as the town was gone out of (HeldWay), and let go of again where none is to lead.
  await Played.leg(t.session, `follow:${aim ?? ''}`);
  const s = ScreenModel.build(c);
  return Doable.of(Narrator.leaf(c, s).glance!, s);
};

describe('the map', () => {
  // Hidden while compactification holds (the owner, 26 November; OR-1242): no row opens it, and the aim's gold across
  // the hex leads nowhere rather than to the map, until the map is earned (Earned: the fourth level). An
  // aim that lies wholly over there is not held before then, nor offered to be followed (aims-past-the-edge).
  it('is opened by no row before it is earned', async () => {
    expect(maps(await rows(undefined, false))).toEqual([]);
  });
  it('is opened by one row, its own, where no aim leads across', async () => {
    expect(maps(await rows()).map(r => r.does)).toEqual(['view:map']);
  });
  it('is opened by the aim\'s way across alone, in its gold, where the aim leads there', async () => {
    const led = maps(await rows('t__mound'));
    expect(led.map(r => r.does)).toEqual(['view:map:t__barrow']);
    expect(led[0]!.witnesses.some(w => w.aspects.includes('undertaking'))).toBe(true);
  });
  // Where all the scene leads with goes beyond the hex, the question had offered the crossing itself (28 December: out
  // of a ruin on iscoed, "To the north-west road over the woods", the map in hand and never opened).
  it('is the one way across in the place\'s question, on every page of it', async () => {
    const places = { t0: 0, t1: 1, hythe: 0 };
    const t = await Tiny.start(moor, { horizon: [], chart: { ...chart, places }, earned: true });
    for (const way of ['green_out', 't0_t1']) {
      await Played.leg(t.session, PlayerView.choices(t.campaign).find(r => r.choice.id.includes(way))!.choice.id);
    }
    const frame = Glanced.of(t.session).frame();
    expect(frame.leaf.glance!.offer!.primary.map(o => o.command)).toEqual(['travel:t__t0']);
    const pages = Array.from({ length: frame.question!.place!.page.of }, (_, page) =>
      MenuTree.question(frame, { kind: 'place', page }).place!.rows).flat();
    expect(pages.filter(r => /^(view:map|travel:)/.test(r.command ?? '')).map(r => r.command)).toEqual(['view:map']);
  });
});
