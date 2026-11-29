import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { begin, quayOpen, hamperOpen, until, exactly, meet } from './support/wrongboat';

const atPublicVerse = async () => {
  const journey = await begin();
  await journey.play(...quayOpen, ...hamperOpen, 'To the deck of the Mary', 'Ask Dolly what the fare is',
    'Pay the two shillings each', 'Wind the music box', 'Wind the music box');
  journey.roll('pass');
  await journey.play('Wind the box a third time and feel under the comb', 'Read the words scratched in the back-plate',
    "Tom's private wedding verse: Read", "To the Mary's galley", 'Show Mrs Brabant the music box', 'To the deck of the Mary');
  journey.roll();
  await exactly(journey, 61);
  await meet(journey);
  await journey.play('Hear what Bess has to say', 'Tell her it was Hob Garrod who put it aboard');
  expect(journey.holds('bessAlly', 'party')).toBe(true);
  await until(journey, 152);
  await journey.play('To Pelham quay', 'To Pelham fairground', 'To the puppet booth',
    'Ask Hoby what his play is about', 'A bargeman who steals wedding presents',
    "Give Hoby Tom's private verse for the fair to sing");
  return journey;
};

const toGapWithBess = async (journey: Journey) => {
  await until(journey, 292);
  return journey.play('To Pelham fairground', 'To the horse lines', 'To the mill yard', 'To the weir',
    'To the Highfoot stage', "To the ferrywoman's hut", 'Ask Una to put you across',
    'Tell her what is in the hamper', 'To the Highfoot stage', 'To the far bank',
    'To the foot of the hill road', 'To the gap in the hills');
};

describe('The Wrong Boat: the public verse', () => {
  it('lets Bess sign the verse and leave with a printer looking for the next one', async () => {
    const journey = await atPublicVerse();
    await journey.play('Let Bess sign the private verse with her own name');
    expect(journey.holds('bessSignedVerse', 'party')).toBe(true);
    expect(journey.holds('verseAnonymous', 'party')).toBe(false);
    expect(journey.holds('holding', 'party', 'public_verse')).toBe(true);
    const told = await toGapWithBess(journey);
    expect(told).toContain('printer');
    expect(told).toContain('BESS LOWTHER');
  }, 500000);

  it('lets Bess leave the song anonymous and make Brill pursue a nobody', async () => {
    const journey = await atPublicVerse();
    await journey.play('Ask Bess to leave the public verse without a name');
    expect(journey.holds('verseAnonymous', 'party')).toBe(true);
    expect(journey.holds('bessSignedVerse', 'party')).toBe(false);
    expect(journey.holds('holding', 'party', 'public_verse')).toBe(true);
    const told = await toGapWithBess(journey);
    expect(told).toContain('ANON.');
    expect(told).toContain('nobody wrote it');
  }, 500000);
});
