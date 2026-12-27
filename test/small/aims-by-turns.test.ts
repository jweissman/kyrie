import { describe, expect, it } from 'bun:test';
import { HonestPlayer } from '../support/honest-player';
import { Tiny } from '../support/tiny';

// Of the aims held, one is offered to be taken up only while it has a step to take, and never by turns with another
// (OR-12420). In the chapel of a keep, its gate shut for the night, kite's cleric was offered an aim in one country,
// then one in another, then the first again, and led between them round the chapel, the hall and the crypt: the hall's
// door-ward warned her off, and the way back from him was the chapel, whose one other way goes down to the crypt.
const keep = (more: string) => `
  Place green "the green" is room outdoors.
  Place mill "the mill" is room outdoors.
  Place barn "the barn" is room outdoors.
  Passage mill_lane "the mill lane" is path between green and mill taking 10 minutes.
  Passage barn_lane "the barn lane" is path between green and barn taking 10 minutes.
  Place keep "the keep" is site.
  Place ward "the ward" is room within keep outdoors.
  Place hall "the great hall" is room within keep indoors.
  Place chapel "the chapel" is room within keep indoors.
  Place crypt "the crypt" is room within keep indoors.
  Passage gate "the gate" is gate between green and ward
    opening when hour(clock) >= 6 and hour(clock) < 21 "The gate is shut for the night.".
  Passage steps "the hall steps" is steps between ward and hall.
  Passage arch "the chapel arch" is arch between hall and chapel.
  Passage down "the crypt stair" is stair between chapel and crypt.
  ${more}
  Objective milled when not been(party, mill) toward mill "Go to the mill.".
  Objective barned when not been(party, barn) toward barn "Go to the barn.".
  Company party "You" of 1 at green.
  Goal false.`;
// A door-ward in the hall, who keeps the stair up from it, and a kitchen off it not yet seen.
const doorward = `Person doorward "the door-ward" at hall { Role "a man-at-arms". Ancestry human. Calling warrior.
    Level 3. Pronouns he. Temperament territorial. Guards stair. Warns "He puts his halberd across the stair.". }
  Place solar "the solar" is room within keep indoors.
  Passage stair "the solar stair" is stair between hall and solar.
  Place kitchen "the kitchen" is room within keep indoors.
  Passage screens "the screens passage" is doorway between hall and kitchen.`;
// Or a troll in the crypt, before the vault an aim goes to.
const troll = `Person troll "the troll" at crypt { Role "a troll". Species troll. Level 6. Temperament territorial. }
  Place vault "the vault" is room within keep indoors.
  Passage grille "the grille" is door between crypt and vault.
  Objective vaulted when not been(party, vault) toward vault "Go into the vault.".`;
// In the chapel by day, the crypt seen, and ten at night struck.
const inside = async (more: string, aim: string) => {
  const t = await Tiny.start(keep(more), { horizon: ['conflict', 'inhabitants', 'probing', 'needs'],
    party: [{ name: 'Alma', raceId: 'human', classId: 'cleric' }] });
  await t.play('=12:00', 'Into the keep', 'To the great hall', 'To the chapel', 'To the crypt', 'To the chapel', '=22:00');
  return t.follow(aim);
};
const offered = (t: Tiny) => t.glance.acts.filter(a => a.choice.startsWith('follow:')).map(a => a.label);

describe('the aims offered to be taken up', () => {
  it('are none whose way is shut for the night, and are offered again once it is open', async () => {
    const t = await inside(troll, 'vaulted');
    expect(t.glance.continuance?.said).toContain('Your aim waits');
    expect(offered(t)).toEqual([]);
    await t.perform('wait_for_light');
    expect(offered(t)).toEqual(['Resolve to go to the mill']);
  });

  it('are never one shown to go no further and passed over for another, nothing having happened since', async () => {
    const t = await Tiny.start(`
      Place vale "Ness" is settlement.
      Place green "the green" is room within vale outdoors.
      Relation found(group).
      Objective ring when not found(party) "Find the miller's ring.".
      Objective cup when not found(party) "Find the abbot's cup.".
      Company party "You" of 1 at green.
      Goal false.`, { horizon: ['inhabitants', 'needs'] });
    t.follow('ring');
    expect(offered(t)).toEqual(["Resolve to find the abbot's cup"]);
    t.follow('cup');
    expect(offered(t)).toEqual([]);
  });
});

it('the way back from whoever warns the company off goes to no dead end behind it', async () => {
  const t = await inside(doorward, 'milled');
  await t.play('To the great hall');
  expect(t.glance.acts.map(a => [a.exit, a.why])).not.toContainEqual(['exit:t__chapel', 'retreat']);
  // Led by the page alone, she sees the rest of the keep, and is out of it when the gate opens.
  const led = new HonestPlayer(t.session);
  while (led.log.length < 30 && await led.step()) { /* on by the page's lead */ }
  expect(t.world.test({ kind: 'call', name: 'been', args: ['party', 't__kitchen'] })).toBe(true);
});
