import { describe, expect, it } from 'bun:test';
import { KyrTemplates } from '../../../src/world/kyr-template';
import { RegionPleasures } from '../../../src/world/region-pleasures';
import { Pastime } from '../../support/pastime';

// The pleasures every generated town draws three of (data/generation/town/pleasures.kyrt; OR-11379), each played
// through alone on a green and come back to: what is done there is seen there afterwards, and nothing is paid. The rest
// of the pool is pinned on Edderwick's green (pleasures-in-town) and by the old woman's riddle.
class Green {
  static async plays(group: string, ...steps: string[]): Promise<{ told: string; after: string; left: Pastime['left'] }> {
    const kyr = KyrTemplates.group(RegionPleasures.template, group, { s: 'spot', town: 'Lowmouth' }, 'pleasures');
    const p = await Pastime.written(kyr.map(l => l.replaceAll('spot_green', 'spot')), { outdoors: true });
    let told = '';
    for (const step of steps) { told = await p.does(step); }
    return { told, left: p.left, after: await p.back() };
  }
}
describe('what a town\'s green has of its own', () => {
  it('has a pump to be mended, and it draws after', async () => {
    const { told, after, left } = await Green.plays('pump', 'Hold the pump rod', 'Help her work tallow', 'Work the pump');
    expect(told).toMatch(/so cold it aches/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/It draws clear, first time/);
  });
  it('has three men at skittles, and a mark on their board', async () => {
    const { told, after, left } = await Green.plays('skittles', 'Bowl a ball', 'Bowl again', 'Bowl the last ball');
    expect(told).toMatch(/they all fall, one after another/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/Your mark is chalked on the skittles board/);
  });
  it('has an old dog, who knows whose boot it was', async () => {
    const { told, after, left } = await Green.plays('dog', 'Sit down by the old dog', 'behind the ears');
    expect(told).toMatch(/goes to sleep against your leg/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/thumps its tail twice/);
  });
  it('has a brown hen, who looks at the hands that fed her', async () => {
    const { told, after, left } = await Green.plays('hens', 'Scatter some crumbs', 'Hold out the last crumbs');
    expect(told).toMatch(/Then she stays/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/comes across to you at a trot/);
  });
  it('has a game of tag, and it is never over', async () => {
    const { told, after, left } = await Green.plays('tag', 'Give chase', 'Catch one of them');
    expect(told).toMatch(/you are it again/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/You're it!/);
  });
  it('has two women shelling peas, and room on the bench', async () => {
    const { told, after, left } = await Green.plays('gossip', 'Sit on the end of the bench', 'Shell peas and listen');
    expect(told).toMatch(/who is not speaking to whom/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/shift along to make room for you/);
  });
  it('has a kite that will not go up, until it does', async () => {
    const { told, after, left } = await Green.plays('kite', 'Hold the boy\'s kite', 'Let the kite go');
    expect(told).toMatch(/does not fall over/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/a paper kite hangs on the wind/);
  });
  it('has a hopscotch, and it is chalked longer after', async () => {
    const { told, after, left } = await Green.plays('hopscotch', 'Take a turn', 'Try the hopscotch again');
    expect(told).toMatch(/hop to ten and back/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/It goes up to twelve/);
  });
  it('has a garland half woven, and a door for it', async () => {
    const { told, after, left } = await Green.plays('garland', 'Weave the garland', 'Give her the garland');
    expect(told).toMatch(/hangs it on a door/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/Nobody has taken it down/);
  });
  it('has a conker that has never lost, and another', async () => {
    const { told, after, left } = await Green.plays('conkers', 'Take a conker', 'Strike his conker');
    expect(told).toMatch(/His conker splits in two/);
    expect(left).toEqual(Pastime.forItself);
    expect(after).toMatch(/this one has never lost either/);
  });
});
