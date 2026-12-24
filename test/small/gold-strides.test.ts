import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Attest } from '../../src/presentation/attest';

// The gold over ground the company has walked goes as far as one walk about the town goes (AimStride, OR-11102): sent
// back down to a stair it had been to once, a led life was led there one place at a time, and eleven of its first
// hundred moves went over the same five places. Only over places it has been, and never past one where a band would
// fall on it.
const town = `
  Place town "Lakeland" is settlement at 0, 0.
  Place inn "the inn" is room within town at 0, 0 indoors.
  Place green "the green" is room within town at 1, 0 outdoors.
  Place lane "the lane" is room within town at 2, 0 outdoors.
  Place edge "the edge of the woods" is room within town at 3, 0 outdoors.
  Place stones "the fallen stones" is room within town at 4, 0 outdoors.
  Place works "the old workings" is site at 5, 0.
  Place stair "the stair" is room within works at 5, 0 underground.
  Place adit "the adit" is room within works at 6, 0 underground.
  Passage door "the inn door" is doorway between inn and green.
  Passage west "the way west" is path between green and lane.
  Passage gate "the lane's end" is path between lane and edge.
  Passage ride "the old ride" is path between edge and stones.
  Passage steps "the broken steps" is stair between stones and stair.
  Passage arch "the arch" is path between stair and adit.
  Place kennel "the kennel" is room at 9, 9 indoors.
  Person dogs "the dog" at kennel { Role "a dog, loose". Species rat. Numbers 1. Temperament territorial. Lair lane. }
  Objective down when not been(party, adit) toward adit "Go down to {adit}, in the old workings.".
  Company party "You" of 1 at inn.
  Goal been(party, adit).`;
const there = ['door,t__green', 'west,t__lane', 'gate,t__edge', 'ride,t__stones', 'steps,t__stair'];
const back = ['steps,t__stones', 'ride,t__edge', 'gate,t__lane', 'west,t__green', 'door,t__inn'];
const led = async (steps: string[]) => {
  const t = await Tiny.start(town, { horizon: ['inhabitants', 'probing', 'belongings'] });
  for (const s of steps) { await t.perform(`go(t__${s})`); }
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
    await t.perform(t.gold[0]!.command!);
    expect([t.where(), t.gold.map(a => a.exit)]).toEqual(['t__stones', ['exit:t__stair']]);
  });
  it('goes no further than the company has been', async () => {
    const t = await led([...there.slice(0, 2), ...back.slice(3)]);
    expect(t.gold.map(a => a.command)).not.toContain('travel:t__stones');
  });
  it('goes a step at a time where a band has come on to the way since, that the company knows nothing of', async () => {
    const t = await led([...there, ...back]);
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 't__dogs', 't__lane') }]));
    t.campaign.refreshProjection();
    t.look();
    expect(t.gold.map(a => a.exit)).toEqual(['exit:t__green']);
  });
});
