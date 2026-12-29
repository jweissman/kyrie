import { describe, expect, it } from 'bun:test';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';

// Why there is no talk with somebody a page tells of (OR-13150; impatient-presser-v3-10, P10, P36 and P71): "Payn
// Sallow, a delver, has nothing to say to you now" was said of a man with a broken leg who had just called out for
// help and had never been answered, for the danger beside him kept him from any row; and "Ermengarde Sallow has nothing
// to say to you now" on the first page she was ever met on.
const hall = (more = '') => `
  Place yard "the yard" is room outdoors.
  Place hall "the hall" is room indoors.
  Passage door "the hall door" is door between yard and hall.
  Company party "You" of 1 at yard.
  Relation answered(group).
  Person payn "Payn" at hall { Role "a delver". Ancestry human. Peaceable. Pronouns he. }
  Topic payn_leg with payn "Ask Payn about his leg" when not answered(actor) once {
    Says "'Broken,' says Payn.". On discuss { Assert answered(actor). } }
  ${more}
  Goal false.`;
const told = (t: Tiny) => t.leaf.roll ?? '';
const start = async (more?: string) => {
  const t = await Tiny.start(hall(more), { party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }],
    horizon: ['probing', 'inhabitants'] });
  return t.play('To the hall');
};
describe('why there is no talk with somebody', () => {
  it('is that a danger comes first, where one keeps the company from them', async () => {
    const t = await start(`Person boar "the boar" at hall { Role "a boar". Species boar. Level 1.
      Temperament territorial. Lair hall. }`);
    expect(t.screen.warned?.id).toBe('t__boar');
    expect(told(t)).toContain('There is no stopping to talk to Payn, a delver, while the boar would have you gone.');
    expect(told(t)).not.toContain('nothing');
  });
  it('is that they take no notice, where they have never spoken with the company', async () => {
    const t = await start('Person elspie "Elspie" at hall { Role "a girl with a crook". Ancestry human. Peaceable. }');
    expect(told(t)).toBe('Payn, a delver, is here. Elspie, a girl with a crook, takes no notice of you.');
  });
  it('is that they have no more to say, only once they have said something', async () => {
    const t = await start();
    expect(told(t)).toBe('Payn, a delver, is here.');
    await t.play('Ask Payn about his leg');
    expect(told(t)).toBe('Payn, a delver, has nothing more to say to you now.');
  });
  // Agnes Sallow took her brother's face in both hands as he was carried in, and "takes no notice of you" was on the
  // same page (impatient-presser-v3-11, P147; OR-13345).
  it('is never said beside a line of what they are doing, though they say nothing in it', async () => {
    const t = await Tiny.start(hall(`Person agnes "Agnes Sallow" at hall { Role "a tally-hand". Ancestry human. Peaceable. }
      Relation met(group).
      Rule agnes_meets when at(party, hall) and not met(party) says "Agnes takes Payn's face in both hands." { Assert met(party). }`),
    { party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }], horizon: ['probing', 'inhabitants'] });
    const g = Glanced.of(t.session);
    await g.perform('go(t__door,t__hall)');
    expect(g.leaf.exchange?.lines.map(l => l.text)).toContain('Agnes takes Payn’s face in both hands.');
    expect(g.leaf.roll).toBe('Payn, a delver, is here.');
    await g.perform('wait');
    expect(g.leaf.roll).toContain('Agnes Sallow, a tally-hand, takes no notice of you.');
  });
  it('is never said beside their own words, and after them is that they have no more', async () => {
    const t = await Tiny.start(hall(`Person bask "Bask" at hall { Role "a drover". Ancestry human. Peaceable. Pronouns he. }
      Relation called(group).
      Rule bask_calls when at(party, hall) and not called(party) says "'Here,' says Bask." said by bask { Assert called(party). }`),
    { party: [{ name: 'Hild', raceId: 'human', classId: 'warrior' }], horizon: ['probing', 'inhabitants'] });
    const g = Glanced.of(t.session);
    await g.perform('go(t__door,t__hall)');
    expect(g.leaf.roll).not.toContain('Bask');
    await g.perform('wait');
    expect(g.leaf.roll).toContain('Bask, a drover, has nothing more to say to you now.');
  });
});
