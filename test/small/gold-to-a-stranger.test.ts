import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Whom an aim goes out to meet is met by going to them, never by what brings somebody else (OR-12577). A messenger is
// sent to the company, and comes in on it as it wakes; the rule is written of whoever is sent, and one alone ever is.
// Every night in a bed had then been a step toward meeting anybody, and a mage of the seventh seed who was to go out to
// the pinder about a heifer was led by the page to the shrine's pallet for fifty-six days.
const world = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place inn "the inn" is room within town indoors.
  Place fold "the pinfold" is room within town outdoors.
  Passage door "the inn's door" is door between yard and inn.
  Passage lane "the lane to the pinfold" is path between yard and fold.
  Company party "You" of 1 at inn. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Person pinder "Petronel" at fold { Role "a pinder". Peaceable. }
  Person lad "Wat" nowhere { Role "a messenger". Peaceable. }
  Relation sentOut(group).
  Rule goes_out when not sentOut(lad) and day(clock) >= 3 { Assert sentOut(lad). }
  Rule finds when sentOut(?m) and company(?c) and watch(clock) == lastSlept(?c) { Assert acquainted(?m, ?c). }
  Objective heifer when not acquainted(pinder, party) toward fold "Go out to Petronel about the heifer.".
  Goal false.`;
describe('an aim to meet somebody, where a rule brings somebody else to a sleeper', () => {
  it('leads out to them, and never to a bed', async () => {
    const t = await (await Tiny.start(world, { horizon: ['services', 'needs'] })).follow('heifer');
    expect(t.gold.map(a => a.label)).toEqual(['To the yard']);
  }, 30000);
});
