import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Someone an aim is toward, gone after by a way its author names (`toward garth by head`) and not yet found (OR-11775).
// At the way in, what bars it or the first room is the step; within, the rooms not yet seen; and with them found, here.
// In the Patient Star, Garret was led after as far as the North Well and never down it: below, every room had said that
// the way back to the well was shut, and in the vault where he stood the gold went out again.
const country = `
  Place moor "the moor" is room outdoors.
  Place head "the well-head" is room outdoors.
  Place deep "the Deep" is site.
  Place foot "the foot of the well" is room within deep.
  Place side "the side room" is room within deep.
  Place vault "the vault" is room within deep.
  Passage track "the track" is path between moor and head.
  Passage stair "the stair" is stair between head and foot.
  Passage arch "the arch" is arch between foot and side.
  Passage door "the vault door" is doorway between foot and vault.
  Person garth "Garth" at vault { Role "a cutter, held fast". Ancestry human. Peaceable. }
  Company party "You" of 1 at moor.
  Relation freed(group). Relation awake(group).
  Action free "Drag him out of the light" at vault before garth {
    Requires not freed(garth). Time 5 minutes. On success { Assert freed(garth). } Result "He comes like a felled tree.". }
  Objective fetch when not freed(garth) toward garth by head "Garth is held in the Deep.".
  Objective wait when freed(garth) and not awake(garth) toward party "Garth comes round slowly.".
  Goal false.`;
const start = async () => (await Tiny.start(country, { horizon: ['inhabitants'] })).follow('fetch');
const gold = (t: Tiny) => t.gold.map(a => a.label);
describe('someone sought in the site they are in', () => {
  it('is gone after by the way in, through the rooms not yet seen, to where they are', async () => {
    const t = await start();
    const walked: string[][] = [];
    for (let i = 0; i < 8 && t.gold.length; i++) {
      walked.push(gold(t));
      await t.perform(t.gold[0]!.command!);
    }
    expect(walked[0]).toEqual(['To the well-head']);
    expect(walked.at(-1)).toEqual(['Drag him out of the light']);
    expect(walked.flat().filter(l => /well-head/.test(l))).toHaveLength(1);
    expect(t.glance.need).toEqual(['Your aim waits: there is nothing to do for it yet.']);
  }, 30000);
  it('is never said to be back the way the company came', async () => {
    const t = await start();
    await t.perform('go(t__track,t__head)');
    await t.perform('go(t__stair,t__foot)');
    expect(gold(t).every(l => /side room|vault/.test(l))).toBe(true);
    expect(t.glance.continuance?.said).toBe(
      'Nothing here is known to hold what your aim waits on: the Deep is still to be explored.');
  }, 30000);
});

// Someone kept under a town, whose rooms lie in no site of their own (OR-12838; the held census, kite's mage and
// cleric): sent by a churchyard after what a crypt lets up out of the ossuary past it, the crypt gone into and come up
// from, the page at the churchyard had said "You know of the bone-picker of the ossuary, and of no way there from
// here", with "Down to the crypt" on the same page.
describe('someone sought under a town', () => {
  const town = `
    Place hythe "Hythe" is settlement.
    Place green "the green" is room within hythe outdoors.
    Place yard "the churchyard" is room within hythe outdoors.
    Place crypt "the crypt" is room within hythe underground 1 down.
    Place ossuary "the ossuary" is room within hythe underground 1 down.
    Place charnel "the charnel passage" is room within hythe underground 1 down.
    Passage gate "the lych-gate" is gate between green and yard.
    Passage stair "the crypt stair" is stair between yard and crypt.
    Passage arch "the arch" is arch between crypt and ossuary.
    Passage low "a low arch" is passage between ossuary and charnel.
    Person picker "the bone-picker" at charnel { Role "a picker of bones". Ancestry human. Peaceable. }
    Company party "You" of 1 at green.
    Objective pick when true toward picker by yard "Find what comes up out of {crypt} under {yard}.".
    Goal false.`;
  it('is gone after down through the rooms not yet seen, from wherever they were come away from', async () => {
    const t = (await Tiny.start(town, { horizon: ['inhabitants'] })).follow('pick'), walked: string[][] = [];
    const down = ['churchyard', 'crypt', 'churchyard', 'crypt', 'ossuary', 'crypt', 'ossuary', 'charnel'];
    for (const way of down) { walked.push(gold(t)); await t.play(way); }
    expect(walked).toEqual([['To the churchyard'], ['Down to the crypt'], ['To the ossuary'], ['Down to the crypt'],
      ['To the ossuary'], ['To the charnel passage'], ['To the ossuary'], ['To the charnel passage']]);
  }, 30000);
});

// Somebody the company knows no place of (OR-12844): told of the bounty on Thane Mórrach, it had read for ten pages
// that nothing where it stood bore on the aim, with other work in hand and none of it offered.
describe('someone nobody has placed', () => {
  const town = (other = '') => `
  Place town "Holm" is settlement.
  Place yard "the carters' yard" is room within town outdoors.
  Place inn "the inn" is room within town indoors.
  Place cave "the cave" is room.
  Passage door "the inn's door" is door between yard and inn.
  Person thane "Thane Morrach" at cave { Role "a thane". Ancestry human. Peaceable. }
  Person joan "Joan" at inn { Role "the innkeeper". Ancestry human. Peaceable. }
  Relation done(group). Relation asked(group).
  Topic ales with joan "Ask about the ales" when not asked(actor) { Says "'Two,' says Joan.".
    On discuss { Assert asked(actor). } }
  Objective lay when not done(party) toward thane "A lordship for Thane Morrach's head.".
  ${other}
  Company party "You" of 1 at yard.
  Goal done(party).`;
  const read = async (kyr: string) => {
    const t = (await Tiny.start(kyr, { horizon: ['inhabitants', 'probing', 'belongings'] })).follow('lay');
    return [gold(t), t.glance.continuance?.said];
  };
  it('is said to be so by name, and other work in hand is led to', async () => {
    const said = 'Nobody has told you where Thane Morrach is.';
    expect(await read(town())).toEqual([[], said]);
    expect(await read(town('Objective ales when not asked(party) toward joan "Ask Joan what she has on tap.".')))
      .toEqual([["Resolve to ask Joan what she has on tap, putting off your aim: A lordship for Thane Morrach's head"], `${said} There is other work in hand meanwhile.`]);
  });
});
