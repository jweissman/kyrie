import { describe, expect, it } from 'bun:test';
import { Scenery } from '../../src/ui/scenery';
import type { Screen } from '../../src/presentation/screen-types';

// A place in the open is never painted as a room (OR-1140): where nothing of the country fitted its sky, Scenery.seen
// had fallen through to a room (scene-hearth, scene-rustic-room), so a fen or a wood in rain was shown a hearth or a
// cottage room; a scene census of s0 to s5 had found 911 open places so drawn. Nothing fits, and nothing is shown:
// the page draws a dim ground. Under a roof, a room of no kind is still a room.
const scene = (o: { weather: string; terrain?: string; daylight?: string; indoors?: boolean }) => ({
  place: { id: 'x__fen', name: 'the fen', ...o.indoors ? { indoors: true } : {} }, path: [], weather: o.weather,
  expedition: { daylight: o.daylight ?? 'day' }, ...o.terrain ? { region: { terrain: o.terrain, areas: [] } } : {} }) as
  unknown as Screen;
const rooms = new Set(Object.values(Scenery.within).flat());
describe('a place in the open', () => {
  it('is no room where nothing of the country fits it', () => {
    expect(Scenery.inside(scene({ weather: 'rainy', terrain: 'marsh' }))).toBeUndefined();
    expect(Scenery.inside(scene({ weather: 'rainy', indoors: true }))).toBeDefined();
  });
  it('is never shown a room, in any land, weather or light', () => {
    const drawn: string[] = [];
    for (const terrain of ['marsh', 'forest', 'heath', 'frost', 'hills', 'plains', 'tundra', 'coast', undefined]) {
      for (const weather of ['rainy', 'snowy', 'foggy', 'fair', 'stormy', 'a blizzard']) {
        for (const daylight of ['day', 'dusk', 'night']) {
          const seen = Scenery.seen(scene({ weather, daylight, ...terrain ? { terrain } : {} }));
          if (seen && rooms.has(seen)) { drawn.push(`${terrain} ${weather} ${daylight}: ${seen}`); }
        }
      }
    }
    expect(drawn).toEqual([]);
  });
});
