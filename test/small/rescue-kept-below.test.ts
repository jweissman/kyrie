import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { HeldLead } from '../../src/presentation/held-lead';

// An aim that waits on what stands on the way out of a site is not set aside for one that lies out by the same way
// (OR-12189): Colin Brook on her shoulder and the gate-fishers over the stair, fowigono's thief was led in gold to ask
// after spices at a store in the town, and went about for twenty pages with his rescue no longer her aim. A place the
// company knows is asked of by the ways there (AimAside.stands); of someone it knows only by name there was nothing to
// ask.
const country = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place barrow "the barrow" is site.
  Place mouth "the barrow's mouth" is room within barrow outdoors.
  Place hall "the hall of bones" is room within barrow indoors.
  Place crypt "the crypt" is room within barrow indoors.
  Passage track "the track to the barrow" is path between yard and mouth.
  Passage stair "the stair" is path between mouth and hall.
  Passage steps "the steps" is stair between hall and crypt.
  Company party "You" of 1 at yard.
  Person dead "the restless dead" at hall { Role "bones, and awake". Species wolf. Numbers 4. Level 4. Lair hall. }
  Place inn "the inn" is room within town indoors.
  Passage inn_door "the inn door" is door between yard and inn.
  Place shop "the shop" is room within town indoors.
  Passage shop_door "the shop door" is door between yard and shop.
  Person factor "Fenris" at shop { Peaceable. }
  Entity spices: fact "{factor} keeps a store.".
  Initially Assert established(spices). Initially Assert knows(party, spices).
  Relation home(group). Relation heard(group). Relation searched(group).
  Objective bring when not home(party) toward inn "Bring him out.".
  Objective search when not searched(party) toward crypt "Search the crypt.".
  Objective ask when not heard(party) toward factor "Ask {factor} about the spices.".
  Goal false.`;
describe('an aim that waits on what is on the way out', () => {
  it('gives place to no errand to someone known by name alone, though one that waits within the site does as before', async () => {
    const t = await Tiny.start(country, { party: [{ name: 'Tam', raceId: 'human', classId: 'warrior' }],
      horizon: ['services', 'needs', 'inhabitants', 'bonds'], unread: true });
    await t.play('To the barrow\'s mouth', 'To the hall of bones', 'To the crypt');
    const instead = (aim: string) => {
      t.follow(aim);
      return HeldLead.instead(t.campaign, t.screen)?.aim;
    };
    expect([instead('bring'), instead('search')]).toEqual([undefined, 't__ask']);
  }, 30000);
});
