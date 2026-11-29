// The Spectrum's sound rendered to WAV for listening, with its measures (the owner, 29 November, night: "The audio
// should go through several revisions, and validation that nothing in our custom engine produces anything too loud or
// fast for human hearing"): every mood alone, every weather of the census (test/support/ay-census) over the wild and
// alone, and long pieces (a storm coming in over two minutes, night falling, the moods crossed, and a tour: the title,
// the town, the woods, the barrow's three levels, the wild by night and in a storm), all at the usual gain, as heard;
// each a 16-bit mono WAV at 48 kHz, and a table of its measures against AySafety's bounds (measures.md, measures.json),
// so that a revision of the tables is heard and measured alike.
//   bun scripts/spectrum-audio.ts [--out dir] [--seed s] [--seconds n]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { AyCensus, type Layer } from '../test/support/ay-census';
import { AyMeasure, type Measured } from '../test/support/ay-measure';
import { AyDesk } from '../web/reader/spectrum/ay-desk';
import { AySafety } from '../web/reader/spectrum/ay-safety';
import { Atmospheres } from '../src/presentation/atmosphere';
import { Moods, type Mood } from '../src/presentation/moods';

interface Row { id: string; m: Measured }
class SpectrumAudio {
  static main(args: string[]) {
    const out = resolve(SpectrumAudio.opt(args, '--out', 'spectrum-audio')), seed = SpectrumAudio.opt(args, '--seed', 'kyr');
    const seconds = Number(SpectrumAudio.opt(args, '--seconds', '12'));
    mkdirSync(out, { recursive: true });
    const rows: Row[] = [], layers = AyCensus.layers();
    const airs = new Map(layers.map(l => [l.id, AyCensus.air(l, seconds)]));
    // Every mood alone, at the usual gain (as heard); every weather and light over the wild, and alone.
    for (const mood of Moods.all) {
      rows.push(SpectrumAudio.kept(out, `${mood}`, AyCensus.mix([AyCensus.music({ seed, mood }, seconds)], AySafety.usual)));
    }
    for (const layer of layers.filter(l => l.air)) {
      const music = AyCensus.music({ seed, mood: 'wild', light: layer.air!.light }, seconds);
      rows.push(SpectrumAudio.kept(out, `wild-${layer.id}`, AyCensus.mix([music, airs.get(layer.id)!], AySafety.usual)));
      rows.push(SpectrumAudio.kept(out, `quiet-${layer.id}`, AyCensus.mix([airs.get(layer.id)!], AySafety.usual)));
    }
    rows.push(SpectrumAudio.kept(out, 'long-storm-coming-in', SpectrumAudio.storm(150)));
    rows.push(SpectrumAudio.kept(out, 'long-night-falling', SpectrumAudio.night('wild', seed, 60)));
    rows.push(SpectrumAudio.kept(out, 'long-moods-crossed', SpectrumAudio.crossed(seed, 60)));
    rows.push(SpectrumAudio.kept(out, 'tour', SpectrumAudio.tour(seed)));
    writeFileSync(join(out, 'measures.json'), JSON.stringify(rows, null, 1));
    writeFileSync(join(out, 'measures.md'), SpectrumAudio.table(rows));
    console.log(SpectrumAudio.summary(rows));
  }
  static opt(args: string[], k: string, d: string): string {
    const i = args.indexOf(k);
    return i >= 0 && args[i + 1] ? args[i + 1]! : d;
  }
  // A sky's ask: its light, its weather, and whether it is under the ground.
  static sky(light: 'day' | 'night' | 'pitch', weather: 'clear' | 'storm' = 'clear', sky: 'open' | 'under' = 'open') {
    return { levels: Atmospheres.levels({ weather, wind: weather === 'storm', light, sky, words: [] }), sky, light };
  }
  static kept(out: string, id: string, s: Float32Array): Row {
    writeFileSync(join(out, `${id}.wav`), SpectrumAudio.wav(s, AyCensus.rate));
    return { id, m: AyMeasure.of(s, AyCensus.rate) };
  }
  // A clear day turning to a storm over the open: the hint changed once, the desk easing in the rain, the wind and the
  // thunder at the engine's rates, over a quiet place (no music).
  static storm(seconds: number): Float32Array {
    const desk = new AyDesk(AyCensus.rate), out = new Float32Array(seconds * AyCensus.rate);
    const clear = { levels: Atmospheres.none, sky: 'open' as const, light: 'day' as const };
    desk.heard({ air: clear, gain: AySafety.usual });
    desk.render(out.subarray(0, 5 * AyCensus.rate));
    const storm = AyCensus.layers().find(l => l.id === 'storm')!.air!;
    desk.heard({ air: storm });
    desk.render(out.subarray(5 * AyCensus.rate));
    return out;
  }
  // A mood by day, then the night falling on it (the music thinned), then pitch dark.
  static night(mood: Mood, seed: string, seconds: number): Float32Array {
    const desk = new AyDesk(AyCensus.rate), out = new Float32Array(seconds * AyCensus.rate);
    const third = (seconds / 3) * AyCensus.rate;
    desk.heard({ play: { seed, mood }, air: SpectrumAudio.sky('day'), gain: AySafety.usual });
    desk.render(out.subarray(0, third));
    desk.heard({ air: SpectrumAudio.sky('night') }); desk.render(out.subarray(third, 2 * third));
    desk.heard({ air: SpectrumAudio.sky('pitch') }); desk.render(out.subarray(2 * third));
    return out;
  }
  // Moods one after another, each cross-faded into the next: the title, creation, the dark, a fight, its release, the
  // inn, a rest.
  static crossed(seed: string, seconds: number): Float32Array {
    const desk = new AyDesk(AyCensus.rate), out = new Float32Array(seconds * AyCensus.rate);
    const each = Math.floor(out.length / Moods.all.length);
    Moods.all.forEach((mood, i) => {
      desk.heard({ play: { seed, mood }, ...i ? {} : { gain: AySafety.usual } });
      desk.render(out.subarray(i * each, i === Moods.all.length - 1 ? out.length : (i + 1) * each));
    });
    return out;
  }
  // A short tour, as a life might hear it (the owner's next revision to judge): the title, the town, the woods, the
  // barrow's first level, its second and third, the wild as night falls, and a storm coming in over it; each place
  // cross-faded into the next as the desk does, about a quarter of a minute each.
  static tour(seed: string): Float32Array {
    const rate = AyCensus.rate, desk = new AyDesk(rate), each = 16 * rate, out = new Float32Array(8 * each);
    const air = SpectrumAudio.sky;
    const legs: [string, Mood, ReturnType<typeof air>][] = [['kyr', 'title', air('day')],
      [`${seed}:town`, 'town', air('day')], [`${seed}:woods`, 'woods', air('day')],
      [`${seed}:barrow`, 'deep1', air('day', 'clear', 'under')], [`${seed}:barrow2`, 'deep2', air('day', 'clear', 'under')],
      [`${seed}:barrow3`, 'deep3', air('day', 'clear', 'under')], [`${seed}:wild`, 'wild', air('night')],
      [`${seed}:wild`, 'wild', air('night', 'storm')]];
    legs.forEach(([at, mood, sky], i) => {
      desk.heard({ play: { seed: at, mood }, air: sky, ...i ? {} : { gain: AySafety.usual } });
      desk.render(out.subarray(i * each, (i + 1) * each));
    });
    return out;
  }
  static wav(s: Float32Array, rate: number): Buffer {
    const data = Buffer.alloc(s.length * 2), head = Buffer.alloc(44);
    for (let i = 0; i < s.length; i++) {
      data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s[i]!)) * 32767), i * 2);
    }
    head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVE', 8); head.write('fmt ', 12);
    head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22); head.writeUInt32LE(rate, 24);
    head.writeUInt32LE(rate * 2, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36);
    head.writeUInt32LE(data.length, 40);
    return Buffer.concat([head, data]);
  }
  static table(rows: Row[]): string {
    return [`Bounds: peak ≤ ${AySafety.peak} (${SpectrumAudio.db(AySafety.peak)} dBFS); loudest second's RMS ≤ ${AySafety.rms} `
      + `(${SpectrumAudio.db(AySafety.rms)} dBFS); above 12 kHz ≤ ${AySafety.ultra * 100}%; jump ≤ ${AySafety.jump}; `
      + `flutter ≤ ${AySafety.flutter}/s; swell ≤ ${AySafety.swell} per 300 ms.`, '',
    '| piece | peak | loudest RMS (dBFS) | RMS (dBFS) | >12 kHz | jump | flutter /s | swell | <150 Hz | >3 kHz | >4 kHz | onset |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...rows.map(({ id, m }) => `| ${id} | ${m.peak.toFixed(3)} | ${SpectrumAudio.db(m.loudest)} | ${SpectrumAudio.db(m.rms)} | ${(m.ultra * 100).toFixed(3)}% `
      + `| ${m.jump.toFixed(3)} | ${m.flutter} | ${m.swell.toFixed(3)} | ${(m.low * 100).toFixed(1)}% | ${(m.high * 100).toFixed(1)}% `
      + `| ${(m.harsh * 100).toFixed(2)}% | ${m.onset.toFixed(3)} |`)].join('\n');
  }
  static db(v: number): string { return AyMeasure.db(v).toFixed(1); }
  static most(rows: Row[], k: keyof Measured): Row { return rows.reduce((a, r) => r.m[k] > a.m[k] ? r : a); }
  static summary(rows: Row[]): string {
    const music = rows.filter(r => (Moods.all as readonly string[]).includes(r.id));
    return [`${rows.length} pieces`, ...(['peak', 'loudest', 'ultra', 'jump', 'flutter', 'swell', 'harsh', 'onset'] as const).map(k =>
      `${k}: ${SpectrumAudio.most(rows, k).m[k].toFixed(4)} (${SpectrumAudio.most(rows, k).id})`),
    'moods alone (RMS dBFS, <150 Hz, >3 kHz):', ...music.map(r => `  ${r.id}: ${AyMeasure.db(r.m.rms).toFixed(1)}`
      + ` ${(r.m.low * 100).toFixed(1)}% ${(r.m.high * 100).toFixed(1)}%`)].join('\n');
  }
}
SpectrumAudio.main(process.argv.slice(2));
export type { Layer };
