import { describe, expect, it } from 'bun:test';
import { AyCells } from '../../../web/reader/spectrum/ay-cells';
import { AyDesk } from '../../../web/reader/spectrum/ay-desk';
import { AyVerb } from '../../../web/reader/spectrum/ay-verb';
import { AyCensus } from '../../support/ay-census';
import { AyMeasure } from '../../support/ay-measure';
import { SoundCues } from '../../../src/presentation/sound-cues';
import { Moods } from '../../../src/presentation/moods';
import type { Frame } from '../../../src/creation/protocol';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The places' music, made not miserable
// (the owner, 30 November, night: "mostly 'no music' ... a slow ambient composition, a few plucks, important lines
// triggered by scenes ... softened instruments with a little verb and haze ... crossfades are often jagged"): a
// place's piece is sparse plucked cells over a held bed and long silences (AyCells); one place's piece gives way to
// another's only at its phrase's end, slowly, a fight at once; a scene's line (an arrival, a find, a fight won) sounds
// once over the bed; a touch of verb on the music alone; and the fight keeps its own piece.
const second = AyCensus.rate;
describe('Interface › The places\' music, made not miserable', () => {
  it('makes a place\'s piece of a few plucks over a held bed, half of it silence, the fight its own', () => {
    for (const mood of Moods.places.filter(m => AyCells.sparse(m))) {
      const song = AyCells.compose('s0:t__town', mood), rows = song.tracks[1].notes.split(' ').length;
      const minutes = rows * song.speed / 50 / 60, plucks = AyCells.struck(song.tracks[1]);
      expect([mood, plucks / minutes <= 20, plucks > 0]).toEqual([mood, true, true]);
      // Every second phrase or so is silence: no pluck and no bed.
      const phrase = song.phrase!, quiet = Array.from({ length: rows / phrase }, (_, p) => song.tracks
        .slice(1).every(t => !t.notes.split(' ').slice(p * phrase, (p + 1) * phrase).some(n => /^[A-G]/.test(n))));
      expect([mood, quiet.filter(Boolean).length >= quiet.length / 2]).toEqual([mood, true]);
    }
    // The same seed and place the same piece; another place another.
    expect(JSON.stringify(AyCells.compose('a', 'town'))).toBe(JSON.stringify(AyCells.compose('a', 'town')));
    expect(JSON.stringify(AyCells.compose('a', 'town'))).not.toBe(JSON.stringify(AyCells.compose('b', 'town')));
    expect(['fight', 'release', 'muster', 'title'].some(m => AyCells.sparse(m as never))).toBe(false);
  });
  it('gives way from one place\'s piece to another\'s at its phrase\'s end, slowly; a fight at once', () => {
    const desk = new AyDesk(AyCensus.rate), out = new Float32Array(second);
    desk.heard({ play: { seed: 's0:a', mood: 'town' } });
    desk.render(out);
    desk.heard({ play: { seed: 's0:b', mood: 'woods' } });
    const [town, woods] = desk.voicing;
    expect(woods!.wait).toBeGreaterThan(0);
    expect(woods!.wait).toBeLessThanOrEqual(AyDesk.waits);
    expect(town!.leave).toBe(woods!.wait);
    expect(town!.to).toBe(1);
    // A fight comes in at once, the place's piece let go.
    desk.heard({ play: { seed: 's0:b', mood: 'fight' } });
    const v = desk.voicing;
    expect(v.find(x => x.id.startsWith('fight'))!.wait).toBe(0);
    expect(v.filter(x => !x.id.startsWith('fight')).every(x => x.to === 0)).toBe(true);
  });
  it('sounds a scene\'s line once over the bed, never without a place\'s piece', () => {
    const desk = new AyDesk(AyCensus.rate);
    desk.heard({ line: { kind: 'arrival', key: 'a:1' } });
    expect(desk.voicing.some(v => v.once)).toBe(false);
    desk.heard({ play: { seed: 's0:a', mood: 'town' } });
    desk.heard({ line: { kind: 'find', key: 'f:1' } });
    desk.heard({ line: { kind: 'find', key: 'f:1' } });
    expect(desk.voicing.filter(v => v.once)).toHaveLength(1);
    for (const kind of AyCells.lines) {
      const m = AyMeasure.of(AyCensus.mix([(() => {
        const d = new AyDesk(AyCensus.rate), o = new Float32Array(4 * second);
        d.only = 'music'; d.heard({ play: { seed: 'kyr', mood: 'town' } }); d.heard({ line: { kind, key: kind } }); d.render(o);
        return o;
      })()]), AyCensus.rate, false);
      expect([kind, AyCensus.breaches(kind, m)]).toEqual([kind, []]);
    }
    // The engine's reading of the frame asks it: a fight won, a find, an arrival.
    const f = (o: { where: string; coin: number; won?: boolean }) => ({ screen: { elapsed: 1, place: { id: o.where },
      purse: { coin: o.coin } }, atmosphere: { where: o.where }, ...o.won ? { combat: { turn: 2, outcome: 'fighters',
      foes: [{ down: true }], allies: [{ down: false }], exchanges: [] } } : {} }) as unknown as Frame;
    expect(SoundCues.line(f({ where: 'a', coin: 1 }), f({ where: 'b', coin: 1 }))?.kind).toBe('arrival');
    expect(SoundCues.line(f({ where: 'a', coin: 1 }), f({ where: 'a', coin: 5 }))?.kind).toBe('find');
    expect(SoundCues.line(f({ where: 'a', coin: 1 }), f({ where: 'a', coin: 1, won: true }))?.kind).toBe('won');
    expect(SoundCues.line(undefined, f({ where: 'b', coin: 1 }))).toBeUndefined();
  });
  it('rings a touch of verb under the music, darkened, and never past the bounds', () => {
    const verb = new AyVerb(AyCensus.rate), io = new Float32Array(second);
    io[0] = 0.5;
    verb.run(io);
    const tail = io.slice(Math.round(0.05 * second)).reduce((n, x) => n + x * x, 0);
    expect(tail).toBeGreaterThan(0);
    expect(Math.max(...io.slice(1).map(Math.abs))).toBeLessThan(0.5 * AyVerb.wet);
  });
});
