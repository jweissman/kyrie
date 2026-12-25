import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { LastingTold } from '../../src/presentation/lasting-told';
import { Surveyors } from '../../src/world/surveyors';

// The map of the land comes with the fourth level of whoever plays, and by nothing before it (the owner, 24 December:
// "there's basically no way to access world map before level 4"; DR-409, OR-11254): not found, bought or copied, and
// not brought by a companion of a higher level. It is said once, as it comes, and kept after.
const town = `
  Place green "the green" is room at 0, 0 outdoors.
  Place books "the reading room" is room at 1, 0.
  Passage door "the door" is door between green and books.
  Initially Assert library(books).
  Item atlas "a map of the district" is map at green.
  Company party "You" of 1 at green.
  Goal false.`;
const one = (name: string, level: number) => ({ name, raceId: 'human', classId: 'warrior', level, backgroundId: 'soldier' });
const start = (...party: ReturnType<typeof one>[]) => Tiny.start(town.replace('of 1', `of ${party.length}`),
  { horizon: ['belongings', 'care'], party });
const mapped = (t: Tiny) => t.screen.surfaces?.includes('the_map');
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text);
describe('the map of the land', () => {
  it('comes at the fourth level of whoever plays, and at none before', async () => {
    const at = await Promise.all([1, 2, 3, 4].map(async level => mapped(await start(one('Wenna', level)))));
    expect(at).toEqual([false, false, false, true]);
  });
  it('is not a companion\'s to bring: the fourth level of another in the company gives none', async () => {
    const t = await start(one('Wenna', 1), one('Garrick', 4));
    expect(mapped(t)).toBe(false);
    // The lenses are the whole company's, by the highest of it.
    expect(t.screen.surfaces).toContain('lens_go');
  });
  it('is not had by a map picked up, nor out of a library\'s books', async () => {
    const t = await start(one('Wenna', 1));
    await t.perform(t.campaign.offered().find(o => /atlas/.test(o.id) && /take|pick/i.test(o.schema ?? o.id))!.id);
    expect(t.screen.items.filter(i => i.kind === 'map')).toHaveLength(1);
    await t.perform('go(t__door,t__books)');
    expect(t.campaign.offered().filter(o => /map/i.test(o.id) && !/atlas/.test(o.id)).map(o => o.id)).toEqual([]);
    expect(mapped(t)).toBe(false);
    expect(told(t)).not.toContain(LastingTold.mapped);
  });
  // A life begun outside the reference country is sent across the hex by its reason for coming: it holds the map from
  // the start, as the way it came, and is told so where it begins.
  it('is held from the start by a life whose country is not the reference one', async () => {
    const lines = Surveyors.held().filter(l => !/^\s*(?:\/\/|Place )/.test(l)).join('\n').replaceAll('mapstart', 'green');
    const t = await Tiny.start(town.replace('  Goal false.', `${lines}\n  Goal false.`),
      { horizon: ['belongings', 'care'], party: [one('Wenna', 1)] });
    expect(mapped(t)).toBe(true);
    expect(t.screen.observed.map(o => o.text).join(' ')).toContain('You came here across the country');
  });
});
