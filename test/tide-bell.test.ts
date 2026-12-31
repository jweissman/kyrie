import { describe, expect, it } from 'bun:test';
import { StoryBuilding } from './support/story-building';

// The temple of a wet land, played (OR-13978): a building that is gone through by the hour, whose map says at any hour
// which of its causeways can be gone along.
describe('the temple in the creeks', () => {
  it('is come to and left by the hour, and its bell rings when the water is let in to it', async () => {
    const t = await StoryBuilding.start('tide-bell');
    await t.play('Into the temple', 'To the washing-place', 'To the bell island');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['books', 'names', 'washing'], barred: ['great_way'] });
    // Shut in with the bell when the water comes, and let out when it goes.
    await t.play('Wait an hour', 'Wait an hour', 'Wait an hour');
    expect(StoryBuilding.ways(t)).toEqual({ to: [], barred: ['bell_way', 'books_way', 'great_way', 'names_way'] });
    await t.play('Sit until the water goes down', 'To the washing-place', 'To the landing', 'To the pilgrims', 'Look closely',
      'To the landing', 'To the washing-place', 'To the book-room', 'To the boat-house', 'Look at the iron bar', 'Put the scratches',
      'about the scratches and the iron bar', 'to help you clear', 'To the book-room', 'To the bell island', 'To the island of names',
      'why the bell is silent', 'Tell Annis Tarrow about the iron bar', 'To the pilgrims', 'with Corin Slape', 'that there is soup',
      'To the landing', 'wait for the bell');
    expect(t.journey.latest).toContain('A flat boat slides in');
    await t.play('how he lived', 'To the pilgrims', 'To the island of names', 'smooth place');
    expect(t.journey.latest).toContain('for fifty years who it was for');
    // Three days after, the great causeway is whole, on the map and under foot.
    await t.play('==day 5 08:00', 'To the pilgrims');
    expect(StoryBuilding.ways(t)).toEqual({ to: ['bell', 'landing', 'names'], barred: [] });
    expect(t.journey.latest).toContain('scratched two ships');
    await t.play('To the landing', 'Out to the edge', 'To the green', 'about the bell in the creeks');
    expect(t.journey.latest).toContain('woke the children');
  }, 60000);
  it('or is swung by hand, when the water is highest and by somebody who has read of it', async () => {
    const t = await StoryBuilding.start('tide-bell');
    await t.play('Into the temple', 'To the washing-place', 'To the book-room', 'Unwrap', 'To the bell island');
    expect(t.journey.offers('swing the hammer')).toBe(false);
    await t.play('==day 1 14:00', 'swing the hammer');
    expect(t.journey.latest).toContain('A flat boat slides in');
  }, 60000);
});
