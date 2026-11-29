import { createContext } from 'react';
import { Atmospheres, type AirLevels, type Atmosphere, type Light, type Sky } from '../../../src/presentation/atmosphere';
import type { ReaderApp } from '../reader-app';
import { Stage } from '../stage/stage';

// The air the Spectrum shows (the owner, 29 November, night: "make a storm come in or night overwhelm you"): what the
// engine's hint asks (Frame.atmosphere, Atmospheres.levels), eased toward at the engine's rates (Atmospheres.toward),
// one for the visit, so that walking from one painting to the next does not begin the storm again; a new sky (a door
// gone through, a stair gone down) drawn as it is at once. A template draws what of it is its own: the place's
// paintings (a scene, a fight, a thing looked at) the weather and the light, a likeness (a talk, a trade) the light
// alone, the book and the pages before play nothing. Under reduced motion it is still: the levels asked, at once, and
// the weather a still texture, said in words on the console's line.
export interface ZxAirAsked { levels: AirLevels; sky: Sky; light?: Light }
export class ZxSky {
  static shown: AirLevels = Atmospheres.none;
  private static sky?: Sky;
  private static at?: number;
  // How long each drawing of the air took, the last few hundred (milliseconds), for the spec and the report.
  static readonly timings: number[] = [];
  // The moment's atmosphere, for the screen's painting (Spectrum.View provides it in play).
  static readonly Air = createContext<Atmosphere | undefined>(undefined);
  static readonly weathered = new Set(['scene', 'fight']);
  // A capture's (kyrieMono.spectrumSky, for the contact sheets): an atmosphere held in place of the engine's, and time
  // run faster, so that a storm's coming in is seen in seconds. Never set in play.
  static held?: Atmosphere;
  static lapse = 1;
  // The moment's weather and light, the engine's hint (Frame.atmosphere), in play past the opening's pages.
  static of(app: ReaderApp): Atmosphere | undefined {
    const s = app.state;
    return s.phase === 'play' && s.frame && !Stage.prologue(app) ? ZxSky.held ?? s.frame.atmosphere : undefined;
  }
  static readonly lit = new Set(['talk', 'trade']);
  // What a template's painting is asked to show of the moment's atmosphere, if anything.
  static asked(atmosphere: Atmosphere | undefined, kind: string): ZxAirAsked | undefined {
    if (!atmosphere || !(ZxSky.weathered.has(kind) || ZxSky.lit.has(kind))) { return undefined; }
    return { levels: Atmospheres.levels(atmosphere), sky: atmosphere.sky, light: atmosphere.light };
  }
  // What of the shown air a template draws: the place's painting what is seen under its sky (Atmospheres.seen), a
  // likeness only the dark.
  static drawn(shown: AirLevels, at: { kind: string; sky: Sky }): AirLevels {
    return ZxSky.weathered.has(at.kind) ? Atmospheres.seen(shown, at.sky) : { ...Atmospheres.none, dark: shown.dark };
  }
  // The shown air eased toward what is asked, as of now (milliseconds); at once under reduced motion, for a new sky,
  // or the first time.
  static ease(asked: ZxAirAsked, now: number, still = ZxSky.still()): AirLevels {
    const jump = still || ZxSky.at === undefined || ZxSky.sky !== asked.sky;
    const seconds = ZxSky.at === undefined ? 0 : Math.max(0, Math.min(600, (now - ZxSky.at) / 1000)) * ZxSky.lapse;
    ZxSky.shown = Atmospheres.toward(ZxSky.shown, asked.levels, seconds, jump);
    ZxSky.sky = asked.sky; ZxSky.at = now;
    return ZxSky.shown;
  }
  // Whether the shown air has come to what is asked.
  static settled(asked: ZxAirAsked): boolean {
    return (Object.keys(asked.levels) as (keyof AirLevels)[]).every(k => ZxSky.shown[k] === asked.levels[k]);
  }
  static still(): boolean {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  static timed(ms: number) {
    ZxSky.timings.push(ms);
    if (ZxSky.timings.length > 400) { ZxSky.timings.splice(0, ZxSky.timings.length - 400); }
  }
  // Forgotten (a spec's, between screens of its own).
  static reset() { ZxSky.shown = Atmospheres.none; ZxSky.sky = undefined; ZxSky.at = undefined; }
}
