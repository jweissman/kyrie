import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// Something can be given (FH-20: "Nothing can be given: the Gaffer's 'pretty'"): someone who wants a kind of thing
// (Wants …) is offered it by whoever carries one, and given, keeps it, which the world then reads (the Gaffer's
// tribute, data/kits/raider-hold/hobs/folk.kyr: keeps(gaffer, ?gift)).
const den = `
  Place den "the den" is room indoors.
  Company party "You" of 1 at den.
  Person gaffer "the Gaffer" at den { Role "chief of the hobs". Ancestry goblin. Peaceable. Wants grave_rings. }
  Item rings "a string of rings off the dead" is grave_rings at den.
  Relation paid(group).
  Rule tribute when keeps(gaffer, ?gift) and not paid(gaffer) says "The Gaffer bites it. 'The farms can sleep.'" {
    Assert paid(gaffer). }
  Goal false.`;

// And what was taken in front of its owner, handed back (FH-20's grave rings back): they keep it, and are no longer
// hostile for it.
const ossuary = `
  Place ossuary "the ossuary" is room indoors.
  Company party "You" of 1 at ossuary.
  Person sexton "the sexton" at ossuary { Role "the sexton". Ancestry human. Peaceable. Pronouns he. }
  Item rings "a cord of grave rings" is grave_rings at ossuary.
  Initially Assert owns(sexton, rings).
  Goal false.`;

// A creature that keeps the peace, with something to be asked, and an aim that waits on what it is given (OR-12074).
const hall = `
  Place hall "the hall" is room indoors.
  Company party "You" of 1 at hall.
  Person mother "the old giantess" at hall { Role "the keeper of the song". Species colossus. Peaceable. Wants candle. }
  Topic stones with mother "Ask why the pebbles are there" when true once { Says "'One for each year,' she says.". }
  Relation lit(group).
  Rule warmed when keeps(mother, ?c) and itemKind(?c, candle) and not lit(mother) says "She holds it close." { Assert lit(mother). }
  Objective light when true until lit(mother) toward mother "Bring the old giantess a light.".
  Goal false.`;

describe('something given to who wants it', () => {
  it('is the aim\'s step where the aim waits on it, a creature\'s as a person\'s', async () => {
    const t = await Tiny.start(hall, { horizon: ['belongings', 'inhabitants', 'needs', 'services'] });
    t.follow('light');
    expect(t.look().gold.map(a => a.label)).toEqual(['Give a candle to the old giantess']);
    await t.perform('give(t__party_1__candle,t__mother)');
    expect((t.campaign.history.at(-1)!.consequences ?? []).flatMap(c => c.kind === 'aim' ? [[c.aim, c.ended]] : []))
      .toEqual([['t__light', 'met']]);
  });
  it('is offered, given, kept, and read by the world', async () => {
    const t = await Tiny.start(den, { horizon: ['belongings', 'inhabitants'] });
    const take = t.journey.choices().find(c => /^take_item\(t__rings,/.test(c.command))!;
    await t.perform(take.command);
    const give = t.journey.choices().find(c => /^give(_valuable)?\(t__rings,/.test(c.command));
    // Under the Gaffer, as what is done for him: "Give a string of rings off the dead".
    expect([give?.command, give?.label]).toEqual(['give_valuable(t__rings,t__gaffer)', 'Give a string of rings off the dead']);
    await t.perform(give!.command);
    expect(t.world.test({ kind: 'call', name: 'keeps', args: ['t__gaffer', 't__rings'] })).toBe(true);
    expect(t.world.test({ kind: 'call', name: 't__paid', args: ['t__gaffer'] })).toBe(true);
  });
  it('is handed back to whom it was taken from', async () => {
    const t = await Tiny.start(ossuary, { horizon: ['belongings', 'inhabitants'] });
    await t.perform(t.journey.choices().find(c => /^take_item\(t__rings,/.test(c.command))!.command);
    // Taken in front of him, he objects; handed back, he keeps it and holds no grudge for it.
    expect(t.world.test({ kind: 'call', name: 'objected', args: ['t__sexton', 't__rings'] })).toBe(true);
    const back = t.journey.choices().find(c => /^give_back\(t__rings,t__sexton\)$/.test(c.command));
    expect(back?.label).toBe('Give a cord of grave rings back');
    await t.perform(back!.command);
    expect(t.world.test({ kind: 'call', name: 'keeps', args: ['t__sexton', 't__rings'] })).toBe(true);
    expect(t.world.test({ kind: 'call', name: 'hostile', args: ['t__sexton', 'party'] })).toBe(false);
  });
});
