import { describe, expect, it } from 'bun:test';
import { AyChip } from '../../../web/reader/spectrum/ay-chip';
import { AyTracker, type AySong } from '../../../web/reader/spectrum/ay-tracker';
import { AyComposer } from '../../../web/reader/spectrum/ay-composer';
import { Moods } from '../../../src/presentation/moods';
import music from '../../../data/generation/tables/music.json';
import { OpeningPages, type Settings } from '../../../src/creation/opening-pages';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's sound (the owner, 29
// November: "a tiny tracker and synthbox could really bring this together ... some bassline ... distorted bass and
// choir and flute and horns"; OR-2553): the AY-3-8912 emulated at 1.7734 MHz, its tone a square of 1,773,400 / (16·P);
// its noise a shift register stepped at the chip's own rate, the same each time it is run; its mixer's bits enabling
// at 0; its sixteen levels a measured curve, not a line; its one envelope stepping through its shapes as the data sheet
// draws them; and a tracker that writes its registers frame by frame. Sound is a setting of Options in the
// Spectrum's dress alone, off the first time.
class Ay {
  // A second of channel A alone, its period P, at its loudest, tone only.
  static second(period: number, rate = 48000): Float32Array {
    const chip = new AyChip(), out = new Float32Array(rate);
    chip.write(0, period & 255); chip.write(1, period >> 8); chip.write(7, 0b111110); chip.write(8, 15);
    chip.render(out, rate);
    return out;
  }
  static crossings(s: Float32Array): number {
    let n = 0;
    for (let i = 1; i < s.length; i++) { if (s[i - 1]! < 0 && s[i]! >= 0) { n++; } }
    return n;
  }
  // The envelope's levels step by step from its start, for a shape.
  static envelope(shape: number, steps: number): number[] {
    const chip = new AyChip(), out: number[] = [];
    chip.write(13, shape);
    for (let i = 0; i < steps; i++) { out.push(chip.envelope()); chip.envTick(); }
    return out;
  }
}

describe('Interface › The Spectrum\'s sound', () => {
  it('gives a period its frequency, 1,773,400 / (16·P), and sounds it', () => {
    expect(AyChip.frequency(252)).toBeCloseTo(439.83, 1);
    expect(AyChip.period(440)).toBe(252);
    expect(AyChip.period(10)).toBe(4095);
    for (const period of [252, 1008, 63]) {
      const heard = Ay.crossings(Ay.second(period));
      expect(Math.abs(heard - AyChip.frequency(period)) / AyChip.frequency(period)).toBeLessThan(0.01);
    }
  });
  it('steps the envelope through its shapes as the data sheet draws them', () => {
    const down = [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], up = [...down].reverse();
    // \___ (0 to 3, and 9): down once, then nothing.
    expect(Ay.envelope(0, 20)).toEqual([...down, 0, 0, 0, 0]);
    expect(Ay.envelope(9, 20)).toEqual([...down, 0, 0, 0, 0]);
    // /___ (4 to 7, and F): up once, then nothing.
    expect(Ay.envelope(4, 20)).toEqual([...up, 0, 0, 0, 0]);
    expect(Ay.envelope(15, 20)).toEqual([...up, 0, 0, 0, 0]);
    // \\\\ (8) and //// (C): again and again.
    expect(Ay.envelope(8, 32)).toEqual([...down, ...down]);
    expect(Ay.envelope(12, 32)).toEqual([...up, ...up]);
    // \/\/ (A) and /\/\ (E): turned about each time.
    expect(Ay.envelope(10, 32)).toEqual([...down, ...up]);
    expect(Ay.envelope(14, 32)).toEqual([...up, ...down]);
    // \¯¯¯ (B) and /¯¯¯ (D): once, then held high.
    expect(Ay.envelope(11, 20)).toEqual([...down, 15, 15, 15, 15]);
    expect(Ay.envelope(13, 20)).toEqual([...up, 15, 15, 15, 15]);
  });
  it('has sixteen levels on a measured curve, not a line, and its mixer enables at 0', () => {
    const l = AyChip.levels;
    expect(l).toHaveLength(16);
    expect([l[0], l[15]]).toEqual([0, 1]);
    expect(l.every((v, i) => i === 0 || v > l[i - 1]!)).toBe(true);
    // Each step about 1.5 dB at the top, far from a straight line's sixteenth.
    expect(l[14]! / l[15]!).toBeCloseTo(0.81, 2);
    expect(l[8]!).toBeLessThan(0.2);
    // Tone and noise both off: the channel stands at its level (how the 128's samples were played).
    const chip = new AyChip(), out = new Float32Array(4800);
    chip.write(7, 0b111111); chip.write(8, 15); chip.render(out, 48000);
    expect(chip.level(0)).toBe(1);
    chip.write(8, 16 | 0); chip.write(11, 1); chip.write(13, 13);
    expect(chip.level(0)).toBe(0);
  });
  it('steps its noise by its own register at the chip\'s rate, the same each time it is run', () => {
    // The noise alone on channel A, read at each step of the counters: when it changes.
    const run = (period: number) => {
      const chip = new AyChip(), out: number[] = [];
      chip.write(6, period); chip.write(7, 0b110111); chip.write(8, 15);
      for (let i = 0; i < 20000; i++) { chip.tick(); out.push(chip.level(0)); }
      return out;
    };
    expect(run(4)).toEqual(run(4));
    // It may change only once every 2·Pn steps (16·Pn clocks), so a longer period changes less often.
    const changes = (s: number[]) => s.reduce((n, v, i) => n + (i && v !== s[i - 1] ? 1 : 0), 0);
    expect(changes(run(31))).toBeLessThan(changes(run(1)) / 10);
    expect(changes(run(4))).toBeLessThanOrEqual(20000 / 8);
    expect(changes(run(4))).toBeGreaterThan(20000 / 8 / 4);
  });
  it('tracks a pattern into the chip\'s registers, frame by frame', () => {
    const song: AySong = { id: 'test', speed: 3, tracks: [{ instrument: 'buzz', notes: 'A1 - .' },
      { instrument: 'flute', notes: 'A4 - -' }, { instrument: 'horn', notes: '. . .' }] };
    const t = new AyTracker(song), a1 = AyChip.period(55), a4 = AyChip.period(440);
    // The first frame: A's period and B's, both tones on, A handed to the envelope at the bass's buzz (its period a
    // sixteenth of the tone's), the flute soft, and the envelope's shape written last, which begins it.
    expect(t.tick()).toEqual([[0, a1 & 255], [1, a1 >> 8], [2, a4 & 255], [3, a4 >> 8], [7, 0b111100], [8, 16],
      [9, 3], [10, 0], [11, Math.round(a1 / 16) & 255], [12, Math.round(a1 / 16) >> 8], [13, 8]]);
    // Then only what changed: the flute swelling in (softly: test/features/interface/spectrum-soft.pin).
    expect(t.tick()).toEqual([[9, 5]]);
    for (let i = 2; i < 6; i++) { t.tick(); }
    // The bass let go: its channel silent, its tone off; the envelope not begun again.
    const off = t.tick();
    expect(off).toContainEqual([8, 0]);
    expect(off.some(([r]) => r === 13)).toBe(false);
    expect(t.length).toBe(9);
  });
  // Drawn, never recorded (the owner, 29 November: "let's see how far we can go with procgen music before bloating the
  // startup any further!"): a piece from a seed and a mood, from the Deem tables by the mood.
  it('draws a piece from a seed and a mood: the same each time, another for another mood', () => {
    const writes = (seed: string, mood: (typeof Moods.all)[number]) => {
      const t = new AyTracker(AyComposer.compose(seed, mood));
      return Array.from({ length: 600 }, () => t.tick());
    };
    expect(writes('s0', 'title')).toEqual(writes('s0', 'title'));
    expect(writes('s0', 'title')).not.toEqual(writes('s0', 'fight'));
    expect(writes('s0', 'dark')).not.toEqual(writes('s1', 'dark'));
    for (const mood of Moods.all) {
      const song = AyComposer.compose('kyr', mood);
      // Four sections of eight bars, of twelve rows (triple time) or sixteen (a fight's), every track as long.
      const lengths = song.tracks.map(tr => tr.notes.split(' ').length);
      expect([96, 128].map(n => n * AyComposer.form.length)).toContain(lengths[0]!);
      expect(lengths).toEqual([lengths[0]!, lengths[0]!, lengths[0]!]);
      const notes = song.tracks.flatMap(tr => tr.notes.split(' '));
      expect(notes.every(n => /^[.-]$/.test(n) || AyTracker.midi(n) !== undefined)).toBe(true);
    }
    // Every table a Deem table by the mood, a group for every mood.
    type Table = { discriminator: string; groups: Record<string, string[]> };
    for (const table of Object.values(music as Record<string, Table>)) {
      expect(table.discriminator).toBe('mood');
      expect(Object.keys(table.groups).sort()).toEqual([...Moods.all].sort());
    }
  });
  it('takes the moment\'s mood from the engine: the pages before play, a fight and its release, and the place', () => {
    expect([Moods.page('title'), Moods.page('creation'), Moods.page('opening')]).toEqual(['title', 'creation', 'dark']);
    type At = { name?: string; combat?: object; people?: object[]; path?: object[]; depth?: number; terrain?: string };
    const frame = (at: At = {}) => ({ ...at.combat ? { combat: at.combat } : {}, ...at.terrain ? { atmosphere:
      { terrain: at.terrain } } : {}, screen: { place: { id: 'p', name: at.name ?? 'The landing', kind: 'room',
      ...at.depth ? { underground: true, depth: at.depth } : {} }, path: at.path ?? [], people: at.people ?? [],
      party: [] } }) as unknown as Parameters<typeof Moods.frame>[0];
    expect(Moods.frame(frame({ combat: { outcome: null } }))).toBe('fight');
    expect(Moods.frame(frame({ combat: { outcome: 'won' } }))).toBe('release');
    // Music by place (the owner, 29 November): diegetic where it can be, by depth below, by the region's terrain.
    const host = { id: 'h', kind: 'person', name: 'Ama', acts: [] }, band = { id: 'g', kind: 'creature', name: 'goblins',
      many: true, acts: [] }, town = { id: 't', kind: 'settlement', name: 'Oakhythe' };
    expect(Moods.frame(frame({ name: 'The Bell inn', people: [host] }))).toBe('inn');
    expect(Moods.frame(frame({ name: 'The Bell inn' }))).toBe('hearth');
    expect(Moods.frame(frame({ name: 'The shrine of Lugh' }))).toBe('shrine');
    expect(Moods.frame(frame({ depth: 1, people: [band] }))).toBe('muster');
    expect([1, 2, 3, 5].map(depth => Moods.frame(frame({ depth })))).toEqual(['deep1', 'deep2', 'deep3', 'deep3']);
    expect(Moods.frame(frame({ path: [town] }))).toBe('town');
    expect(['forest', 'marsh', 'mountain', 'plains'].map(terrain => Moods.frame(frame({ terrain }))))
      .toEqual(['woods', 'marsh', 'hold', 'wild']);
  });
  it('is a setting of Options in the Spectrum\'s dress alone, off the first time', () => {
    const painted: Settings = { size: 'usual', rolls: 'shown', render: 'painted' };
    // The music (its sound apart, on the first time: spectrum-foley.pin).
    expect(OpeningPages.options(painted, { at: 'dice' }).rows.some(r => OpeningPages.setting(r)?.key === 'music')).toBe(false);
    const row = OpeningPages.options({ ...painted, render: 'spectrum' }, { at: 'dice' }).rows.find(r => OpeningPages.setting(r)?.key === 'music')!;
    expect(row).toMatchObject({ id: 'option:music:on', label: 'Music', aside: 'Off' });
  });
});
