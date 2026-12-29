import { expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// The aim to find herbs for a child, and a shop of the town that sells them, gone into once and left with nothing
// bought: "Nothing at the market-place bears on your aim now", said the page at the barracks, the jewel-shop and the
// undercroft (six second outings, 27 December: OR-12519). Whoever is known to sell what the aim wants, for the coin the
// company has, is where it leads, from every place of the town.
const fever = `
  Place hythe "Hythe" is settlement.
  Place green "the green at Hythe" is room within hythe outdoors.
  Place shop "the herb-shop" is room within hythe indoors.
  Place barracks "the barracks" is room within hythe indoors.
  Place cellar "the undercroft" is room within hythe indoors.
  Place stones "the old stones" is room outdoors.
  Passage shop_door "the herb-shop door" is door between green and shop.
  Passage barracks_door "the barracks door" is door between green and barracks.
  Passage steps "the steps" is stair between barracks and cellar.
  Passage path "the path" is path between green and stones.
  Company party "You" of 1 at green.
  Initially Set quantity(party, gold) to 10.
  Relation dosed(group).
  Person mother "Ebba" at green { Role "the child's mother". Peaceable. Pronouns she. Wants herbs. }
  Topic child with mother "Ask Ebba about the child" when not dosed(mother) once { Says "'Three days,' says Ebba.". }
  Person herbalist "Falkor" at shop { Role "a herbalist". Peaceable. Pronouns he. Sells herbs for 1 coin from 2. }
  Rule dosed_by when keeps(mother, ?i) and not dosed(mother) { Assert dosed(mother). }
  Objective fever when not dosed(mother) toward green "A child on {green} has a fever; it needs herbs.".
  Goal false.`;
it('leads to a seller it knows from every place of the town, been to before and left with nothing bought', async () => {
  const t = await Tiny.start(fever, { horizon: ['belongings', 'services'] });
  t.follow('fever');
  const gold: Record<string, string[]> = {};
  const ways = [['shop_door', 'shop'], ['shop_door', 'green'], ['barracks_door', 'barracks'], ['steps', 'cellar'],
    ['steps', 'barracks'], ['barracks_door', 'green']];
  for (const [w, to] of ways) { await t.perform(`go(t__${w},t__${to})`); gold[to!] = t.gold.map(a => a.label); }
  expect(gold).toEqual({ shop: ['Buy healing herbs from Falkor · 1 coin'], green: ['To the herb-shop'],
    barracks: ['To the green at Hythe'], cellar: ['To the green at Hythe'] });
});
