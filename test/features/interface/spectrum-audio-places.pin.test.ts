import { describe, expect, it } from 'bun:test';
import { AyCensus } from '../../support/ay-census';
import { AyMeasure } from '../../support/ay-measure';
import { AyComposer } from '../../../web/reader/spectrum/ay-composer';
import { AyTracker } from '../../../web/reader/spectrum/ay-tracker';
import { AySafety } from '../../../web/reader/spectrum/ay-safety';
import { AyCells } from '../../../web/reader/spectrum/ay-cells';
import { Moods } from '../../../src/presentation/moods';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's music by place (the owner,
// 29 November: "diegetic/procgen music tied to the region/level/environment and atmospheric effects"): every place's
// mood (the inn's fiddle, an empty hearth, the shrine's bell, a band's drum, the singing hall, the levels below by
// depth, a town, the woods, a marsh, a hold, the wild) held by the safety census to the same bounds as every other
// mood, alone and under every weather and light; the same seed and place the same piece, another place another; the
// diegetic voices where they belong; and the usual gain set from the census: the moods' level near listening at it,
// every piece within every ceiling at the most.
describe('Interface › The Spectrum\'s music by place', () => {
  it('holds every place\'s mood, alone and under every weather and light, to the bounds', () => {
    const held = AyCensus.hold(Moods.places, 5);
    expect(held.pieces).toBe(Moods.places.length * AyCensus.layers().length);
    expect(held.breaches).toEqual([]);
    // The usual gain: the places' music, at it, under the listening level (the census renders at the most): their
    // pieces are sparse plucks over a held bed and long silences (AyCells; the owner, 30 November, night: "mostly 'no
    // music'"), the band mustered's the dense one, near it.
    const db = (rms: number) => AyMeasure.db(rms * AySafety.usual / AySafety.most);
    Moods.places.forEach((mood, i) => {
      const at = db(held.alone[i]!);
      const quiet = at < AySafety.listening - 4 && at > AySafety.listening - 16;
      if (AyCells.sparse(mood)) { expect([mood, quiet]).toEqual([mood, true]); }
      else { expect([mood, Math.abs(at - AySafety.listening) < 3]).toEqual([mood, true]); }
    });
  });
  it('keeps the same piece for the same seed and place, another for another place, diegetic where it belongs', () => {
    const piece = (seed: string, mood: (typeof Moods.all)[number]) => JSON.stringify(AyComposer.compose(seed, mood));
    expect(piece('s0:t__town', 'town')).toBe(piece('s0:t__town', 'town'));
    expect(piece('s0:t__town', 'town')).not.toBe(piece('s0:t__oakhythe', 'town'));
    expect(piece('s0:t__a', 'deep1')).not.toBe(piece('s0:t__a', 'deep3'));
    const voices = (mood: (typeof Moods.all)[number]) => AyComposer.compose('kyr', mood).tracks.map(t => t.instrument);
    expect(voices('inn')).toContain('fiddle');
    expect(voices('shrine')).toContain('bell');
    expect(voices('muster')).toContain('drum');
    expect(voices('hall')[1]).toBe('choir');
    // Darker as it goes down: slower.
    const speed = (mood: (typeof Moods.all)[number]) => AyComposer.compose('kyr', mood).speed;
    expect(speed('deep3')).toBeGreaterThan(speed('deep1'));
    // No diegetic voice harsh: every one soft by the soft pin's measure (middle levels, swelling in).
    for (const name of ['fiddle', 'bell', 'drum']) {
      const inst = AyTracker.instruments[name]!;
      expect(Math.max(...inst.levels)).toBeLessThanOrEqual(11);
      expect(inst.levels[0]!).toBeLessThanOrEqual(6);
    }
  });
});
