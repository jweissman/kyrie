import { describe, expect, it } from 'bun:test';
import { Scenery } from '../../src/ui/scenery';
import { SceneKinds } from '../../src/ui/scene-kinds';
import { Fits } from '../../src/ui/fits';
import type { Screen } from '../../src/presentation/screen-types';

// OR-8920 (the owner's play of 19 December, night, on pufopude: "I got told to go climb a tower at cloudtower (I've
// been there in previous runs, and there is _not_ a tower there, it's really disappointing)"). Cloudtower, a
// watchtower on the fells, is painted by the kind the map knows it for (a tower), and that kind's one painting is in
// the sun: in any other sky the place fell to the woodland it stands in, no tower drawn. A missing weather variant
// falls back to the weather-free painting, never to a contradicting one (AGENTS.md, "paintings answer the weather"):
// the tower in any weather by day, the page drawing the weather over it. Its light still keeps: no sunlit tower by
// night.
const foot = (weather: string, daylight = 'day') => ({
  place: { id: 'x__w1', name: 'Cloudtower' }, path: [{ id: 'x__z3', kind: 'wilderness' }], weather,
  expedition: { daylight },
  region: { terrain: 'forest', areas: [], land: { marks: [{ id: 'x__w1', kind: 'tower' }] } } }) as unknown as Screen;
const towers = new Set(SceneKinds.kinds.find(k => k.kind === 'tower')?.ground ?? []);
describe('a site painted by the kind the map knows it for', () => {
  it('is that kind in any weather by day, never the land it stands in', () => {
    const drawn = ['fair', 'overcast', 'rainy', 'foggy', 'snowy', 'stormy', 'drizzle'].map(w => [w, Scenery.of(foot(w))]);
    expect(drawn.filter(([, p]) => !towers.has(p ?? ''))).toEqual([]);
  });
  it('keeps its light: no sunlit tower by night', () => {
    expect(towers.has(Scenery.of(foot('rainy', 'night')) ?? '')).toBe(false);
  });
});

// OR-12394 (returner-v3-1, P200): an overturned cart out on a road was painted a counting-house with a tall window, by
// the "mint" of its id. A place said to be under the open sky is never shown a room, whatever kind a word names.
describe('a place said to be in the open', () => {
  const open = (id: string, name: string, weather: string, daylight: string) => {
    const place = { id, name, kind: 'room', open: true };
    const town = { id: 'x__s1', name: 'Millholm', kind: 'settlement' };
    return { place, path: [{ id: 'x', name: 'the country', kind: 'region' }, town, place], weather, expedition: { daylight }, date: { short: '', long: 'the 1st; summer' },
    region: { terrain: 'forest', areas: [], land: { marks: [] } } } as unknown as Screen;
  };
  it('is painted no room, in any weather or hour, whatever kind its name or its id says', () => {
    const wrong: string[] = [];
    for (const word of SceneKinds.kinds.map(k => k.words[0]!)) {
      for (const weather of ['fair', 'rainy', 'foggy']) {
        for (const hour of ['day', 'night']) {
          const s = open(`x__${word.replace(/\W/g, '_')}`, `the ${word}`, weather, hour), shown = Scenery.seen(s);
          const within = SceneKinds.of(s)?.kind.ground === undefined;
          const room = Fits.looked(shown ?? '')?.form === 'interior';
          if (within && room) { wrong.push(`${word}, ${weather} ${hour}: ${shown}`); }
        }
      }
    }
    expect(wrong).toEqual([]);
  });
  it('is a road, for the cart on the Mint\'s road, its weather over it', () => {
    const cart = (weather: string, hour = 'day') => open('region__mint_stone', 'the overturned cart', weather, hour);
    expect(['fair', 'stormy', 'foggy'].map(w => Scenery.seen(cart(w))))
      .toEqual(['scene-country-lane', 'scene-woodland-rain', 'scene-woodland-fog']);
    expect(Scenery.seen(cart('fair', 'night'))).toBe('scene-country-lane-night');
    expect(Scenery.indoor(cart('stormy'))).toBe(false);
  });
  // "A toll road runs under the tree roots" had been a sunlit road through a valley (OR-13439).
  it('is a way under tree roots, for the toll road that runs beneath them, with no sky over it at any hour', () => {
    const road = (weather: string, hour: string) => open('mintregionc107__mint_stone', 'the buried toll road', weather, hour);
    for (const s of ['fair', 'stormy'].flatMap(w => ['day', 'night'].map(h => road(w, h)))) {
      expect([Scenery.seen(s), Scenery.seen({ ...s, dark: true }), Scenery.indoor(s)]).toEqual(['scene-burrow', 'scene-burrow', true]);
    }
  });
});
