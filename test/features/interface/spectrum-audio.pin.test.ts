import { describe, expect, it } from 'bun:test';
import { AyChip } from '../../../web/reader/spectrum/ay-chip';
import { AyDesk } from '../../../web/reader/spectrum/ay-desk';
import { AySafety } from '../../../web/reader/spectrum/ay-safety';
import { AyTracker } from '../../../web/reader/spectrum/ay-tracker';
import { AyComposer } from '../../../web/reader/spectrum/ay-composer';
import { AyCensus } from '../../support/ay-census';
import { AyMeasure } from '../../support/ay-measure';
import { Atmospheres } from '../../../src/presentation/atmosphere';
import { Moods } from '../../../src/presentation/moods';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's sound is safe to hear (the
// owner, 29 November, night: "validation that nothing in our custom engine produces anything too loud or fast for human
// hearing etc"): every mood rendered headless, alone and under every weather and light the engine hints (AyCensus:
// rain, a storm with its thunder, fog, snow, wind, night, a storm by night, rain and a storm heard under a roof, pitch
// dark under the ground), through the desk's own output stage, and each held to AySafety's bounds: the peak and the
// loudest second's RMS under their ceilings with the master gain capped; no tone above 5 kHz, the noise no faster than
// 14 kHz, and little energy above 12 kHz; no sample leaping from the last, a volume eased over a millisecond and a
// half; no swell of 6 dB more often than thirteen times a second; no level rising faster than the bound in any 300 ms,
// the thunder's and a storm coming in included; little energy above 4 kHz (the owner: "a bit harsh and painful") and no
// attack steeper than the bound. The places' moods are held in spectrum-audio-places.pin. A piece that breaks a bound
// fails it, by name.
class Census {
  static readonly seconds = 5;
}

describe('Interface › The Spectrum\'s sound is safe to hear', () => {
  it('holds every mood but the places\', alone and under every weather and light, to the bounds', () => {
    const moods = Moods.all.filter(m => !Moods.places.includes(m)), held = AyCensus.hold(moods, Census.seconds);
    expect(held.pieces).toBe(moods.length * AyCensus.layers().length);
    expect(held.breaches).toEqual([]);
  });
  it('holds another seed\'s pieces to them too, alone and in a storm', () => {
    const storm = AyCensus.layers().find(l => l.id === 'storm')!, air = AyCensus.air(storm, Census.seconds);
    const breaches = Moods.all.flatMap(mood => {
      const music = AyCensus.music({ seed: 's1', mood }, Census.seconds);
      return [...AyCensus.breaches(`${mood} of s1`, AyMeasure.of(AyCensus.mix([music]), AyCensus.rate, false)),
        ...AyCensus.breaches(`${mood} of s1 in a storm`, AyMeasure.of(AyCensus.mix([music, air]), AyCensus.rate, false),
          true)];
    });
    expect(breaches).toEqual([]);
  });
  it('sums the music and the weather as the whole desk does (the census hears what is heard)', () => {
    const storm = AyCensus.layers().find(l => l.id === 'storm-night')!, at = { seed: 'kyr', mood: 'fight' as const };
    const whole = AyCensus.whole(at, storm, 2);
    const split = AyCensus.mix([AyCensus.music({ ...at, light: 'night' }, 2), AyCensus.air(storm, 2)]);
    expect(Math.max(...whole.map((v, i) => Math.abs(v - split[i]!)))).toBeLessThan(1e-6);
  });
  it('caps the master gain, whatever is asked', () => {
    const loud = new AyDesk(AyCensus.rate), out = new Float32Array(AyCensus.rate);
    loud.heard({ play: { seed: 'kyr', mood: 'fight' }, gain: 40 });
    loud.render(out);
    const capped = AyCensus.whole({ seed: 'kyr', mood: 'fight' }, { id: 'none', air: null }, 1);
    expect(Math.max(...out.map(Math.abs))).toBeLessThanOrEqual(AySafety.peak);
    expect(Math.max(...out.map((v, i) => Math.abs(v - capped[i]!)))).toBeLessThan(1e-6);
  });
  it('floors the tone and the noise, and slows a tremolo, whatever is written', () => {
    const chip = new AyChip();
    chip.write(0, 3); chip.write(1, 0); chip.write(7, 0b110110); chip.write(6, 1); chip.write(8, 15);
    expect(AySafety.guard(chip)).toBe(2);
    expect(AyChip.frequency(chip.regs[0]! | (chip.regs[1]! << 8))).toBeLessThanOrEqual(AySafety.highest);
    expect(AyChip.clock / (16 * chip.regs[6]!)).toBeLessThanOrEqual(AySafety.noise);
    // An envelope cycling ten times a second on a channel is a tremolo: slowed to two.
    const e = Math.round(AyChip.clock / (256 * 10));
    chip.write(9, 16); chip.write(11, e & 255); chip.write(12, e >> 8); chip.write(13, 8);
    AySafety.guard(chip);
    expect(AyChip.clock / (256 * (chip.regs[11]! | (chip.regs[12]! << 8)))).toBeLessThanOrEqual(AySafety.slowest);
    // The tables' own pieces never needed it.
    const desk = new AyDesk(AyCensus.rate);
    for (const mood of Moods.all) { desk.heard({ play: { seed: 'kyr', mood } }); desk.render(new Float32Array(9600)); }
    expect(desk.guarded).toBe(0);
  });
  it('eases a volume written over a millisecond and a half, never a step', () => {
    // A tone of 4.8 kHz begun at its loudest: its swing over each half millisecond, until it has come to its own.
    const chip = new AyChip(), rate = 48000, out = new Float32Array(rate / 50);
    chip.write(0, AySafety.tone); chip.write(7, 0b111110); chip.write(8, 0); chip.render(out, rate);
    chip.write(8, 15); chip.render(out, rate);
    const swing = Array.from({ length: 40 }, (_, i) => {
      const w = out.subarray(i * 24, i * 24 + 24);
      return Math.max(...w) - Math.min(...w);
    });
    const full = swing[39]!, reached = swing.findIndex(v => v >= 0.95 * full) * 0.5;
    expect(reached).toBeGreaterThanOrEqual(3);
    expect(reached).toBeLessThan(10);
    expect(swing[0]!).toBeLessThan(0.5 * full);
  });
  it('cross-fades one mood into the next, never cut', () => {
    const desk = new AyDesk(AyCensus.rate), before = new Float32Array(AyCensus.rate), after = new Float32Array(4800);
    desk.heard({ play: { seed: 'kyr', mood: 'inn' }, gain: 0.5 }); desk.render(before);
    desk.heard({ play: { seed: 'kyr', mood: 'dark' } }); desk.render(after);
    const rms = (s: Float32Array) => Math.sqrt(AyMeasure.energy(s) / s.length);
    expect(rms(after)).toBeGreaterThan(0.5 * rms(before.subarray(before.length - 4800)));
  });
  it('lets a storm come in over minutes, its thunder rolling, and never swells too fast', () => {
    const desk = new AyDesk(AyCensus.rate), out = new Float32Array(45 * AyCensus.rate);
    desk.heard({ air: { levels: Atmospheres.none, sky: 'open', light: 'day' }, gain: 0.5 });
    desk.render(out.subarray(0, AyCensus.rate));
    desk.heard({ air: AyCensus.layers().find(l => l.id === 'storm')!.air! });
    desk.render(out.subarray(AyCensus.rate));
    const l = AyMeasure.levels(out, AyCensus.rate, { window: 1, hop: 1 });
    expect(l[10]!).toBeGreaterThan(l[2]!);
    expect(l[42]!).toBeGreaterThan(l[10]!);
    expect(desk.weather.levels.storm).toBeLessThan(1);
    expect(AyCensus.breaches('a storm coming in', AyMeasure.of(out, AyCensus.rate), 'alone')).toEqual([]);
  });
  it('thins the music by night and fills it again by day, over seconds', () => {
    const t = new AyTracker(AyComposer.compose('kyr', 'rest')), regs = new Uint8Array(16), third = () => {
      for (const [r, v] of t.tick()) { regs[r] = v; }
      return regs[10]!;
    };
    for (let i = 0; i < 100; i++) { third(); }
    t.thin = 1;
    const heard: number[] = [];
    for (let i = 0; i < 400; i++) { heard.push(third()); }
    // The choir's chord let go over four seconds, then silent.
    expect(heard.slice(300).every(v => v <= 0)).toBe(true);
    expect(heard.slice(0, 50).some(v => v > 0)).toBe(true);
  });
});
