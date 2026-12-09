import { describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import faces from '../../data/arcana/faces.json';
import treasure from '../../data/generation/tables/treasure.json';
import rules from '../../data/rules/arcana.kyr' with { type: 'text' };
import { Tiny } from '../support/tiny';
import type { Creature } from '../../src/creature';

// The lesser arcana (OR-8179; the owner, 10 and 11 December): seven allegories of the old masters' corpus drawn as
// cards, each a quality carried, as every card is (one carried, two worn, one for good after three days), and rare:
// Autumn alone a find, in the grand treasure tier; the rest given by quests, never rolled.
const yard = 'Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard. Goal false.';
const qualities = { spring: 'charisma', summer: 'strength', autumn: 'dexterity', faith: 'wisdom', hope: 'constitution',
  time: 'intelligence' } as const;
const quality = async (gear: string[], q: string) => {
  const t = await Tiny.start(yard, { horizon: ['arcana'], seed: 'lesser',
    party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', gear }] });
  const aud: Creature = t.campaign.readout.creatures[0]!;
  return t.campaign.catalog.quality(aud, q as 'charisma');
};
describe('the lesser arcana', () => {
  it('are each a painting the page has, cropped as a card, and learnt as every card is', () => {
    const lesser = faces.found.filter(c => c.id.startsWith('lesser_'));
    expect(lesser.map(c => c.id)).toEqual(Object.keys(qualities).map(q => `lesser_${q}`));
    for (const card of lesser) {
      expect(existsSync(`web/reader/paintings/${card.painting}.webp`)).toBe(true);
      const { x, y, w, h } = card.crop;
      expect(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1.001 && y + h <= 1.001).toBe(true);
      expect(rules).toContain(`teachesQuality(${card.id}, ${qualities[card.id.slice(7) as keyof typeof qualities]})`);
      expect(rules).toContain(`arcanum(${card.id})`);
    }
  });
  it('raise their quality by two worn and by one carried', async () => {
    const bare = await quality([], 'dexterity');
    expect(await quality(['lesser_autumn'], 'dexterity') - bare).toBe(2);
    expect(await quality(['lesser_hope', 'lesser_autumn'], 'dexterity') - bare).toBe(1);
  }, 60000);
  it('are rare: Autumn alone is rolled, in the grand tier, and the rest are never in a table', () => {
    const rolled = Object.entries(treasure.treasure.groups).flatMap(([tier, kinds]) =>
      (kinds as string[]).filter(k => k.startsWith('lesser_')).map(k => `${tier}:${k}`));
    expect(rolled).toEqual(['grand:lesser_autumn']);
  });
});
