import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import type { Frame } from '../../src/creation/protocol';

// The way back (OR-8550; the owner, 13 December: "'The way back' is pretty ambiguous", and it can lead in a circle):
// it says where it goes, it stands last of the four, and it goes on back. It had been the room the company was last
// in, so that followed from a dead end, and followed again, it led into the dead end.
const house = `
  Place lane "the lane" is room at 0, 0 outdoors.
  Place hall "the hall" is room at 0, 1 indoors.
  Place stair "the long stair" is room at 0, 2 indoors.
  Place loft "the loft" is room at 0, 3 indoors.
  Place attic "the attic" is room at 1, 2 indoors.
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
});
