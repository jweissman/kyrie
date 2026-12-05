import { describe, expect, it } from 'bun:test';
import { Casting } from '../scripts/radio/casting';
import { RadioScript, type Cue } from '../scripts/radio/script';
import { Track } from '../scripts/radio/track';

// scripts/radio.ts (OR-7724): a teleplay script heard. Each speaker keeps one voice; the narrator reads quieter and
// briefer; choices and editor's notes become pauses; what a voice says inside narration is spoken by a VOICE.
const script = [
  '== ACT. DAY 1 ==',
  '[chooses: Strike your flint]',
  'NARRATOR. Sparks, then flame. Firelight climbs the wet walls. A voice: ‘Light down there? Good.’',
  '-- SCENE. the oubliette, with Wenna Hale --',
  'WENNA HALE. A spy would have climbed.',
  '[She picks up the end.]',
  '[EDITOR: nothing is told here.]',
  'ALED HALE. For a while, then.',
].join('\n');

describe('Westernesse Radio', () => {
  it('parses speakers, keeps the first sentence of narration and lifts its quoted speech', () => {
    const items = RadioScript.parse(script);
    const cues = items.filter((i): i is Cue => 'speaker' in i).map((c) => `${c.speaker}: ${c.text}`);
    expect(cues).toEqual(['NARRATOR: Sparks, then flame.', 'VOICE: Light down there? Good.',
      'WENNA HALE: A spy would have climbed.', 'NARRATOR: She picks up the end.', 'ALED HALE: For a while, then.']);
    expect(items.filter((i) => 'pause' in i).map((i) => 'pause' in i && i.pause)).toEqual(['act', 'beat', 'scene',
      'beat']);
    expect(RadioScript.parse(script, 'none').some((i) => 'speaker' in i && i.narrator)).toBe(false);
  });
  it('gives each speaker a stable voice and the narrator its own, quieter', () => {
    const c = new Casting(['a', 'b', 'c'], 'n');
    const cue = (speaker: string, narrator = false): Cue => ({ line: 1, speaker, text: '', narrator });
    expect(c.voice(cue('WENNA HALE'))).toEqual(c.voice(cue('WENNA HALE')));
    expect(c.voice(cue('NARRATOR', true))).toEqual({ id: 'n', gain: 0.7 });
    const ids = new Set(['WENNA HALE', 'ALED HALE', 'VOICE', 'FINNAN'].map((s) => c.voice(cue(s)).id));
    expect(ids.size).toBeGreaterThan(1);
  });
  it('times every cue in one track, with longer pauses at scene and act breaks', async () => {
    const synth = { speak: async (text: string) => new Int16Array(text.length * 10).fill(1000) };
    const t = await Track.assemble(RadioScript.parse(script), new Casting(['a'], 'n'), synth, 100);
    const [a, b, c] = [t.cues[0]!, t.cues[1]!, t.cues[2]!];
    expect(a.start).toBeCloseTo(2 + 0.35);
    expect(a.end - a.start).toBeCloseTo('Sparks, then flame.'.length / 10);
    expect(c.start - b.end).toBeCloseTo(0.3 + 1.2);
    expect(t.pcm.length / 100).toBeCloseTo(t.seconds);
    expect(t.pcm[Math.round(a.start * 100)]).toBe(700);
    expect(Track.pcm(Track.wav(t.pcm, 100))).toEqual(t.pcm);
  });
});
