import { describe, expect, it } from 'bun:test';
import { Scenery } from '../../src/ui/scenery';
import { SceneKinds } from '../../src/ui/scene-kinds';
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
