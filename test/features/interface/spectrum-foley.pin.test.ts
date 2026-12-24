import { describe, expect, it } from 'bun:test';
import { AyCensus } from '../../support/ay-census';
import { AyMeasure } from '../../support/ay-measure';
import { AySafety } from '../../../web/reader/spectrum/ay-safety';
import { AyFoley } from '../../../web/reader/spectrum/ay-foley';
import { ZxSound } from '../../../web/reader/spectrum/zx-sound';
import { SoundCues } from '../../../src/presentation/sound-cues';
import { Moods } from '../../../src/presentation/moods';
import { OpeningPages, type Settings } from '../../../src/creation/opening-pages';
import type { Frame } from '../../../src/creation/protocol';
import type { ReaderApp } from '../../../web/reader/reader-app';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › The Spectrum's sound apart from its music
// (the owner, 1 December: "a sound bed, sound effects and attack sounds even with 'music' off, so the toggles are
// separate"): Options' Music (off the first time) and Sound (on); with the music off the player still hears the place's
// bed (a fire, a street, stone, water, leaves, the open's air), a door, steps, coin and a page, and a fight's blow,
// hurt, fall and miss, each the engine's reading of a frame against the one before (SoundCues), never its words; all
// of it held to the same safety bounds as the music (AySafety), and quiet: mostly heard as no music at all.
class Frames {
  static made(over: { place?: string; sky?: 'open' | 'roofed'; coin?: number; elapsed?: number;
    combat?: Partial<NonNullable<Frame['combat']>> } = {}): Frame {
    return { screen: { elapsed: over.elapsed ?? 0, place: { id: over.place ?? 'green', name: 'the green' },
      purse: { coin: over.coin ?? 10, rations: 0, other: [] }, party: [], people: [], path: [] },
      atmosphere: { weather: 'clear', wind: false, light: 'day', sky: over.sky ?? 'open', words: [] },
      ...over.combat ? { combat: { turn: 1, exchanges: [], allies: [{ id: 'wenna' }], ...over.combat } } : {},
    } as unknown as Frame;
  }
  static app(options: Partial<Settings>, frame?: Frame): ReaderApp {
    return { state: { phase: frame ? 'play' : 'title', options: { size: 'usual', rolls: 'shown', render: 'spectrum',
      ...options }, ...frame ? { frame, seed: 's0' } : {} }, props: { query: new URLSearchParams() } } as unknown as ReaderApp;
  }
}

describe('Interface › The Spectrum\'s sound apart from its music', () => {
  it('is two settings of Options in the Spectrum\'s dress: Music off the first time, Sound on', () => {
    const rows = OpeningPages.options({ size: 'usual', rolls: 'shown', render: 'spectrum' }, { at: 'dice' }).rows;
    const of = (key: string) => rows.find(r => OpeningPages.setting(r)?.key === key)!;
    expect(of('music')).toMatchObject({ label: 'Music', aside: 'Off' });
    expect(of('sound')).toMatchObject({ label: 'Sound' });
    expect(of('sound').aside).toMatch(/^On/);
    const painted = OpeningPages.options({ size: 'usual', rolls: 'shown', render: 'painted' }, { at: 'dice' }).rows;
    expect(painted.some(r => ['music', 'sound'].includes(OpeningPages.setting(r)?.key ?? ''))).toBe(false);
    // The music off, the sound on: no piece asked, the place's bed and the weather heard.
    const town = Frames.made();
    (town.screen as { path: unknown[] }).path = [{ id: 'oak', name: 'Oakhythe', kind: 'settlement' }];
    expect(ZxSound.asked(Frames.app({ music: 'off', sound: 'on' }, town))).toBeNull();
    expect(ZxSound.bed(Frames.app({ music: 'off', sound: 'on' }, town))).toBe('street');
    expect(ZxSound.air(Frames.app({ music: 'off', sound: 'on' }, town))).not.toBeNull();
    expect(ZxSound.bed(Frames.app({ music: 'on', sound: 'off' }, town))).toBeNull();
    expect(ZxSound.asked(Frames.app({ music: 'on', sound: 'off' }, town))?.mood).toBe('town');
  });
  it('hears a door, steps, coin and a page by what changed, and a fight\'s blows by what the engine says of them', () => {
    const green = Frames.made(), shop = Frames.made({ place: 'shop', sky: 'roofed', elapsed: 1 });
    const cues = (a: Frame | undefined, b: Frame, book?: { was: boolean; is: boolean }) =>
      SoundCues.between(a, b, book).map(c => c.cue);
    expect(cues(undefined, green)).toEqual([]);
    expect(cues(green, shop)).toEqual(['door']);
    expect(cues(green, Frames.made({ place: 'lane', elapsed: 1 }))).toEqual(['steps']);
    expect(cues(green, Frames.made({ coin: 7, elapsed: 1 }))).toEqual(['coin']);
    expect(cues(green, Frames.made({ elapsed: 1 }), { was: false, is: true })).toEqual(['page']);
    const fought = Frames.made({ combat: { exchanges: [
      { n: 0, text: '', detail: '', round: 1, struck: [{ id: 'rat', amount: 3 }] },
      { n: 1, text: '', detail: '', round: 1, struck: [{ id: 'wenna', amount: 2 }] },
      { n: 2, text: '', detail: '', round: 1, missed: ['rat'] },
      { n: 3, text: '', detail: '', round: 1, struck: [{ id: 'rat', amount: 5, heavy: true, felled: true }] }] } });
    expect(cues(Frames.made({ combat: { exchanges: [] } }), fought)).toEqual(['blow', 'hurt', 'miss', 'blow']);
    // Each once: the same frame again sounds nothing new, and a moment's key is its own.
    expect(cues(fought, fought)).toEqual([]);
    const keys = SoundCues.between(green, shop).map(c => c.key);
    expect(new Set(keys).size).toBe(keys.length);
    // Every place's mood has its bed, a fight and the pages before play none.
    expect(Moods.places.every(m => !!SoundCues.bed(m))).toBe(true);
    expect([SoundCues.bed('fight'), SoundCues.bed('title'), SoundCues.bed('creation')]).toEqual([undefined, undefined, undefined]);
  });
  it('holds every bed and every moment over it, alone and in a storm, to the bounds, the beds well under the music', () => {
    const held = AyCensus.foleyHeld(6);
    expect(held.pieces).toBe((SoundCues.beds.length + 1) * 3);
    expect(held.breaches).toEqual([]);
    // Quiet: every bed at the usual gain under -40 dBFS RMS, ten decibels and more under the music's listening level.
    for (const [bed, rms] of Object.entries(held.beds)) {
      const db = 20 * Math.log10(rms * AySafety.usual);
      expect([bed, db < AySafety.listening - 10]).toEqual([bed, true]);
      expect([bed, db > -60]).toEqual([bed, true]);
    }
    // Each moment heard (not lost under the bed), and no louder than the music's ceilings.
    for (const cue of SoundCues.cues) {
      const m = AyMeasure.of(AyCensus.mix([AyCensus.foley({ cues: [cue] }, 2)]), AyCensus.rate, false);
      expect([cue, m.peak > 0.005, m.peak < AySafety.peak]).toEqual([cue, true, true]);
    }
    expect(Object.keys(AyFoley.effects).sort()).toEqual([...SoundCues.cues].sort());
  });
});
