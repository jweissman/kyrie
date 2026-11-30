import { describe, expect, it } from 'bun:test';
import { AyChip } from '../../../web/reader/spectrum/ay-chip';
import { AyTracker } from '../../../web/reader/spectrum/ay-tracker';
import { AyComposer } from '../../../web/reader/spectrum/ay-composer';
import { AyMeasure, type Measured } from '../../support/ay-measure';
import { Moods, type Mood } from '../../../src/presentation/moods';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's sound is soft (the owner,
// 29 November, having put on headphones for it: "The soundtrack is a bit harsh and painful -- I wonder if it could be
// softer, more sombre -- lilting"): every mood rendered as the worklet sounds it, at the whole gain (the most it is
// ever given), and held to bounds: little energy above 4 kHz (harsh), no attack steeper than a bound (the level over
// 10 ms rising from one window to the next), the peak and the loudness under their ceilings; and the voices so made:
// every voice but a fight's buzz in the chip's middle levels (no higher than 11) and swelling in over frames, no tune
// above E5, the bass a round soft square but in a fight, most moods in triple time.
class Soft {
  static readonly seconds = 10;
  // The bounds, at the whole gain.
  static readonly harsh = 0.01;
  static readonly onset = 0.15;
  static readonly peak = 0.9;
  static readonly rms = 0.1;
  static render(mood: Mood, seed = 'kyr'): { samples: Float32Array; writes: [number, number][][] } {
    const rate = 48000, chip = new AyChip(), t = new AyTracker(AyComposer.compose(seed, mood));
    const samples = new Float32Array(rate * Soft.seconds), per = rate / 50, writes: [number, number][][] = [];
    for (let f = 0; f < Soft.seconds * 50; f++) {
      if (t.done) { t.rewind(); }
      const w = t.tick();
      writes.push(w);
      for (const [r, v] of w) { chip.write(r, v); }
      chip.render(samples.subarray(f * per, (f + 1) * per), rate, AyComposer.level(mood));
    }
    return { samples, writes };
  }
  static breaches(id: string, m: Measured): string[] {
    const over = (k: keyof Measured, most: number) => m[k] > most ? [`${id}: ${k} ${m[k].toFixed(4)} over ${most}`] : [];
    return [...over('harsh', Soft.harsh), ...over('onset', Soft.onset), ...over('peak', Soft.peak), ...over('rms', Soft.rms)];
  }
}

describe('Interface › The Spectrum\'s sound is soft', () => {
  it('holds every mood, of two seeds, to the bounds of harshness, attack, peak and loudness', () => {
    const breaches = Moods.all.flatMap(mood => ['kyr', 's1'].flatMap(seed =>
      Soft.breaches(`${mood} of ${seed}`, AyMeasure.of(Soft.render(mood, seed).samples, 48000, false))));
    expect(breaches).toEqual([]);
  });
  it('makes its voices soft: middle levels, swelling in, no tune above E5, a round bass but in a fight', () => {
    for (const [name, inst] of Object.entries(AyTracker.instruments)) {
      if (inst.buzz !== undefined) { continue; }
      expect({ name, most: Math.max(...inst.levels) <= 11, swells: inst.levels[0]! <= 6 })
        .toEqual({ name, most: true, swells: true });
      // A vibrato slow (a second or more round), never a flutter.
      if (inst.vibrato) { expect(inst.vibrato.every).toBeGreaterThanOrEqual(50); }
    }
    for (const mood of Moods.all) {
      const song = AyComposer.compose('kyr', mood);
      expect(song.tracks[0].instrument).toBe(mood === 'fight' ? 'buzz' : 'round');
      const tune = song.tracks[1].notes.split(' ').filter(n => /\d$/.test(n)).map(n => AyComposer.midi(n));
      expect(Math.max(...tune)).toBeLessThanOrEqual(AyComposer.highest);
    }
  });
  it('lilts: most moods in triple time, the tune breathing between phrases', () => {
    const triple = Moods.all.filter(m => AyComposer.compose('kyr', m).tracks[0].notes.split(' ').length === 8 * 12 * AyComposer.form.length);
    expect(triple.length).toBeGreaterThanOrEqual(5);
    const title = AyComposer.compose('kyr', 'title').tracks[1].notes.split(' ');
    // Every second bar's last quarter a rest.
    expect(title.slice(12 + 9, 24)).toEqual(['.', '-', '-']);
  });
  it('rounds the squares: a square of 2 kHz keeps little of its overtones above 5 kHz', () => {
    const chip = new AyChip(), out = new Float32Array(9600), period = AyChip.period(2000);
    chip.write(0, period & 255); chip.write(1, period >> 8); chip.write(7, 0b111110); chip.write(8, 15);
    chip.render(out, 48000);
    const tail = out.subarray(4800), high = AyMeasure.energy(AyMeasure.filtered(tail, 48000, 5000, 'high'));
    // A bare square keeps about a fifth of its energy above its second harmonic.
    expect(high / AyMeasure.energy(tail)).toBeLessThan(0.08);
  });
});
