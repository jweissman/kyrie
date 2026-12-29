import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Attest } from '../../src/presentation/attest';

// The gold over ground the company has walked goes as far as one walk about the town goes (AimStride, OR-11102): sent
// back down to a stair it had been to once, a led life was led there one place at a time, and eleven of its first
// hundred moves went over the same five places. Only over places it has been, and never past one where a band would
// fall on it.
const town = `
  Place town "Lakeland" is settlement.
  Place inn "the inn" is room within town indoors.
  Place green "the green" is room within town outdoors.
  Place lane "the lane" is room within town outdoors.
  Place stones "the fallen stones" is room within town outdoors.
  Place stair "the stair" is room underground.
  Place adit "the adit" is room underground.
  Place store "the store" is room within town indoors.
  Passage hatch "the store door" is doorway between inn and store.
  Passage door "the inn door" is doorway between inn and green.
  Passage west "the way west" is path between green and lane.
  Passage ride "the old ride" is path between lane and stones.
  Passage steps "the broken steps" is stair between stones and stair.
  Passage arch "the arch" is path between stair and adit.
  Place kennel "the kennel" is room indoors.
  Person dogs "the dog" at kennel { Role "a dog, loose". Species rat. Numbers 1. Temperament territorial. Lair lane. }
  Objective down when not been(party, adit) toward adit "Go down to {adit}, in the old workings.".
  Company party "You" of 1 at store.
  Goal been(party, adit).`;
const there = ['door,t__green', 'west,t__lane', 'ride,t__stones', 'steps,t__stair'];
const back = ['steps,t__stones', 'ride,t__lane', 'west,t__green', 'door,t__inn'];
const led = async (steps: string[]) => {
  const t = await Tiny.start(town, { horizon: ['inhabitants', 'probing', 'belongings'] });
  // On no aim: each let go as the way takes it up (HeldWay), for one turned back from leads there no more.
  for (const s of ['hatch,t__inn', ...steps]) { await t.perform(`go(t__${s})`); t.follow(); }
  return t.follow('down');
};
describe('the gold over walked ground', () => {
  it('is one walk about the town as far as it goes, by the name of where it goes, and then the next way on', async () => {
    const t = await led([...there, ...back]);
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__stones', 'To the fallen stones']]);
    // Nor is the inn door it begins by in the aim's gold anywhere on the page (one thread, OR-7700).
    expect([...Attest.index(t.glance)].filter(([, w]) => w.aspects.includes('undertaking')).map(([id]) => id))
      .not.toContain('exit:t__green');
    // Nor its first step beside it, which would be the same way led twice.
    expect(t.glance.acts.map(a => a.exit)).not.toContain('exit:t__green');
    // Nor is a step aside from it any of it: gone into the store instead, the company is led by the same walk. Any step
    // taken where a walk was led had been taken for the walk's first, and the way back to it held as the way just come
    // by, so that each shop off a village's green said the aim's way was not known, and nothing was gold (OR-13484).
    await t.perform('go(t__hatch,t__store)');
    expect(t.gold.map(a => a.label)).toEqual(['To the fallen stones']);
    await t.perform(t.gold[0]!.command!);
    expect([t.where(), t.gold.map(a => a.exit)]).toEqual(['t__stones', ['exit:t__stair']]);
  });
  it('goes no further than the company has been', async () => {
    const t = await led([...there.slice(0, 2), ...back.slice(2)]);
    expect(t.gold.map(a => a.command)).not.toContain('travel:t__stones');
  });
  // Sent down for a crown in a barrow whose stair she had only been told of, s0's warrior went back to the vault beside
  // it by the green, the church and the crypt, a press each, over ground she had walked that morning (OR-13489).
  it('goes whole toward a site by the ground it knows, the way into the site only told', async () => {
    const t = await led([...there.slice(0, 2), ...back.slice(2)]);
    expect(t.gold.map(a => [a.command, a.label])).toEqual([['travel:t__lane', 'To the lane']]);
    await t.perform(t.gold[0]!.command!);
    expect([t.where(), t.gold.map(a => a.exit)]).toEqual(['t__lane', ['exit:t__stones']]);
  });
  it('goes a step at a time where a band has come on to the way since, that the company knows nothing of', async () => {
    const t = await led([...there, ...back]);
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 't__dogs', 't__lane') }]));
    t.campaign.refreshProjection();
    t.look();
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__green']);
  });
});
