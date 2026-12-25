import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Out in the country with no aim followed, and every way on from here taken, the way toward a town leads (OR-11106):
// kite's cleric, the drover's oxen avenged, had gone to and fro on a fell till the page led nowhere.
const country = `
  Place town "Brookfast" is settlement at 0, 0.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place wild "the fells" is wilderness at 1, 0.
  Place lane "the lane" is room within wild at 0, 0 outdoors.
  Place fell "the fell" is room within wild at 1, 0 outdoors.
  Place hut "the summer hut" is room within wild at 2, 0 outdoors.
  Place den "the den" is room within wild at 1, 1 outdoors.
  Passage out "the town road" is road between green and lane.
  Passage up "the fell path" is path between lane and fell.
  Passage on "the hut path" is path between fell and hut.
  Passage side "the den path" is path between fell and den.
  Company party "You" of 1 at green.
  Goal false.`;
const lead = (t: Tiny) => t.glance.acts.map(a => a.exit);
describe('with no aim, out in the country', () => {
  it('leads on to what has not been seen, and then toward the town', async () => {
    const t = await Tiny.start(country, { horizon: [] });
    for (const go of ['out,t__lane', 'up,t__fell']) { await t.perform(`go(t__${go})`); }
    expect(lead(t).toSorted()).toEqual(['exit:t__den', 'exit:t__hut']);
    for (const go of ['on,t__hut', 'on,t__fell', 'side,t__den', 'side,t__fell']) { await t.perform(`go(t__${go})`); }
    expect(lead(t)).toEqual(['exit:t__lane']);
    await t.perform('go(t__up,t__lane)');
    expect(lead(t)).toEqual(['exit:t__green']);
  });
});

// An aim that waits for what is beyond the company waits wherever they stand (AimAside.reached): kite's warrior, the
// stone of Joygate's round hall beyond him, was led out of it, and from the road below straight back to Joygate, whose
// other way in, the raiders' cave, was all the page read of the place: nine times in forty moves.
const hill = `
  Place town "Brookfast" is settlement at 0, 0.
  Place green "the green" is room within town at 0, 0 outdoors.
  Place wild "the fells" is wilderness at 1, 0.
  Place road "the hill road" is room within wild at 0, 0 outdoors.
  Place gate "Joygate" is room within wild at 1, 0 outdoors.
  Place barrow "the old hall" is site within wild.
  Place porch "the porch" is room within barrow at 0, 0 indoors.
  Place round "the round hall" is room within barrow at 1, 0 indoors.
  Place inner "the inner room" is room within barrow at 2, 0 indoors.
  Place cave "the raiders' cave" is site within wild.
  Place mouth "the cave mouth" is room within cave at 0, 0 indoors.
  Passage out "the town road" is road between green and road.
  Passage up "the hill path" is path between road and gate.
  Passage in "the old door" is doorway between gate and porch.
  Passage arch "the arch" is doorway between porch and round.
  Passage far "the far door" is doorway between round and inner.
  Passage hole "the hole" is path between gate and mouth.
  Company party "You" of 1 at green.
  Person stone "the stone that moves" at round { Role "a stone as tall as a door". Species ogre. Numbers 1. Level 6.
    Temperament territorial. Lair round. Warns "The stone turns to you.". }
  Relation covered(group). Action cover(actor: group) "Cover the dead carter with his sheet" {
    Requires able(actor) and at(actor, road) and not covered(actor). On success { Assert covered(actor). } }
  Objective sought when not been(party, inner) toward gate "Find out what is past the round hall.".
  Goal false.`;
describe('an aim that waits', () => {
  it('waits a road away too: the page leads home, never back to its door', async () => {
    const t = (await Tiny.start(hill, { horizon: ['inhabitants'] })).follow('sought');
    for (const go of ['out,t__road', 'up,t__gate', 'hole,t__mouth', 'hole,t__gate', 'in,t__porch', 'arch,t__round',
      'arch,t__porch', 'in,t__gate', 'up,t__road']) { await t.perform(`go(t__${go})`); }
    // Something done that makes it no stronger, and leaves the stone where it is.
    await t.play('Cover the dead carter with his sheet');
    // In gold since it is told where hands or seasoning are to be had (OR-11106, test/small/gold-meanwhile).
    expect(t.gold.map(a => a.to)).toEqual(['t__green']);
    expect(t.glance.need?.join(' ')).toContain('Your aim waits: The round hall: the stone that moves is beyond it');
    expect(lead(t)).toEqual(['exit:t__green']);
  });
});
