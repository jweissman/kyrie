import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import type { Frame } from '../../src/creation/protocol';

// The way back (OR-8550; the owner, 13 December: "'The way back' is pretty ambiguous", and it can lead in a circle):
// it says where it goes, it stands last of the four, and it goes on back. It had been the room the company was last
// in, so that followed from a dead end, and followed again, it led into the dead end.
const house = `
  Place lane "the lane" is room outdoors.
  Place hall "the hall" is room indoors.
  Place stair "the long stair" is room indoors.
  Place loft "the loft" is room indoors.
  Place attic "the attic" is room indoors.
  Passage door "the street door" is path between lane and hall.
  Passage steps "the steps" is path between hall and stair.
  Passage ladder "the ladder" is path between stair and loft.
  Passage hatch "the hatch" is path between stair and attic.
  Company party "You" of 1 at lane.`;
class House {
  static async at(): Promise<Tiny> { return Tiny.start(house, { pages: true, horizon: ['probing'] }); }
  static page(t: Tiny) {
    return MenuTree.question(MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame),
      { kind: 'place', page: 0 }).place!;
  }
  static async to(t: Tiny, place: string): Promise<void> {
    const way = t.screen.exits.find(e => e.destination.id === `t__${place}`)!;
    await t.perform(way.acts.find(a => a.command)!.command!);
  }
  // The way back pressed for as long as the page has one: each room it comes to.
  static async back(t: Tiny, most: number): Promise<string[]> {
    const rooms: string[] = [];
    for (let n = 0; n < most; n++) {
      const back = this.page(t).back;
      if (!back) { break; }
      await t.perform(back.command!);
      rooms.push(t.where()!.replace('t__', ''));
    }
    return rooms;
  }
}

describe('the way back', () => {
  it('goes on back when it is followed again, and never into the room just left', async () => {
    const t = await House.at();
    for (const room of ['hall', 'stair', 'loft']) { await House.to(t, room); }
    expect(await House.back(t, 6)).toEqual(['stair', 'hall', 'lane']);
  });
  it('is the way out still after each room off the stair has been looked into', async () => {
    const t = await House.at();
    for (const room of ['hall', 'stair', 'loft', 'stair', 'attic', 'stair']) { await House.to(t, room); }
    expect(House.page(t).back?.label).toBe('Back to the hall');
    expect(await House.back(t, 6)).toEqual(['hall', 'lane']);
  });
  it('says where it goes, once, and stands last of the four', async () => {
    const t = await House.at();
    for (const room of ['hall', 'stair', 'loft', 'attic']) {
      if (room === 'attic') { await House.to(t, 'stair'); }
      await House.to(t, room);
      const page = House.page(t), to = t.screen.exits.find(e => e.id === t.glance.back)!.destination.name;
      expect(page.rows.length).toBeLessThanOrEqual(PlaceQuestion.room);
      expect(page.rows.at(-1)).toMatchObject({ id: PlaceQuestion.wayCame, label: `Back to ${to}` });
      expect(page.rows.filter(r => r.command === page.back!.command)).toHaveLength(1);
    }
  });
  // At the wood's edge, come to by exploring from the green, "Out to the green" had stood above "Back to the green"
  // (OR-8560): the way all the way out, where it is the one step back, is that row alone.
  it('is not drawn a second time as the way all the way out of a site', async () => {
    const t = await Tiny.start(`
      Place vale "the vale" is settlement. Place green "the green" is room within vale outdoors.
      Place wood "the wood" is site within vale.
      Place eaves "the edge of the wood" is room within wood outdoors.
      Place ride "the old ride" is room within wood outdoors.
      Passage up "the path up" is path between green and eaves taking 15 minutes.
      Passage on "the ride in" is path between eaves and ride taking 30 minutes.
      Place ford "the ford" is room within wood outdoors.
      Place glade "the glade" is room within wood outdoors.
      Place bank "the bank" is room within wood outdoors.
      Passage down "the way down" is path between eaves and ford taking 30 minutes.
      Passage deer "the deer path" is path between eaves and glade taking 30 minutes.
      Passage ditch "the ditch" is path between eaves and bank taking 30 minutes.
      Company party "You" of 1 at green.`, { pages: true, horizon: ['probing'] });
    await House.to(t, 'eaves');
    // The way out is the step itself, among the four once.
    expect(t.glance.offer!.primary.filter(o => /t__green/.test(o.command ?? '')).map(o => o.command))
      .toEqual(['go(t__up,t__green)']);
    expect(House.page(t).rows.map(r => r.label).filter(l => /the green$/.test(l))).toEqual(['Back to the green']);
  });
});
