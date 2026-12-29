import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { CompanyRecall } from '../src/presentation/company-recall';

// Whoever keeps a house of trade, a bed let in it or wares sold, is known to be found there by their sign, once the
// company knows a way to its door (OR-13417): never met, or met and out. With "To Finnan's house" a row of the green, a
// company deep in a barrow was told "Nobody has told you where Finnan is". Anybody else met, and seen to be gone from
// where they were, was last seen somewhere, and that is said. Finnan lets a bed at his house off the green, and Nan at
// hers, never entered; Osric stands on the lane, and Wat is nowhere the company has been. Once it has been to the mill,
// neither Finnan nor Osric is where it saw them.
const hamlet = `
  Place ley "Ley" is settlement. Place green "the green" is room within ley outdoors.
  Place house "Finnan's house" is room within ley indoors. Place lane "the lane" is room within ley outdoors.
  Place nans "Nan's house" is room within ley indoors. Place mill "the mill" is room within ley indoors. Place moor "the moor" is wilderness.
  Passage house_door "the house door" is doorway between green and house.
  Passage nans_door "the blue door" is doorway between green and nans.
  Passage lane_gate "the lane gate" is path between green and lane.
  Passage mill_door "the mill door" is doorway between green and mill.
  Person finnan "Finnan" at house { Role "a healer". Ancestry human. Peaceable. Pronouns he.
    Offers lodging "a bed by the stove" for 1 coin. }
  Person nan "Nan" at nans { Role "a midwife". Ancestry human. Peaceable. Pronouns she.
    Offers lodging "a cot" for 1 coin. }
  Person osric "Osric" at lane { Role "an eel-man". Ancestry human. Peaceable. Pronouns he. }
  Person wat "Wat" at moor { Role "a herd". Ancestry human. Peaceable. Pronouns he. }
  Relation away(). Entity word: fact "There is word.".
  Rule both_go when at(party, mill) and not away() { Assert away().
    Retract at(finnan, house). Assert at(finnan, moor). Retract at(osric, lane). Assert at(osric, moor). }
  Objective ask_finnan when not knows(party, word) toward finnan "Ask {finnan} for word of her.".
  Objective ask_nan when not knows(party, word) toward nan "Ask {nan} for word of her.".
  Objective ask_osric when not knows(party, word) toward osric "Ask {osric} for word of her.".
  Objective ask_wat when not knows(party, word) toward wat "Ask {wat} for word of her.".
  Company party "You" of 1 at green. Initially Set quantity(party, gold) to 5.
  Goal false.`;
// Both met, both gone unseen, and each looked for where he was.
const looked = async (aim: string) => {
  const t = await Tiny.start(hamlet, { horizon: ['conflict', 'inhabitants', 'belongings', 'bonds', 'services'] });
  await t.play("To Finnan's house", 'To the green', 'To the lane', 'To the green', 'To the mill', 'To the green',
    "To Finnan's house", 'To the green', 'To the lane', 'To the green');
  t.follow(aim);
  return t;
};

describe('somebody an aim is toward, not where the company has seen them', () => {
  it('is looked for at the house they keep, by its sign, never met', async () => {
    const t = await looked('ask_nan');
    expect(CompanyRecall.where(t.campaign, 't__nan')).toBe('t__nans');
    expect(t.gold.map(a => a.label)).toEqual(["To Nan's house"]);
  });
  it('is known to keep no house the company knows no way to, till it has stood where the door is', async () => {
    const t = await Tiny.start(hamlet.replace('1 at green', '1 at lane'), { horizon: ['inhabitants', 'services'] });
    t.follow('ask_nan');
    expect(CompanyRecall.where(t.campaign, 't__nan')).toBeUndefined();
    await t.play('To the green');
    expect(CompanyRecall.where(t.campaign, 't__nan')).toBe('t__nans');
  });
  it('is looked for there again, met and out', async () => {
    const t = await looked('ask_finnan');
    expect(CompanyRecall.where(t.campaign, 't__finnan')).toBe('t__house');
    expect(t.gold.map(a => a.label)).toEqual(["To Finnan's house"]);
  });
  it('is waited for there, and said to be out', async () => {
    const t = await looked('ask_finnan');
    await t.play("To Finnan's house");
    expect(t.glance.continuance?.said).toStartWith('Your aim waits for Finnan, who is not here now.');
  });
  it('is said to have been last seen where they were, where they keep none', async () => {
    const t = await looked('ask_osric');
    expect(CompanyRecall.where(t.campaign, 't__osric')).toBeUndefined();
    expect(t.glance.continuance?.said).toStartWith('Osric was last seen at the lane, and is not there now.');
  });
  it('is told of no place only where nobody has told of one', async () => {
    const t = await looked('ask_wat');
    expect(t.glance.continuance?.said).toStartWith('Nobody has told you where Wat is.');
  });
});
