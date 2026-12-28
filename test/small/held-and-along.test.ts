import { describe, expect, it } from 'bun:test';
import { Voice } from '../../src/narrative/voice';
import { Tiny } from '../support/tiny';

// Nobody is said to do what they cannot (OR-10875): one who goes with the company does not bid it farewell, one whose
// leg is broken is helped up to come, and one held does nothing free hands would (impatient-presser-v3-4, P75, P76:
// Gilbert Thorne, his leg broken, "comes, and stays near enough to touch", and then "Look after yourself";
// careful-reader-v3-8, #33, #38: Wenna, waist-deep behind the grille, "works on until you speak").
const world = `
  Place hall "the hall" is room indoors.
  Company party "You" of 1 at hall.
  Person gilbert "Gilbert Thorne" at hall { Role "a delver". Ancestry human. Peaceable. Pronouns he. Manner compassionate. }
  Topic gilbert_come with gilbert "Ask Gilbert to come with you" when hobbled(gilbert) and not following(gilbert, party) {
    Says "Slowly, then.". On discuss { Assert following(gilbert, party). } }
  Topic gilbert_talk with gilbert "Ask Gilbert how he is" when true { Says "Cold.". }
  Person captor "the reeve" at hall { Role "a reeve". Ancestry human. Peaceable. }
  Person wenna "Wenna Hale" at hall { Role "a miller's daughter". Ancestry human. Peaceable. Pronouns she. Manner grim. }
  Topic wenna_talk with wenna "Ask Wenna how she is" when true { Says "Wet.". }
  Initially Assert hobbled(gilbert). Initially Assert captured(captor, wenna).
  Goal false.`;
const said = (table: string, when: string) => Voice.table(table)!.lines.filter(l => l.id.startsWith(`${table}.${when}`))
  .map(l => l.text.replace(/\[[^|\]]*\|([^\]]*)\]/g, '$1').split(/[{}]/).filter(part => !/^\w+$/.test(part)).join('.*'));
const oneOf = (page: string, lines: string[]) => lines.some(l => new RegExp(l.replace(/\?/g, '\\?')).test(page));
describe('who is held, and who goes along', () => {
  it('has the lame spoken to where they lie, and one going with you say no goodbye', async () => {
    const t = await Tiny.start(world, { pages: true, horizon: ['inhabitants'] });
    await t.play('Talk to Gilbert');
    expect(oneOf(t.journey.page, said('address', 'lame'))).toBe(true);
    await t.play('Take your leave');
    expect(oneOf(t.journey.page, said('farewell', 'lame'))).toBe(true);
    await t.play('Talk to Gilbert', 'Ask Gilbert to come with you', 'Take your leave');
    // Nor "After you", nor falls in behind, on one leg and leaning on them (impatient-presser-v3-10, P111; OR-13158).
    expect(oneOf(t.journey.page, said('farewell', 'carried'))).toBe(true);
    expect(oneOf(t.journey.page, [...said('farewell', 'with'), 'Look after yourself'])).toBe(false);
  });
  it('has one whose leg is broken helped up to come, however they are asked', () => {
    const fit = Voice.fitting('join', { bond: 'escort', kind: 'person', manner: 'compassionate', held: 'lame', going: 'with' });
    expect(fit.map(l => l.id.replace(/\.\d$/, ''))).toEqual(['join.lame', 'join.lame']);
  });
  it('has the captive neither work on nor turn away', async () => {
    const t = await Tiny.start(world, { pages: true, horizon: ['inhabitants'] });
    for (let n = 0; n < 3; n++) {
      await t.play('Talk to Wenna');
      expect([/works on|looks up|wipes/.test(t.journey.page), oneOf(t.journey.page, said('address', 'bound'))]).toEqual([false, true]);
      await t.play('Take your leave');
      expect([/turned away/.test(t.journey.page), oneOf(t.journey.page, said('farewell', 'bound'))]).toEqual([false, true]);
    }
  });
});
