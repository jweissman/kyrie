import { createContext } from 'react';
import type { Atmosphere } from '../../../src/presentation/atmosphere';
import { OpeningPages, type Settings } from '../../../src/creation/opening-pages';
import type { ZxScreen } from './zx-filter';

// The Spectrum's colour, its own way (the owner, 29 November, having played it: "I wonder if we could experiment with
// some color effects"; OR-3051): what a painting's cells are given, past the filter, by the moment the engine hints
// (Frame.atmosphere: the light, the sky, the region's terrain; the place's depth), never by a page's choice of its
// own. Only what the machine did: a cell's ink and paper changed, whole, by a table of its eight colours; never an
// alpha, a fade, a flash or a blink, and never the words (they stay white on black: the colour grammar). Each is an
// experiment of Options' (Settings.colour), looked at on a sheet (scripts/spectrum-colour-sheets.ts); the default is
// the one that read best (doc/design/spectrum-colour-2026-11-29.md):
// - plain: the painting's own colours, as filtered;
// - light: the paper and ink of a place by its light: at dusk the pale cells warm (white to yellow, cyan to magenta),
//   as the Spectrum's games turned a level's attributes for its hour, never a colour lighter than it was; by night the
//   night's own moonlight (ZxWeather's ladder: white and yellow to cyan, the rest to blue) and nothing more, a second
//   cooling having drowned the painting in blue on the sheet;
// - land: a palette by region or depth: the woods' greens and yellows, the marsh's greens and cyans, the heights' blues
//   and whites, and under the ground fewer colours the deeper (to four levels down black, blue, magenta, red and
//   white; to eight black, blue, magenta and white; deeper still black, blue and cyan): each colour the nearest the
//   land allows;
// - world, the default: the light and then the land, both (the sheet's call: each read best where the other is silent,
//   dusk in the open and depth under the ground).
// (The border answering the moment went with the border, 1 December.)
export type ZxColourMode = 'world' | 'plain' | 'light' | 'land';
// What a colour table is read from: the moment's air, and how deep the place stands (none above ground).
export interface ZxColourAt { air?: Pick<Atmosphere, 'light' | 'sky' | 'terrain'>; depth?: number }
export class ZxColour {
  static readonly modes: readonly ZxColourMode[] = ['world', 'plain', 'light', 'land'];
  // The moment's colour for the screens under it (Spectrum.View provides it in play): the mode, and what it reads.
  static readonly Asked = createContext<{ mode: ZxColourMode; at: ZxColourAt } | undefined>(undefined);
  // The mode the settings make: the one Options sets, else the first of its values (the one that read best).
  static mode(now: Partial<Settings>): ZxColourMode {
    return now.colour ?? (OpeningPages.settings.find(s => s.key === 'colour')?.values[0]?.id as ZxColourMode | undefined)
      ?? 'plain';
  }
  // The templates whose painting a mode tints: the place's paintings by the land, and a likeness too by the light.
  static tints(mode: ZxColourMode, kind: string): boolean {
    const place = ['scene', 'fight'].includes(kind);
    return mode === 'light' || mode === 'world' ? place || ['talk', 'trade'].includes(kind) : mode === 'land' && place;
  }
  // Each colour's red, green and blue bits (the attribute's: blue 1, red 2, green 4), for the nearest of a palette.
  private static bits(c: number): [number, number, number] { return [c >> 1 & 1, c >> 2 & 1, c & 1]; }
  // The colour of a palette nearest a colour: fewest bits apart, then the nearer in lightness (its number).
  static nearest(c: number, palette: readonly number[]): number {
    if (palette.includes(c)) { return c; }
    const [r, g, b] = ZxColour.bits(c);
    let best = palette[0]!, far = Infinity;
    for (const p of palette) {
      const [pr, pg, pb] = ZxColour.bits(p);
      const d = Math.abs(pr - r) + Math.abs(pg - g) + Math.abs(pb - b) + Math.abs(p - c) / 16;
      if (d < far) { far = d; best = p; }
    }
    return best;
  }
  // The table of a mode for the moment: each of the eight colours the colour it is drawn as; none where the painting
  // stands as filtered.
  static table(mode: ZxColourMode, at: ZxColourAt): number[] | undefined {
    const lit = mode === 'light' || mode === 'world' ? ZxColour.lit[at.air?.light ?? 'day'] : undefined;
    const palette = mode === 'land' || mode === 'world' ? ZxColour.palette(at) : undefined;
    if (!palette) { return lit; }
    return [0, 1, 2, 3, 4, 5, 6, 7].map(c => ZxColour.nearest(lit?.[c] ?? c, palette));
  }
  // By the light: dusk warms the pale cells, night cools them; day and the dark as filtered (the dark is the night's
  // darkness's to draw).
  static readonly lit: Record<string, number[] | undefined> = {
    dusk: [0, 1, 2, 3, 4, 3, 6, 6] };
  // The colours a land allows: under the ground by depth, else by the region's terrain; none where the land keeps
  // every colour (a town, the open country).
  static palette(at: ZxColourAt): readonly number[] | undefined {
    if (at.air?.sky === 'under' || (at.depth ?? 0) > 0) {
      const depth = Math.max(1, at.depth ?? 1);
      return depth <= 4 ? [0, 1, 2, 3, 7] : depth <= 8 ? [0, 1, 3, 7] : [0, 1, 5];
    }
    const terrain = at.air?.terrain ?? '';
    return ZxColour.lands.find(([re]) => re.test(terrain))?.[1];
  }
  static readonly lands: readonly [RegExp, readonly number[]][] = [[/forest|wood|jungle/, [0, 2, 4, 6, 7]],
    [/marsh|swamp|fen|bog|coast|sea/, [0, 1, 4, 5, 7]], [/mountain|hill|height|tundra|ice/, [0, 1, 5, 7]],
    [/desert|waste|plain|steppe/, [0, 2, 6, 7]]];
  // The moment's colour on a painting that keeps its own colours (ZxScreen.tone, 24-bit): dusk warms it (the light
  // and world modes), and the ground takes its colour away the deeper it goes, as the palettes take colours away (the
  // land and world modes; a fifth a level, to most of it): a table of eight cannot say a painting's own colours.
  static toning(mode: ZxColourMode, at: ZxColourAt): { warm: number; grey: number } | undefined {
    const warm = (mode === 'light' || mode === 'world') && at.air?.light === 'dusk' ? 1 : 0;
    const under = at.air?.sky === 'under' || (at.depth ?? 0) > 0;
    const grey = (mode === 'land' || mode === 'world') && under ? Math.min(0.75, 0.2 * Math.max(1, at.depth ?? 1)) : 0;
    return warm || grey ? { warm, grey } : undefined;
  }
  static retone(screen: ZxScreen, toning: { warm: number; grey: number }): ZxScreen {
    const from = screen.tone!, tone = new Uint8Array(from.length), w = [1.06, 0.93, 0.8];
    for (let i = 0; i < from.length; i += 3) {
      const [r, g, b] = [from[i]!, from[i + 1]!, from[i + 2]!].map((c, j) => c * (toning.warm ? w[j]! : 1));
      const light = 0.3 * r! + 0.59 * g! + 0.11 * b!;
      [r, g, b].forEach((c, j) => {
        tone[i + j] = Math.min(255, Math.round(c! * (1 - toning.grey) + light * toning.grey)) & 0xF8;
      });
    }
    return { ...screen, tone };
  }
  // A screen with its cells' ink and paper, and so its pixels, drawn by a table (into out where given).
  static tint(screen: ZxScreen, table: readonly number[], out?: ZxScreen): ZxScreen {
    const n = screen.pixels.length;
    const to: ZxScreen = out && out.pixels.length === n ? out : { width: screen.width, height: screen.height,
      pixels: new Uint8Array(n), cells: screen.cells.map(c => ({ ...c })) };
    for (let i = 0; i < n; i++) { to.pixels[i] = table[screen.pixels[i]!]!; }
    for (let k = 0; k < screen.cells.length; k++) {
      const c = screen.cells[k]!, o = to.cells[k]!;
      o.ink = table[c.ink]!; o.paper = table[c.paper]!; o.bright = c.bright;
    }
    return to;
  }
}
