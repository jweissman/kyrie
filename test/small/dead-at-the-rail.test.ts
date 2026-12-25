import { describe, expect, it } from 'bun:test';
import { Wrayford, w } from '../support/wrayford';

// The three on the gatehouse rail, taken down with the sergeant there (impatient-presser-v3-6, P88 to P123: OR-11581).
// He had stood at the player's shoulder and said nothing; the reeve's men had found the three in the same minute, told
// three times over; and nobody in the city looked at a man carried through it dead.
class Rail {
  static async up() {
    const g = await Wrayford.start();
    await g.play('To Northgate', 'To the Market Cross', 'To the Bridge End', 'Ask Sergeant Gault to let you up');
    return g;
  }
  // The three cut down and left there; and the morning after, when the reeve must have somebody for it.
  static async morning() { return (await Rail.cut()).play('Out to the Bridge End', 'Wait until dark', 'Make camp', '=142'); }
  static aims(g: Wrayford) { return (g.j.screen().aims ?? []).map(a => a.id); }
  static async cut() { return (await Rail.up()).play('Put ten coin in Gault\'s glove', 'Cut the three down from the rail'); }
  static found(g: Wrayford) { return g.page.split('the reeve’s men have found').length - 1; }
}
describe('the three on the rail', () => {
  it('are not cut down before the sergeant but by his leave, and he knows of it after', async () => {
    const g = await Rail.up();
    expect(g.j.offers('Cut the three down from the rail')).toBe(false);
    expect(g.j.offers('Cut the three down in front of Gault')).toBe(true);
    await g.play('Put ten coin in Gault\'s glove', 'Cut the three down from the rail', 'Talk to Sergeant Gault');
    expect(g.j.latest).toMatch(/River damp/);
    expect(g.page).not.toMatch(/They stay where they are/);
    expect([g.at('wat_dead'), Rail.found(g)]).toEqual([w('gate_leads'), 0]);
  });
  it('are fought over where he is not talked round', async () => {
    const g = await Rail.up();
    await g.play('Cut the three down in front of Gault');
    expect(g.j.latest).toMatch(/his hand closes on your wrist/);
    expect([g.holds('stillHanging'), g.holds('seenAtRail', 'party')]).toEqual([true, true]);
  });
  it('are found where they were left once the company has gone, and told of once', async () => {
    const g = await Rail.cut();
    await g.play('Take up Joss Wilder', 'Out to the Bridge End', 'Set Joss Wilder down');
    expect([Rail.found(g), g.at('joss_dead')]).toEqual([0, w('gate_road')]);
    await g.play('To the Market Cross');
    expect([Rail.found(g), g.at('joss_dead'), g.at('wat_dead')]).toEqual([1, w('reeve_yard'), w('gate_leads')]);
  });
  it('are looked at when they are carried through the city by day, and never told as lying where they are carried', async () => {
    const g = await Rail.cut();
    await g.play('Take up Wat Pardoe', 'Out to the Bridge End');
    expect(g.j.latest).toMatch(/Bramble gets up from under the wall/);
    expect(g.j.latest).not.toMatch(/Wat Pardoe lies/);
    await g.play('To Bridge Street');
    expect(g.j.latest).toMatch(/He writes it in his day-book/);
    expect([g.holds('inDaybook', 'party'), g.holds('kitTaken', 'kit')]).toEqual([true, false]);
    // The reeve reads it in the morning, and sends for the one it names.
    await g.play('Set Wat Pardoe down', 'Wait until dark', 'Make camp', '=142');
    expect([g.holds('heldInCellar', 'party'), g.holds('kitBlamed', 'kit')]).toEqual([true, false]);
  });
  // He had dug the graves, and was asked why he would not dig (P103 to P115: OR-11585).
  it('find the sexton at his work, who has nothing more to say of refusing it', async () => {
    const g = await Rail.cut();
    await g.play('Take up Wat Pardoe', 'Out to the Bridge End', 'To Bridge Street', 'To Overbridge Street',
      'Into Saint Wade', 'Out to Wade', 'Set Wat Pardoe down', 'Talk to Corbin');
    expect(g.j.latest).toMatch(/wet clay on his spade/);
    expect([g.j.offers('Ask Corbin why he will not dig'), g.j.offers('Lay Wat Pardoe in the earth')]).toEqual([false, true]);
  });
});
// Kit Pardoe held for it (P123: OR-11583): "the best consequence in the game", and nothing had offered to answer it.
describe('Kit Pardoe, held for what the company did', () => {
  it('is an undertaking, answered by the sergeant\'s word', async () => {
    const g = await Rail.morning();
    expect([g.holds('kitTaken', 'kit'), Rail.aims(g).includes(w('free_kit'))]).toEqual([true, true]);
    await g.play('Into the gatehouse', 'Ask Gault to tell the reeve that the ropes rotted');
    expect(g.j.latest).toMatch(/Kit Pardoe is let out/);
    expect([g.holds('kitTaken', 'kit'), Rail.aims(g).includes(w('free_kit')), g.holds('heldInCellar', 'party')])
      .toEqual([false, false, false]);
  });
  it('or by owning to it before the reeve', async () => {
    const g = await Rail.morning();
    await g.play('To the Market Cross', 'Into the Guildhall', '=151', 'Tell the reeve it was you');
    expect([g.holds('kitTaken', 'kit'), Rail.aims(g).includes(w('free_kit')), g.holds('heldInCellar', 'party')])
      .toEqual([false, false, true]);
  });
});
