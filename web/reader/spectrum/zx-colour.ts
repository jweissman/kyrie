import { createContext } from 'react';
import type { Atmosphere } from '../../../src/presentation/atmosphere';
import { OpeningPages, type Settings } from '../../../src/creation/opening-pages';
import { ZxFilter, type ZxScreen } from './zx-filter';

// The Spectrum's colour comes from the moment, never from the painting (the owner, 1 December: the paintings "just
// rendered in black and white, with all coloring coming from environment or effects"; OR-3051 had been its colour
// experiments). A painting is one ink on black paper (ZxFilter), and the ink is what the engine hints of the moment
// (Frame.atmosphere: the light, the sky, the weather, the region's terrain; the place's depth; the template, a fight
// the danger), never a page's choice of its own. One of the machine's colours, the whole screen alike, changed only
// when the moment changes: never an alpha, a fade, a flash or a blink, and never the words (they stay white on black:
// the colour grammar). The night, the fog and the rain are then drawn on that ink (ZxTone), and a blow's shake and
// a spell's colour are the effects' (ZxJuice). The modes are Options' (Settings.colour), the first the default:
// - world: the sky's and then the land's, the one that has a say first;
// - light (said "by the sky"): the hour, the weather and a light in the dark alone: a lamp's yellow under the ground
//   or at dusk, the rain's cyan in the open, else white;
// - land: the region alone: the woods green, the marsh and the coast cyan, the dry lands yellow, else white;
// - plain: white ink, whatever the moment.
// A fight is inked as its place is, never red (OR-7457: the danger is said by the engine's head, a sword and the round
// in words; red belongs to the Atlas indicators on rows alone).
export type ZxColourMode = 'world' | 'plain' | 'light' | 'land';
// What the ink is read from: the moment's air, and how deep the place stands (none above ground).
export interface ZxColourAt { air?: Pick<Atmosphere, 'light' | 'sky' | 'terrain' | 'weather'>; depth?: number }
// A screen's ink: one of the machine's eight colours, and whether BRIGHT.
export interface ZxInk { ink: number; bright: boolean }
export class ZxColour {
  static readonly modes: readonly ZxColourMode[] = ['world', 'light', 'land', 'plain'];
  // The moment's colour for the screens under it (Spectrum.View provides it in play): the mode, and what it reads.
  static readonly Asked = createContext<{ mode: ZxColourMode; at: ZxColourAt } | undefined>(undefined);
  // The mode the settings make: the one Options sets, else the first of its values (the default).
  static mode(now: Partial<Settings>): ZxColourMode {
    return now.colour ?? (OpeningPages.settings.find(s => s.key === 'colour')?.values[0]?.id as ZxColourMode | undefined)
      ?? 'plain';
  }
  // The machine's white, not BRIGHT: a pale sky in BRIGHT white had glared over the phone's whole upper screen (the
  // sheet of 1 December); every ink is the normal level, the danger's red too (BRIGHT, it had shouted from every gutter
  // of a fight's screen).
  static readonly white: ZxInk = { ink: 7, bright: false };
  // The ink of a template's painting at the moment: a place's (a scene, a fight) by all of it, a likeness's (a talk, a
  // trade) by its light alone (a lamp, the dusk), the weather and the land being the place's; white where nothing
  // has a say, or outside play.
  static ink(mode: ZxColourMode, at: ZxColourAt, kind: string): ZxInk {
    const place = kind === 'scene' || kind === 'fight';
    if (mode === 'plain' || !(place || kind === 'talk' || kind === 'trade')) { return ZxColour.white; }
    const sky = mode === 'land' ? undefined : ZxColour.sky(at, place);
    return sky ?? (mode === 'light' || !place ? undefined : ZxColour.land(at)) ?? ZxColour.white;
  }
  // By the sky: under the ground the company's own light, a lamp's yellow; the dusk's the same; in the open the rain's
  // cyan (a storm darker by its clouds, ZxTone), the snow and fog white.
  static sky(at: ZxColourAt, place: boolean): ZxInk | undefined {
    const air = at.air;
    if (air?.sky === 'under' || (at.depth ?? 0) > 0 || air?.light === 'dusk') { return { ink: 6, bright: false }; }
    if (!place || air?.sky !== 'open') { return undefined; }
    return air.weather === 'rain' || air.weather === 'storm' ? { ink: 5, bright: false } : undefined;
  }
  // By the land: the region's terrain as the world says it.
  static land(at: ZxColourAt): ZxInk | undefined {
    const terrain = at.air?.terrain ?? '';
    const ink = ZxColour.lands.find(([re]) => re.test(terrain))?.[1];
    return ink === undefined ? undefined : { ink, bright: false };
  }
  static readonly lands: readonly [RegExp, number][] = [[/forest|wood|jungle/, 4],
    [/marsh|swamp|fen|bog|coast|sea/, 5], [/desert|waste|plain|steppe/, 6]];
  // A painting's screen in an ink: every pixel lit in the filter's ink drawn in it, the rest black paper; each cell's
  // attributes the ink's and its colours (ZxScreen.tone) the palette's, for the weather to be drawn on.
  static dress(screen: ZxScreen, ink: ZxInk): ZxScreen {
    const n = screen.pixels.length, pixels = new Uint8Array(n), from = screen.pixels;
    for (let i = 0; i < n; i++) { pixels[i] = from[i] ? ink.ink : 0; }
    const cells = screen.cells.map(() => ({ ink: ink.ink, paper: 0, bright: ink.bright }));
    const tone = new Uint8Array(cells.length * 6), [r, g, b] = ZxFilter.rgb(ink.ink, ink.bright);
    for (let k = 0; k < cells.length; k++) { tone[k * 6] = r; tone[k * 6 + 1] = g; tone[k * 6 + 2] = b; }
    return { width: screen.width, height: screen.height, pixels, cells, tone };
  }
}
