import type { Screen } from './screen-types';

// The weather and the light of the moment as a frame's hint (the owner, 29 November, night: "atmospheric effects
// (pixel value dragging for dripping rain) ... especially with audio we could really make a storm come in or night
// overwhelm you"): the engine's, read from the world's own state, so that every client that draws or sounds the
// weather draws and sounds the same, and no page decides it.
// - weather: the sky the world models over the company (Skies.over, Screen.weather): rain, a storm, fog (or smoke),
//   snow (or ash falling), else clear; wind where the sky is windy or stormy;
// - light: by the one clock and the world's dark (ScreenModel.expedition): day, dusk (the evening), night, and pitch
//   dark where the company stands in the dark without a light (Screen.dark);
// - sky: whether the company is under it (open), under a roof (roofed: a room, a building's level) or under the ground
//   (under), as the scenery judges it (Scenery.roofed). The outside is seen only in the open: a painting answers the
//   weather there alone (AGENTS.md, "Paintings answer the weather"); under a roof the rain is heard, not seen; under
//   the ground, nothing of the sky at all.
export type Weather = 'clear' | 'rain' | 'storm' | 'fog' | 'snow';
export type Light = 'day' | 'dusk' | 'night' | 'pitch';
export type Sky = 'open' | 'roofed' | 'under';
export interface Atmosphere {
  weather: Weather; wind: boolean; light: Light; sky: Sky;
  // What it is, in a word or two, for a client that says it (the Spectrum's status line; still, under reduced motion).
  words: string[];
  // Where the company is, for the music by place (Moods.frame; the owner, 29 November: "diegetic/procgen music tied to
  // the region/level/environment"): the place the same piece is kept for (the town, the wild area, the site's level
  // it stands in: Atmospheres.where), and its region's terrain as the world says it (marsh, mountain, forest...).
  where?: string; terrain?: string;
}
// What a client draws and sounds of it, each from 0 (none) to 1 (its fullest), and the darkness in steps of the
// Spectrum's attributes (0 the painting as it is, 5 pitch dark): the levels a moment's atmosphere asks, which a client
// eases toward at the engine's rates (Atmospheres.toward), so that a storm comes in over minutes and night falls over
// a span, every client alike.
export interface AirLevels { rain: number; snow: number; fog: number; wind: number; storm: number; dark: number }
export class Atmospheres {
  static readonly weathers: readonly Weather[] = ['clear', 'rain', 'storm', 'fog', 'snow'];
  static readonly lights: readonly Light[] = ['day', 'dusk', 'night', 'pitch'];
  // The sky's words as the world has them (weather.json's climateWeather), by what is drawn of them.
  static readonly kinds: Record<string, Weather> = { rainy: 'rain', stormy: 'storm', foggy: 'fog', smoky: 'fog',
    snowy: 'snow', ashfall: 'snow' };
  static readonly windy: ReadonlySet<string> = new Set(['windy', 'stormy']);
  // The region's terrain is the projection's own (the region's chart, Screen.region), never read from the world here
  // (the knowledge boundary's one door).
  // indoor: whether the scene is shown from within (Scenery.indoor, the painting's judgement), which the engine gives.
  static of(screen: Pick<Screen, 'weather' | 'dark' | 'place' | 'path' | 'expedition' | 'region'>, indoor?: boolean): Atmosphere {
    const terrain = screen.region?.terrain, sky = Atmospheres.sky(screen, indoor), said = screen.weather ?? '';
    const weather = sky === 'under' ? 'clear' : Atmospheres.kinds[said] ?? 'clear';
    const wind = sky !== 'under' && Atmospheres.windy.has(said);
    const hour = screen.expedition?.daylight ?? 'day';
    const light: Light = screen.dark ? 'pitch' : hour === 'night' ? 'night' : hour === 'evening' ? 'dusk' : 'day';
    const words = [...weather !== 'clear' ? [said === 'ashfall' ? 'ash' : said === 'smoky' ? 'smoke' : weather]
      : wind ? ['wind'] : [], ...light === 'day' ? [] : [light === 'pitch' ? 'dark' : light]];
    return { weather, wind, light, sky, words, where: Atmospheres.where(screen), ...terrain ? { terrain } : {} };
  }
  // The place a piece is kept for: the innermost of the company's places that is a level, a site, a settlement or a
  // wild area (every room of a town or of a barrow's level the one piece), else the place itself.
  static where(screen: Pick<Screen, 'place' | 'path'>): string {
    return [...screen.path].reverse().find(p => ['level', 'site', 'settlement', 'wilderness'].includes(p.kind))?.id
      ?? screen.place.id;
  }
  // Under the ground, under a roof, or in the open: as the scene's painting is judged where the engine says so
  // (indoor: Scenery.indoor), so that a room painted as a room is under its roof, the rain heard on it and never drawn
  // falling in it; else by the place's own flags.
  static sky(screen: Pick<Screen, 'place' | 'path'>, indoor?: boolean): Sky {
    const place = screen.place;
    if (place.underground || place.depth) { return 'under'; }
    if (indoor !== undefined) { return indoor ? 'roofed' : 'open'; }
    const roofed = !!place.indoors || (!place.open && screen.path.some(p => p.kind === 'building' || p.kind === 'level'));
    return roofed ? 'roofed' : 'open';
  }
  // The darkness each light asks, in the attributes' steps: dusk takes BRIGHT off, night steps ink and paper toward
  // blue, pitch dark leaves only blue ink on black. Under a roof by night the lamps are lit (dusk's); under the
  // ground the company's own light (dusk's), else pitch dark.
  static readonly dark: Record<Light, number> = { day: 0, dusk: 1, night: 3, pitch: 5 };
  // The darkness a sky adds to the light, in whole steps (a half step at rest would leave a dappled screen): rain's
  // or fog's overcast BRIGHT off, a storm's two, to no more than four with the night's (pitch dark is the dark's
  // alone).
  static readonly clouds: Record<Weather, number> = { clear: 0, rain: 1, storm: 2, fog: 1, snow: 0 };
  // What a moment's atmosphere asks to be drawn and heard: the weather wherever the sky is over the company or its
  // roof (heard on the roof; a client draws it only in the open, where the outside is seen: Atmospheres.seen), never
  // under the ground; the darkness of its light, and in the open its clouds'.
  static levels(a: Atmosphere): AirLevels {
    const open = a.sky === 'open', heard = a.sky !== 'under', w = a.weather;
    const own = Atmospheres.dark[a.light], light = a.light === 'pitch' ? 5 : open ? own : Math.min(1, own);
    return { rain: heard && (w === 'rain' || w === 'storm') ? (w === 'storm' ? 1 : 0.55) : 0,
      snow: heard && w === 'snow' ? 1 : 0, fog: heard && w === 'fog' ? 1 : 0,
      wind: heard && a.wind ? (w === 'storm' ? 1 : 0.6) : 0, storm: heard && w === 'storm' ? 1 : 0,
      dark: light >= 5 ? 5 : Math.min(4, light + (open ? Atmospheres.clouds[w] : 0)) };
  }
  // What of the levels is seen on a painting under this sky: all of it in the open; under a roof or the ground only
  // the dark (a room's painting holds in any weather: AGENTS.md).
  static seen(levels: AirLevels, sky: Sky): AirLevels {
    return sky === 'open' ? levels : { ...Atmospheres.none, dark: levels.dark };
  }
  // How fast a client eases toward what is asked, a second: rain thickening over a minute and a half (a storm coming
  // in), its wind and its force over two; fog and snow over a minute; night falling a step every six seconds, so
  // that day to night takes about twenty; a light found or lost (the dark) at once. A change of sky (a door gone
  // through, a stair gone down) is a new place: drawn as it is at once (Atmospheres.toward's jump).
  static readonly rates: AirLevels = { rain: 1 / 90, snow: 1 / 60, fog: 1 / 60, wind: 1 / 120, storm: 1 / 120,
    dark: 1 / 6 };
  // The levels shown after seconds more of easing toward those asked (none of motion, or a new place: there at once).
  static toward(shown: AirLevels, asked: AirLevels, seconds: number, jump = false): AirLevels {
    const out = { ...asked };
    if (jump) { return out; }
    for (const k of Object.keys(asked) as (keyof AirLevels)[]) {
      const d = asked[k] - shown[k], most = Atmospheres.rates[k] * seconds;
      out[k] = Math.abs(d) <= most + 1e-9 ? asked[k] : shown[k] + Math.sign(d) * most;
    }
    // A light lost or found is told at once, not over a span: the dark's last steps (past night's) are not eased.
    if (asked.dark >= 5 || shown.dark >= 5) { out.dark = asked.dark; }
    return out;
  }
  static readonly none: AirLevels = { rain: 0, snow: 0, fog: 0, wind: 0, storm: 0, dark: 0 };
}
