import { describe, expect, it } from 'bun:test';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { Tempers } from '../../src/campaign/tempers';
import { Tiny } from '../support/tiny';

// A band comes at the company in the words of as many as it is, in every client, for they are the world's (Tempers).
// "The cave spider come at you", for its name went on ", spiders in the dark"; and "The banshees comes at you", of one
// that others had been put with since its words were given it.
const den = (more = '') => `
  Place hall "the hall" is room underground.
  Place den "the den" is room underground.
  Passage steps "the steps up" is steps between hall and den.
  Company party "You" of 1 at hall.
  Person spider "the cave spider" at den { Role "spiders in the dark". Species spider. Numbers 1. Temperament savage. ${more} }
  Goal false.`;
const start = (more?: string) => Tiny.start(den(more), { horizon: ['inhabitants', 'belongings'],
  party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }] });

describe('a band that comes at the company', () => {
  it('is one or many by its own name, and not by what is said of it after', async () => {
    const t = await start();
    await t.perform('light_item(t__party_1__torch)');
    await t.perform('go(t__steps,t__den)');
    expect(t.campaign.history.at(-1)!.prelude?.response).toBe('The cave spider comes at you without a sound.');
  });
  it('is told as many once others are with it, but in the words its place gave it', async () => {
    const onslaught = async (more?: string) => {
      const t = await start(more), words = CreatureFacts.words(t.world.module);
      const world = t.world.apply(Tempers.of(t.world, { group: 't__spider', number: 'many' }, words));
      return world.related('onslaught', 't__spider').map(r => r.args[1]);
    };
    expect(await onslaught()).toEqual(['temper_words_savage_onslaught_many']);
    expect(await onslaught('Comes "It drops from the roof.".')).toEqual([expect.not.stringMatching(/^temper_words/)]);
  });
});
