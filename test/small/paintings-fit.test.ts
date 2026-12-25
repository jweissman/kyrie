import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Fits, type Seen } from '../../src/ui/fits';
import { PaintedSky } from '../../src/ui/painted-sky';
import { Scenery } from '../../src/ui/scenery';
import type { Screen } from '../../src/presentation/screen-types';

// A painting is not chosen for a place it contradicts (data/paintings/fit.json, against what each painting shows in
// seen.json): the cold rounds' paintings against the text (R9-12, R10-08, R11-09, CP-01): an intact sunlit castle for
// a ruined bailey, a sunny courtyard on a stormy evening, a hillside four storeys down. What the place is answers
// to what is painted, and a ruin painted as a ruin is still a ruin's.
type At = { weather?: string; daylight?: string; underground?: boolean; told?: string };
const at = (name: string, o: At = {}): Seen =>
  ({ place: { name, underground: o.underground, description: o.told }, weather: o.weather,
    expedition: { daylight: o.daylight ?? 'day' } });
describe('a painting against the place', () => {
  it('is not a ruin\'s if it shows the place whole, banners flying, in a golden haze', () => {
    expect(Fits.fits(at('the ruined bailey'), 'castle')).toBe(false);
    expect(Fits.fits(at('the bailey'), 'castle')).toBe(true);
  });
  it('is not a stormy evening\'s if it shows a sunny courtyard', () => {
    expect(Fits.fits(at('the well-court', { weather: 'a storm coming on', daylight: 'evening' }), 'scene-well')).toBe(false);
    expect(Fits.fits(at('the well-court', { weather: 'fair' }), 'scene-well')).toBe(true);
  });
  it('is not a vault\'s under the ground if it shows a hillside under the sky', () => {
    expect(Fits.fits(at('the fourth level', { underground: true }), 'scene-wheat-field')).toBe(false);
    expect(Fits.fits(at('the undercroft', { underground: true }), 'scene-undercroft-dark')).toBe(true);
  });
  // The cold playtest (CO-04): the shrine of Danu, "snowy, 7 Frost", painted as a sunlit temple of flowering urns.
  it('is not a snowy morning\'s if it shows flowers in summer sun', () => {
    expect(Fits.fits(at('the shrine of Danu', { weather: 'snowy' }), 'scene-temple')).toBe(false);
    expect(Fits.fits(at('the shrine of Danu', { weather: 'fair' }), 'scene-temple')).toBe(true);
  });
  // M22's second review (OR-30): "A well-head with a carved lip" under a church spire, which stood for the shrine of
  // Lugh as well. A shrine that is a well-head, a standing stone or a figure in the open is no church or temple.
  it('is not a church\'s, or a temple\'s, for a shrine told as a well-head or a stone', () => {
    const well = 'A well-head with a carved lip, the water close under it: the well-head of Coventina, Goddess of Nature.';
    for (const p of ['chapel', 'abbey', 'scene-temple']) {
      expect([p, Fits.fits(at('The shrine of Coventina', { told: well }), p)]).toEqual([p, false]);
      expect([p, Fits.fits(at('The shrine of Lugh', { told: 'A standing stone, squared and cut with lines.' }), p)])
        .toEqual([p, false]);
    }
    expect(Fits.fits(at('The shrine of Coventina'), 'chapel')).toBe(true);
    expect(Fits.fits(at('The bailey', { told: well }), 'castle')).toBe(true);
  });
  // The golden route (S3-4, OA-13): Gatesend's gate-yard painted at dusk at eight in the morning, the gate-well at
  // a quarter to nine painted as a town under the moon, a Hall kitchen in daylight at evening, a barrow's king's
  // treasury four rooms under the mound as a counting-house by its barred window's daylight, a forecourt "clear" in
  // the rain, and a sea-bank as a ship foundering in a heavy sea.
  it('is not of dusk or the moon by day, nor of daylight at evening', () => {
    expect(Fits.fits(at('the gate-yard of Gatesend'), 'scene-village-gate-yard')).toBe(false);
    expect(Fits.fits(at('the gate-well, under the gatehouse'), 'scene-town-night')).toBe(false);
    expect(Fits.fits(at('the gate-yard of Gatesend', { daylight: 'evening' }), 'scene-village-gate-yard')).toBe(true);
    expect(Fits.fits(at('the Hall kitchen', { daylight: 'evening' }), 'scene-kitchen')).toBe(false);
    expect(Fits.fits(at('the Hall kitchen'), 'scene-kitchen')).toBe(true);
  });
  it('is not of a window\'s daylight under the ground, nor clear in the rain, nor a ship at sea for a sea-bank', () => {
    expect(Fits.fits(at('the king\'s treasury', { underground: true }), 'scene-counting-house')).toBe(false);
    expect(Fits.fits(at('the antechamber', { underground: true }), 'scene-crypt')).toBe(false);
    expect(Fits.fits(at('the forecourt', { weather: 'rainy', daylight: 'evening' }), 'scene-barrow-forecourt')).toBe(false);
    expect(Fits.fits(at('the forecourt', { daylight: 'evening' }), 'scene-barrow-forecourt')).toBe(true);
    expect(Fits.fits(at('the sea-bank at Gatesend'), 'wreck')).toBe(false);
    expect(Fits.fits(at('the deck'), 'wreck')).toBe(true);
  });
});
// BRIEF §3.4, "Do not depict a sunny day when the world is in a storm": every dry sky refuses a painting of rain (only
// "fair" had, and a sunny or a cloudy day could show the quay in rain); an author's own painting for a place is kept
// only where it fits (the Howe's camp in the lee had been its campfire by night at noon); and a new life's way in is
// never against the sky it opens under.
describe('a painting against the sky', () => {
  const scene = (id: string, name: string, weather: string, o: { daylight?: string; terrain?: string } = {}) => ({
    place: { id, name }, path: [], weather, expedition: { daylight: o.daylight ?? 'day' },
    ...o.terrain ? { region: { terrain: o.terrain, areas: [] } } : {} }) as unknown as Screen;
  it('is not of rain on any dry day', () => {
    for (const weather of ['fair', 'sunny', 'hot', 'cloudy', 'windy', 'cold']) {
      expect([weather, Fits.fits(at('the landing', { weather }), 'scene-harbor-rain')]).toEqual([weather, false]);
    }
    expect(Fits.fits(at('the landing', { weather: 'rainy' }), 'scene-harbor-rain')).toBe(true);
  });
  it('is not an author\'s own where it is against the hour or the weather', () => {
    expect(Scenery.places.howe__lee).toBe('scene-campfire');
    expect(Scenery.authored(scene('howe__lee', 'the camp in the lee', 'fair', { daylight: 'night' }))).toBe('scene-campfire');
    expect(Scenery.authored(scene('howe__lee', 'the camp in the lee', 'fair'))).toBeUndefined();
    expect(Scenery.seen(scene('howe__lee', 'the camp in the lee', 'fair'))).not.toBe('scene-campfire');
  });
  it('is an adventure\'s own where the adventure is placed in a world, as where it is played alone', () => {
    const fog = (id: string) => Scenery.authored(scene(id, 'the cliff edge of the Launch', 'foggy'));
    expect(fog('longline__launch')).toBe('scene-coast-fog');
    expect(fog('plongline__launch')).toBe('scene-coast-fog');
    expect(fog('pentrice__nave')).toBe(fog('ppentrice__nave'));
  });
  it('is not the way in where it is against the sky', () => {
    for (const weather of ['rainy', 'snowy', 'foggy', 'fair']) {
      for (const terrain of ['forest', 'marsh', 'mountain', 'frost']) {
        const way = Scenery.approach(scene('region__s1_green', 'the green', weather, { terrain }));
        expect([weather, terrain, way === undefined || PaintedSky.of(scene('x', 'x', weather), way).fault === undefined])
          .toEqual([weather, terrain, true]);
      }
    }
  });
});

// A painting of the wrong subject, though it contradicts no state (OA-14): the Black Rhyne and the drove country's
// marsh and river towns painted as a windmill on a bluff, the king's treasury as silver plate and fruit or a nautilus
// cup on a table, the hall of the bones and a barrow's passages as an angel among bodies (another world's faith). None
// is chosen for a place by what kind of place it is (data/paintings/scenery.json); the windmill only for a mill.
describe('a painting by the kind of place', () => {
  it('is never a still life, an angel among the dead, or a windmill but at a mill', () => {
    const scenery = JSON.parse(readFileSync(join(import.meta.dir, '../../data/paintings/scenery.json'), 'utf8')) as
      Record<string, unknown>;
    const chosen: [string, string][] = [];
    const walk = (v: unknown, at: string): void => {
      if (typeof v === 'string') { chosen.push([at, v]); return; }
      if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${at}[${i}]`)); return; }
      if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) { if (k !== 'words' && k !== 'kind') { walk(x, `${at}.${k}`); } }
      }
    };
    walk({ ...scenery, about: [] }, 'scenery');
    expect(chosen.filter(([, p]) => ['silver', 'cup', 'perdition'].includes(p))).toEqual([]);
    const kinds = scenery.kinds as { kind: string }[], mill = kinds.findIndex(k => k.kind === 'mill');
    expect(chosen.filter(([at, p]) => p === 'mill' && !at.startsWith(`scenery.kinds[${mill}]`))).toEqual([]);
  });
});
