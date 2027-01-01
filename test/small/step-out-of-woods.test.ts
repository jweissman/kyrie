import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A step that goes out of the site the company stands in is there to be taken, however little of the site itself is
// left open to it (OR-12452). Under the fallen stones, beside the stair their aim named, a warrior and her hired hand
// had been told that nothing more of the woods was open to them, for two wolves on the ride, and led off through the
// woods for twenty pages.
const woods = `
  Place holm "Holm" is settlement.
  Place green "the green" is room within holm outdoors.
  Place woods "the old woods" is site.
  Place stones "the fallen stones" is room within woods outdoors.
  Place ride "the old ride" is room within woods outdoors.
  Place stair "the stair under the stones" is room underground.
  Place halls "the old halls" is site.
  Place porch "the porch" is room within halls underground.
  Passage lane "the lane" is path between green and stones taking 20 minutes.
  Passage track "the track" is path between stones and ride taking 10 minutes.
  Passage mouth "the round mouth" is path between stair and porch.
  Passage slot "the stepped slot" is path between stones and stair.
  Person troll "the troll" at ride { Role "a troll". Species troll. Level 6. Temperament territorial. }
  Objective down when not been(party, stair) toward stair "Go down the stair between the stones.".
  Company party "You" of 1 at green.
  Goal false.`;

it('leads down the stair its aim names, whatever stands elsewhere in the woods', async () => {
  const t = await Tiny.start(woods, { horizon: ['conflict', 'inhabitants'], party: [{ name: 'Alma', raceId: 'human', classId: 'warrior' }], follow: 'down', unread: true });
  await t.perform('go(t__lane,t__stones)');
  expect(t.gold.map(a => a.exit)).toEqual(['exit:t__stair']);
  expect(t.glance.continuance?.said ?? '').not.toContain('What is left of');
});
