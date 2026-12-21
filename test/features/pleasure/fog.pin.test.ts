import { describe, expect, it } from 'bun:test';
import { WindowTable } from '../../support/window-table';
import type { Tiny } from '../../support/tiny';
import { ScreenModel } from '../../../src/ui/screen-model';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Pleasure › Fog at the window table (the owner, 29
// November: cards "in the spectrum game particularly … think hard about this minigame. The possession of any card for
// now improves your chances at play; certain cards trigger certain conditions -- we should try to discover the rest
// ourselves"; register OR-155, OR-2531, OR-2582; doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28)).
// The window table is the one card
// game the others become (data/generation/town/neighbours.kyrt's table), dealt here alone on the arcana's horizon: a
// penny a hand, best of three tricks, through the four. Any card of the arcana carried shortens the odds the rows
// say; the card a company wears leads, in play from the first card; a black card is caught when a hand is won with
// it; a pledged one is given back; a hand won earns a hand for her Fool; and she reads the old cards, the last of them
// the day's omen.
const sit = /^Sit down across from Morwen Ashlock/;
const rows = (t: Tiny) => t.journey.choices().map(c => c.label);
const row = (t: Tiny, words: RegExp) => rows(t).find(l => words.test(l));
const said = (t: Tiny) => t.campaign.history.slice(-3).flatMap(h => [h.response ?? '',
  ...(h.perceptions ?? []).map(p => p.text)]).join(' ');
const carried = (t: Tiny) => WindowTable.carried(t);
// One trick played honestly: watch her hands until she is caught at it, then straight.
const straight = /^Play the trick straight, now/;
const trick = (t: Tiny) => WindowTable.move(t, row(t, straight) ? straight : /^Watch/);
async function hand(t: Tiny, outcome: 'pass' | 'fail') {
  t.journey.roll(outcome);
  await WindowTable.move(t, sit);
  for (let trick = 0; trick < 3 && WindowTable.dealt(t); trick++) {
    if (!await WindowTable.move(t, /^Play the trick straight, now she has stopped/)) {
      await WindowTable.move(t, /^Watch her hands this trick/);
    }
  }
  t.journey.roll();
}
describe('Pleasure › Fog at the window table', () => {
  it('is dealt for a penny and played through the four to its stake, won or lost', async () => {
    const won = await WindowTable.sit([]), coin = WindowTable.coin(won);
    await WindowTable.move(won, sit);
    expect(said(won)).toContain('Best of three tricks. I cheat.');
    expect(rows(won).filter(l => /^(Play|Watch|Cheat|Lay)/.test(l))).toHaveLength(4);
    won.journey.roll('pass');
    while (WindowTable.dealt(won)) { await trick(won); }
    expect(WindowTable.coin(won)).toBe(coin + 1);
    expect(said(won)).toContain('counts two pennies back');
    const lost = await WindowTable.sit([]);
    await hand(lost, 'fail');
    expect(WindowTable.coin(lost)).toBe(coin - 1);
    expect(said(lost)).toContain('puts the penny in her apron');
  });
  it('says shorter odds on its rows for every card of the arcana carried, to two', async () => {
    const odds = async (gear: string[]) => {
      const t = await WindowTable.sit(gear);
      await WindowTable.move(t, sit);
      return t.world.number({ kind: 'call', name: 'toBeat', args: ['inn_hand'] });
    };
    expect([await odds([]), await odds(['the_fool']), await odds(['the_fool', 'masked_heart'])]).toEqual([16, 14, 12]);
  });
  it('is led by the card worn: masked, she plays straight; with the Fool, a hand laid down is free', async () => {
    const masked = await WindowTable.sit(['masked_heart', 'the_fool']);
    await WindowTable.move(masked, sit);
    expect(said(masked)).toContain('I don\'t know that face');
    // The engine says the hand as it stands, for every client to draw: the tricks, both leaders, the cards carried.
    expect(ScreenModel.build(masked.campaign).engaged?.table).toEqual({ mine: 0, hers: 0, theirs: 'magician',
      yours: 'masked_heart', carried: ['masked_heart', 'the_fool'] });
    expect(row(masked, /^Play the trick straight, now she has stopped cheating/)).toBeDefined();
    const fool = await WindowTable.sit(['the_fool']), coin = WindowTable.coin(fool);
    await WindowTable.move(fool, sit);
    await WindowTable.move(fool, /^Lay your cards down/);
    expect(said(fool)).toContain('Over the edge, and land on your feet');
    expect(WindowTable.coin(fool)).toBe(coin);
  });
  it('catches a black card won with, and takes it, unless it is pledged in the book\'s bonds', async () => {
    const t = await WindowTable.sit(['bonfire']), coin = WindowTable.coin(t);
    await hand(t, 'pass');
    expect(said(t)).toContain('That is not a card for a table');
    expect(carried(t)).toEqual([]);
    expect(WindowTable.coin(t)).toBe(coin - 1);
    expect(row(t, sit)).toBeUndefined();
    const pledged = await WindowTable.sit(['bonfire']);
    await pledged.play('Pack › Aud: Set the Bonfire in bonds');
    await hand(pledged, 'pass');
    expect(carried(pledged)).toEqual(['bonfire']);
    expect(row(pledged, sit)).toBeDefined();
  });
  it('stakes her Fool against three pennies once beaten, and the Fool may be won', async () => {
    const t = await WindowTable.sit([]);
    expect(row(t, /^Play Morwen Ashlock for her Fool/)).toBeUndefined();
    await hand(t, 'pass');
    t.journey.roll('pass');
    await WindowTable.move(t, /^Play Morwen Ashlock for her Fool/);
    while (WindowTable.dealt(t)) { await trick(t); }
    expect(carried(t)).toEqual(['the_fool']);
    expect(said(t)).toContain('It goes off cliffs');
    expect(row(t, /^Play Morwen Ashlock for her Fool/)).toBeUndefined();
  });
  it('reads the old cards for a penny, once a day, to one who has sat a hand: three said, the last the omen', async () => {
    const t = await WindowTable.sit([], { seed: 'r1' });
    expect(row(t, /^Ask Morwen Ashlock to read/)).toBeUndefined();
    await hand(t, 'fail');
    await t.play('Ask Morwen Ashlock to read the old cards for you, a penny');
    const lines = said(t);
    expect(lines).toMatch(/The first card, for what has been: [^.]+\./);
    expect(lines).toMatch(/The second, for what is: [^.]+\./);
    expect(lines).toMatch(/The last, for what is coming: [^,]+, (upright|turned about)\./);
    await t.play('Wait a while');
    const upright = /upright/.test(lines), odds = t.world.number({ kind: 'call', name: 'toBeat', args: ['inn_hand'] });
    expect(odds).toBe(upright ? 15 : 17);
    expect(row(t, /^Ask Morwen Ashlock to read/)).toBeUndefined();
  });
  // A second sitting has something new (Fun Friday, 24 December; archaeology I06): her tell, seen by one who has sat a
  // hand out. Her thumb taps the pack before the queen comes up from the bottom; watched by it, the catch is easier,
  // and caught by it or not, she drops it: the third sitting is watched by her hands again.
  it('has a tell at the second sitting, watched by it once, and dropped', async () => {
    const t = await WindowTable.sit([]);
    await WindowTable.move(t, sit);
    expect(row(t, /^Watch her thumb/)).toBeUndefined();
    await WindowTable.move(t, /^Lay your cards down/);
    await WindowTable.move(t, sit);
    expect(said(t)).toContain('Her thumb taps the pack twice');
    expect(rows(t).filter(l => /^(Play|Watch|Cheat|Lay)/.test(l))).toHaveLength(4);
    expect(row(t, /^Watch her hands/)).toBeUndefined();
    expect(t.world.number({ kind: 'call', name: 'toBeat', args: ['inn_thumb'] }))
      .toBeLessThan(t.world.number({ kind: 'call', name: 'toBeat', args: ['inn_hands'] }));
    await WindowTable.move(t, /^Watch her thumb on the pack/);
    expect(said(t)).toMatch(/So that's what it does|Thought you'd seen that/);
    while (WindowTable.dealt(t)) { await trick(t); }
    await WindowTable.move(t, sit);
    expect(t.campaign.history.at(-1)?.response).toContain('Best of three tricks. I cheat.');
    expect(row(t, /^Watch her hands/)).toBeDefined();
    expect(row(t, /^Watch her thumb/)).toBeUndefined();
  });
});
