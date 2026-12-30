import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { VisitedPlaces } from '../../src/presentation/visited-places';

// What the country's ways and its map are kept by (VisitedPlaces.upTo): where the company has been, and not how much it
// has done. By how much was done, every hour waited in one place had them all read again (OR-13587).
describe('the key of a company\'s travels', () => {
  const start = () => Tiny.start(`Place shop "the shop" is room indoors. Place lane "the lane" is room outdoors.
    Passage door "the door" is door between shop and lane. Company party "You" of 1 at shop.
    Person mabel "Mabel" at shop { Role "a chandler". Peaceable. Pronouns she. } Goal false.`, { horizon: [] });
  it('stands while the company does things where it is, and is another once it has been somewhere new', async () => {
    const t = await start(), key = () => VisitedPlaces.upTo(t.campaign), first = key();
    await t.perform('talk_to(party,t__mabel,t__shop)');
    expect(t.campaign.history.length).toBeGreaterThan(0);
    expect(key()).toBe(first);
    await t.perform('go(t__door,t__lane)');
    const beyond = key();
    expect(beyond).not.toBe(first);
    await t.perform('go(t__door,t__shop)');
    expect(key()).toBe(beyond);
  });
  it('is no other company\'s, though both have been to as many places', async () => {
    const [a, b] = [await start(), await start()];
    expect(VisitedPlaces.upTo(a.campaign)).not.toBe(VisitedPlaces.upTo(b.campaign));
  });
});
