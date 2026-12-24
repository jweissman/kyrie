import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';
import type { Battle } from '../../src/battle';
import type { Command } from '../../src/model';

// Whoever goes with the company goes with it when it runs, or the page says where they are (OR-10870; the impatient
// presser of 28 December, impatient-presser-v3-4, P88: Gilbert Thorne, his leg broken, led out of the old workings,
// was left at the foot of the stair with the wood golem the company fled, and no page spoke of him again).
const stair = `
  Place hall "the hall" is room at 0, 0 outdoors.
  Place stair "the foot of the stair" is room at 1, 0 outdoors.
  Place cave "the drowned cave" is room at 2, 0 outdoors.
  Passage steps "the stair" is path between hall and stair.
  Company party "You" of 1 at hall.
  Person gil "Gilbert Thorne" at hall { Role "a delver". Ancestry human. Peaceable. Pronouns he. }
  Initially Assert acceptsEscort(gil, party). Initially Assert following(gil, party). Initially Assert hobbled(gil).
  Person beetles "the beetles" at stair { Role "beetles". Species rat. Numbers 2. Level 1. Lair stair. }
  Relation swept(place).
  Rule flood when swept(stair) and following(gil, party) and at(party, stair) { Retract at(party, stair). Assert at(party, hall).
    Retract at(gil, stair). Assert at(gil, cave). Retract swept(stair). }
  Rule told when swept(hall) and following(gil, party) and at(party, hall) says "Gilbert Thorne sits down by the stair. 'Go on. I will wait here.'" {
    Retract at(gil, hall). Assert at(gil, stair). Retract swept(hall). }
  Goal false.`;
const start = async () => {
  const t = await Tiny.start(stair, { party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }], pages: true,
    horizon: ['conflict', 'inhabitants'] });
  return { t, walk: new ToldWalk(t.journey) };
};
const flee = (b: Battle): Promise<Command> => {
  const legal = b.legalCommands();
  return Promise.resolve(legal.find(x => x.ability === 'flee') ?? legal[0]!);
};
describe('whoever goes with the company', () => {
  it('runs with it from a fight it runs from, and stands on the page it comes to', async () => {
    const { t, walk } = await start();
    await walk.turn(() => t.play('To the foot of the stair'), 'down');
    expect([t.where(), t.where('t__gil')]).toEqual(['t__stair', 't__stair']);
    for (let n = 0; n < 6 && t.where() === 't__stair'; n++) { await walk.fought('Attack', flee); }
    expect([t.where(), t.where('t__gil')]).toEqual(['t__hall', 't__hall']);
    expect(t.journey.screen().people.map(p => p.name)).toContain('Gilbert Thorne, a delver');
    expect(walk.breaches).toEqual([]);
  });
  it('is said to be left behind, and where, however they come to be', async () => {
    const { t, walk } = await start(), c = t.campaign;
    await walk.turn(() => t.play('To the foot of the stair'), 'down');
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('t__swept', 't__stair') }]));
    await walk.turn(() => t.play('Wait a while'), 'swept');
    expect([t.where(), t.where('t__gil')]).toEqual(['t__hall', 't__cave']);
    expect(t.journey.page).toContain('Gilbert Thorne is left behind at the drowned cave.');
    expect(walk.breaches).toEqual([]);
  });
  it('is told by the words that leave them there, where there are words, and not twice', async () => {
    const { t, walk } = await start(), c = t.campaign;
    await walk.turn(() => t.play('Wait a while'), 'here');
    c.commitWorld(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('t__swept', 't__hall') }]));
    await walk.turn(() => t.play('Wait a while'), 'told');
    expect(t.where('t__gil')).toBe('t__stair');
    expect(t.journey.page).toContain('I will wait here.');
    expect(t.journey.page).not.toContain('left behind');
    expect(walk.breaches).toEqual([]);
  });
});
