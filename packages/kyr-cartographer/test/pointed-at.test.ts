import { describe, expect, it } from 'bun:test';
import { Pointing } from '../src/index';
import { PointedHall } from './pointed-hall';

// Of a hall told as a record. That what stands on a floor keeps its name and its outline as the floor is laid again,
// known by degrees and added to is asked of many floors, at night, in test/floors-pointed.
describe('what is at a point of a drawn floor', () => {
  it('is what stands there as high as it stands, the nearer before what it hides', () => {
    // The pillar stands on one square and is seen over the one behind it, the foot of the shelf with it.
    expect([PointedHall.at(8.5, 6.5), PointedHall.at(8.5, 4.8), PointedHall.at(8.5, 4.2)])
      .toEqual(['hall/pier@4,2', 'hall/pier@4,2', 'hall/shelf@4,0']);
    expect([PointedHall.at(5.5, 11.5), PointedHall.at(2, 2), PointedHall.at(10, 8)])
      .toEqual(['hall/chest_of_hers', 'tree@1,1', 'hall']);
  });
  it('is nothing where the floor stops short, or where there is only rock', () => {
    expect([PointedHall.at(13, 10), PointedHall.at(19, 15)]).toEqual([undefined, undefined]);
  });
  it('says what it is and why it is there, and no word for a player', () => {
    expect(Pointing.at(PointedHall.all, [5.5, 11.5])).toMatchObject({ what: 'thing', kind: 'chest', room: 'hall',
      of: 'chest_of_hers', at: [5, 11, 1, 1], high: expect.any(Number), why: { by: 'record' } });
  });
  it('has a name that is its own', () => {
    expect(new Set(PointedHall.all.map(p => p.name)).size).toBe(PointedHall.all.length);
  });
});
