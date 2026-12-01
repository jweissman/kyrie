import { AyDesk, type AyAirAsk } from '../../web/reader/spectrum/ay-desk';
import { AyStage } from '../../web/reader/spectrum/ay-stage';
import { AySafety } from '../../web/reader/spectrum/ay-safety';
import { AyMeasure, type Measured } from './ay-measure';
import { Atmospheres, type Atmosphere, type Light, type Sky, type Weather } from '../../src/presentation/atmosphere';
import type { Mood } from '../../src/presentation/moods';
import { SoundCues, type Bed, type Cue } from '../../src/presentation/sound-cues';

// The Spectrum's sound rendered headless, every piece the desk can make (the owner, 29 November, night: "validation
// that nothing in our custom engine produces anything too loud or fast for human hearing"): every mood's music, and
// every weather over every mood, through the desk's own output stage (AyStage). The music and the weather are rendered
// apart, each as it comes to the stage, and summed there, as the desk sums them (what it sums is the same: the
// census's own spec holds the two the same), so that every pairing costs only the stage.
export interface Layer { id: string; air: AyAirAsk | null }
export class AyCensus {
  static readonly rate = 48000;
  static readonly seconds = 10;
  // The weathers and lights a piece is heard under: none (the music alone), and each as the engine would hint it.
  static layers(): Layer[] {
    const at = (id: string, weather: Weather, a: { light?: Light; sky?: Sky; wind?: boolean } = {}): Layer => {
      const air: Atmosphere = { weather, wind: a.wind ?? weather === 'storm', light: a.light ?? 'day',
        sky: a.sky ?? 'open', words: [] };
      return { id, air: { levels: Atmospheres.levels(air), sky: air.sky, light: air.light } };
    };
    return [{ id: 'none', air: null }, at('rain', 'rain'), at('storm', 'storm'), at('fog', 'fog'), at('snow', 'snow'),
      at('wind', 'clear', { wind: true }), at('night', 'clear', { light: 'night' }),
      at('storm-night', 'storm', { light: 'night' }), at('rain-roofed', 'rain', { sky: 'roofed', light: 'night' }),
      at('storm-roofed', 'storm', { sky: 'roofed' }), at('pitch', 'clear', { light: 'pitch', sky: 'under' })];
  }
  // How thin a layer's light makes the music (AyTracker.thin): what the desk sets from it.
  static thin(layer: Layer): number { return layer.air?.light === 'pitch' ? 2 : layer.air?.light === 'night' ? 1 : 0; }
  // A mood's music alone, as it comes to the stage, thinned as a light thins it.
  static music(at: { seed: string; mood: Mood; light?: Light }, seconds = AyCensus.seconds): Float32Array {
    const desk = new AyDesk(AyCensus.rate), out = new Float32Array(Math.round(seconds * AyCensus.rate));
    desk.only = 'music';
    desk.heard({ play: { seed: at.seed, mood: at.mood }, air: { levels: Atmospheres.none, sky: 'open',
      light: at.light ?? 'day' } });
    desk.render(out);
    return out;
  }
  // A weather alone, as it comes to the stage, its thunder rolling at once where it is a storm.
  static air(layer: Layer, seconds = AyCensus.seconds): Float32Array {
    const desk = new AyDesk(AyCensus.rate), out = new Float32Array(Math.round(seconds * AyCensus.rate));
    desk.only = 'air';
    desk.heard({ air: layer.air });
    desk.weather.soon();
    desk.render(out);
    return out;
  }
  // The foley alone, as it comes to the stage: a place's bed, and moments sounded over it, each a second apart.
  static foley(at: { bed?: Bed; cues?: readonly Cue[] }, seconds = AyCensus.seconds): Float32Array {
    const desk = new AyDesk(AyCensus.rate), out = new Float32Array(Math.round(seconds * AyCensus.rate));
    desk.only = 'foley';
    desk.heard({ bed: at.bed ?? null });
    const second = AyCensus.rate, cues = at.cues ?? [];
    for (let s = 0; s * second < out.length; s++) {
      const cue = cues[s % Math.max(1, cues.length)];
      if (cue && s < cues.length * 2) { desk.heard({ cues: [{ cue, key: `${cue}:${s}` }] }); }
      desk.render(out.subarray(s * second, Math.min(out.length, (s + 1) * second)));
    }
    return out;
  }
  // Every bed, each with every moment sounded over it, alone and under a storm, at the most gain: the breaches.
  static foleyHeld(seconds: number): { breaches: string[]; pieces: number; beds: Record<string, number> } {
    const storm = AyCensus.layers().find(l => l.id === 'storm')!, air = AyCensus.air(storm, seconds);
    const out = { breaches: [] as string[], pieces: 0, beds: {} as Record<string, number> };
    for (const bed of [undefined, ...SoundCues.beds]) {
      const at = bed ? { bed } : {}, quiet = AyCensus.foley(at, seconds);
      const busy = AyCensus.foley({ ...at, cues: SoundCues.cues }, seconds);
      if (bed) { out.beds[bed] = AyMeasure.of(AyCensus.mix([quiet]), AyCensus.rate, false).rms; }
      for (const [id, parts] of [['alone', [quiet]], ['moments', [busy]], ['moments in a storm', [busy, air]]] as const) {
        const m = AyMeasure.of(AyCensus.mix([...parts]), AyCensus.rate, false);
        out.breaches.push(...AyCensus.breaches(`${bed ?? 'no bed'}, ${id}`, m, true));
        out.pieces++;
      }
    }
    return out;
  }
  // The parts through the output stage at the most gain.
  static mix(parts: Float32Array[], gain: number = AySafety.most): Float32Array {
    const out = new Float32Array(Math.max(...parts.map(p => p.length)));
    new AyStage(AyCensus.rate).run(parts, gain, out);
    return out;
  }
  // A measured piece's breaches of AySafety's bounds, by name: its harshness held to the music's bound, or with a
  // weather's hiss to the hiss's; a weather heard alone (a quiet place) is hiss and nothing else, its quiet the bound.
  static breaches(id: string, m: Measured, weathered: boolean | 'alone' = false): string[] {
    const over = (k: keyof Measured, most: number) => m[k] > most ? [`${id}: ${k} ${m[k].toFixed(4)} over ${most}`] : [];
    return [...over('peak', AySafety.peak - 1e-6), ...over('loudest', AySafety.rms), ...over('ultra', AySafety.ultra),
      ...over('jump', AySafety.jump), ...over('flutter', AySafety.flutter), ...over('swell', AySafety.swell),
      ...weathered === 'alone' ? [] : over('harsh', weathered ? AySafety.hiss : AySafety.harsh),
      ...over('onset', AySafety.onset)];
  }
  // Moods held to the bounds, each alone and under every weather and light (rendered seconds each), at the most gain:
  // the breaches, how many pieces, and each mood's music alone, its RMS.
  static hold(moods: readonly Mood[], seconds: number): { breaches: string[]; pieces: number; alone: number[] } {
    const layers = AyCensus.layers(), airs = new Map(layers.map(l => [l.id, AyCensus.air(l, seconds)]));
    const out = { breaches: [] as string[], pieces: 0, alone: [] as number[] };
    for (const mood of moods) {
      const music = new Map<string, Float32Array>();
      for (const layer of layers) {
        const light = layer.air?.light ?? 'day';
        if (!music.has(light)) { music.set(light, AyCensus.music({ seed: 'kyr', mood, light }, seconds)); }
        const m = AyMeasure.of(AyCensus.mix([music.get(light)!, airs.get(layer.id)!]), AyCensus.rate, false);
        if (layer.id === 'none') { out.alone.push(m.rms); }
        out.breaches.push(...AyCensus.breaches(`${mood} under ${layer.id}`, m, AyCensus.hissing(layer)));
        out.pieces++;
      }
    }
    return out;
  }
  // Whether a layer has a weather's noise in it (rain, wind or a storm).
  static hissing(layer: Layer): boolean {
    const l = layer.air?.levels;
    return !!l && l.rain + l.wind + l.storm > 0;
  }
  // The whole desk at once, music and weather together (the census's split held to it).
  static whole(at: { seed: string; mood: Mood }, layer: Layer, seconds = AyCensus.seconds): Float32Array {
    const desk = new AyDesk(AyCensus.rate), out = new Float32Array(Math.round(seconds * AyCensus.rate));
    desk.heard({ play: at, air: layer.air, gain: 1 });
    desk.weather.soon();
    desk.render(out);
    return out;
  }
}
