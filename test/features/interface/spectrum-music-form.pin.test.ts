import { describe, expect, it } from 'bun:test';
import { AyComposer } from '../../../web/reader/spectrum/ay-composer';
import { ZxSound } from '../../../web/reader/spectrum/zx-sound';

// The music in a form, not a loop, and a piece kept a while (the owner, 30 November: "switching too quickly as you
// navigated around town"; "deathly dull when looped forever"; "melodic cells ... on uarp over flat chords").
describe('Interface › The Spectrum\'s music in a form, kept a while', () => {
  it('sounds A, another A, an arpeggio, and A again', () => {
    const lead = AyComposer.compose('s0', 'town').tracks[1].notes.split(' ');
    const part = lead.length / AyComposer.form.length, section = (n: number) => lead.slice(n * part, (n + 1) * part);
    expect(section(3)).toEqual(section(0));
    expect(section(2)).not.toEqual(section(0));
    expect(section(1)).not.toEqual(section(2));
  });
  it('keeps a place\'s piece through a walk round the town, and changes at once for a fight', () => {
    const inn = { seed: 's0:town', mood: 'inn' as const }, shrine = { seed: 's0:town', mood: 'shrine' as const };
    expect(ZxSound.dwell(inn, 0)).toEqual(inn);
    expect(ZxSound.dwell(shrine, 10_000)).toEqual(inn);
    expect(ZxSound.dwell({ seed: 's0:town', mood: 'fight' }, 11_000)?.mood).toBe('fight');
    expect(ZxSound.dwell(inn, 12_000)).toEqual(inn);
    expect(ZxSound.dwell(shrine, 12_000 + ZxSound.least)).toEqual(shrine);
  });
});
