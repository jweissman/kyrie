import { describe, expect, it } from 'bun:test';
import { Travel } from '../../src/session/travel';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// A journey to a town ends in the town (OR-11594): Wrayford's drove road comes out of the vale into the woods that lie
// about Grovewatch, an hour from its shrine, and the line said "to Grovewatch: Day 2, 5:13 p.m." there.
class Road {
  static start(on: string): Promise<Tiny> {
    return Tiny.start(`Place grove "Grovewatch" is settlement. Place woods "the woods above Grovewatch" is site within grove.
  Place moor "the moor" is room outdoors. Place edge "the wood's edge" is room within woods outdoors.
  Place ride "the ride" is room within woods outdoors. ${on}
  Passage drove "the drove road" is path between moor and edge taking 60 minutes.
  Passage track "the track" is path between edge and ride taking 20 minutes.
  Company party "You" of 1 at moor. Goal false.`, { horizon: ['conflict'] });
  }
  static async gone(t: Tiny): Promise<[boolean, string | undefined, string[]]> {
    const { session: s } = t, to = s.campaign.module.entities.find(e => e.name === 'Grovewatch')!.id;
    const done = await Travel.go({ campaign: s.campaign, perform: (c: string) => Played.perform(s, c) }, to);
    return [done.arrived, t.where('party'), done.legs.map(l => l.said)];
  }
}
describe('a journey to a town', () => {
  it('goes on through the woods about it to the town itself', async () => {
    const t = await Road.start(`Place green "the green" is room within grove outdoors.
  Passage lane "the lane" is path between edge and green taking 45 minutes.`);
    expect(await Road.gone(t)).toEqual([true, 't__green',
      ['Take the drove road to the wood\'s edge', 'Take the lane to the green']]);
  });
  // From the river the stair under the fallen stones is nearer than the green: "Set out for Streamhold" had ended
  // there, half an hour from it (OR-12525). A town that lies under the ground is come to there.
  it('ends in the town, and never under it, but where the town itself lies there', async () => {
    const t = await Road.start(`Place green "the green" is room within grove outdoors.
  Place stair "the stair under the fallen stones" is room within grove underground 1 down.
  Passage hole "the hole in the bank" is path between moor and stair taking 5 minutes.
  Passage up "the stair" is path between stair and green taking 30 minutes.`);
    expect((await Road.gone(t)).slice(0, 2)).toEqual([true, 't__green']);
    const deep = await Tiny.start(`Place grove "Grovewatch" is settlement underground.
  Place gate "the gate" is room within grove underground 1 down. Place hall "the hall" is room within grove underground 2 down.
  Place moor "the moor" is room outdoors. Passage hole "the hole" is path between moor and gate taking 5 minutes.
  Passage down "the stair" is path between gate and hall taking 30 minutes.
  Company party "You" of 1 at moor. Goal false.`, { horizon: ['conflict'] });
    expect((await Road.gone(deep)).slice(0, 2)).toEqual([true, 't__gate']);
  });
  it('ends in what lies about it where no way is known further in', async () => {
    expect(await Road.gone(await Road.start(''))).toEqual([true, 't__edge', ['Take the drove road to the wood\'s edge']]);
  });
});
