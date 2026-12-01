import { AyChip } from './ay-chip';

// A tiny pattern tracker for the AY (the owner, 29 November: "some bassline ... distorted bass and choir and flute and
// horns"): a song is three tracks, one a channel, each a row of notes a row lasting a number of the Spectrum's frames
// (fifty a second); each frame the tracker works out every channel's period and level from its instrument and writes
// the chip's registers that changed. Its instruments are made of the chip's own means, never samples:
// - buzz, a distorted bass: the tone with the hardware envelope run at the note's own pitch as a falling saw (shape 8,
//   its period the tone's sixteenth), the buzz the 128's bass was known by;
// - choir, a pad: a slow swell and fall, its period wobbled a step either side each frame (a channel detuned against
//   itself), and where two channels sing it, the second a period apart;
// - flute: a soft square, its level low, a vibrato by the period's wobble after it has sounded a moment;
// - horn: a sharp attack falling to a held level, played on two channels a fifth apart.
// Notes: C4 (a letter, a sharp #, an octave), '-' held, '.' let go.
export interface AyInstrument {
  // Its level frame by frame from the note's start, the last held; and how fast it falls when let go.
  levels: number[]; release: number;
  // The hardware envelope's shape, for the buzz (its period the tone's sixteenth).
  buzz?: number;
  // A wobble of the period: its size (a fraction of the period, at least one step), its rate (frames a cycle), and
  // the frames before it begins; the choir's detune is a wobble of one step every frame.
  vibrato?: { depth: number; every: number; after: number };
  // Semitones up, and periods apart (the second voice of a pair).
  transpose?: number; detune?: number;
}
export interface AyTrack { instrument: string; notes: string }
// then: the song that follows when this one has played through (else this one again).
// phrase: its rows a phrase, where it may give way to another piece (AyDesk).
export interface AySong {
  id: string; speed: number; tracks: [AyTrack, AyTrack, AyTrack]; then?: string; phrase?: number;
}
interface Voice { note?: number; at: number; level: number; off: boolean }
export class AyTracker {
  // Soft (the owner, 29 November: "a bit harsh and painful -- I wonder if it could be softer, more sombre -- lilting"):
  // every voice swells in over frames (no note at its loudest at once), stands in the chip's middle levels (8 to 10),
  // and a long note's vibrato is slow (two seconds round), never a flutter. The round bass is the default, a soft
  // square; the buzz only a fight's.
  static readonly instruments: Record<string, AyInstrument> = {
    round: { levels: [3, 5, 6, 7, 8, 8, 8, 7], release: 1 },
    buzz: { levels: [16], release: 16, buzz: 8 },
    choir: { levels: [1, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8], release: 1,
      vibrato: { depth: 0.004, every: 100, after: 25 } },
    choir2: { levels: [1, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8], release: 1,
      vibrato: { depth: 0.004, every: 100, after: 25 }, detune: 1 },
    flute: { levels: [3, 5, 7, 8, 9, 10, 10, 9], release: 1, vibrato: { depth: 0.006, every: 100, after: 25 } },
    horn: { levels: [5, 7, 9, 10, 10, 9], release: 1 },
    horn5: { levels: [4, 6, 8, 9, 9, 8], release: 1, transpose: 7 },
    // Diegetic (the owner, 29 November), as soft: the fiddle at the inn's fire, a bowed swell with a slow vibrato; the
    // shrine's bell, struck softly and left to ring down; the drum of a band mustered, a low thump of the tone.
    fiddle: { levels: [3, 5, 7, 8, 9, 10, 10, 9], release: 1, vibrato: { depth: 0.008, every: 60, after: 20 } },
    bell: { levels: [6, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0],
      release: 1 },
    drum: { levels: [6, 9, 7, 5, 3, 1, 0], release: 2 },
    // The places' (AyCells: the owner, 30 November, night, "softened instruments with a little verb and haze"): a
    // pluck, struck softly and let ring down over half a second; the haze, a held bed swelling in over a second and
    // let go as slowly; the low ground, soft and slow.
    pluck: { levels: [5, 8, 8, 7, 7, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1, 0], release: 0.25 },
    haze: { levels: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5],
      release: 0.08, vibrato: { depth: 0.003, every: 150, after: 50 } },
    low: { levels: [1, 1, 2, 2, 3, 3, 4, 4, 4, 5], release: 0.1 },
  };
  // A note's MIDI number from its name: A4 is 69.
  static midi(token: string): number | undefined {
    const m = /^([A-G])(#?)(-?\d)$/.exec(token);
    if (!m) { return undefined; }
    return ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]!]! + (m[2] ? 1 : 0)) + (Number(m[3]) + 1) * 12;
  }
  static hz(midi: number): number { return 440 * Math.pow(2, (midi - 69) / 12); }
  private readonly rows: string[][];
  private readonly voices: Voice[] = [0, 1, 2].map(() => ({ at: 0, level: 0, off: true }));
  private readonly written = new Int16Array(16).fill(-1);
  private frame = 0;
  // How thin the night makes the music (AyDesk, from the hint's light): 0 all of it; 1 the third channel's voice let
  // go (the choir's chord, the horns' second); 2 the tune softer by three levels as well (pitch dark). It thins and
  // fills again over four seconds a step (thinning, eased a frame at a time), never at once.
  thin = 0;
  private thinning = 0;
  static readonly thins = 1 / (4 * 50);
  constructor(readonly song: AySong) { this.rows = song.tracks.map(t => t.notes.trim().split(/\s+/)); }
  // The frames the song takes to play through once: its longest track's rows.
  get length(): number { return Math.max(...this.rows.map(r => r.length)) * this.song.speed; }
  get done(): boolean { return this.frame >= this.length; }
  // Frames until its phrase ends (its whole length where it has no phrases), where another piece may take over.
  get untilPhrase(): number {
    const each = (this.song.phrase ?? 0) * this.song.speed;
    return each > 0 ? each - (this.frame % each) : Math.max(0, this.length - this.frame);
  }
  // Round again from the top, its voices and its thinning as they are (the piece looped without a seam).
  rewind() { this.frame = 0; }
  // One frame: the register writes it makes, in order (R13 only where a buzz begins, which restarts the envelope).
  tick(): [number, number][] {
    const { speed } = this.song, row = Math.floor(this.frame / speed), first = this.frame % speed === 0;
    const out: [number, number][] = [], regs = new Int16Array(16).fill(-1);
    let mixer = 0b111111, buzzed = -1;
    this.thinning += Math.max(-AyTracker.thins, Math.min(AyTracker.thins, this.thin - this.thinning));
    for (let c = 0; c < 3; c++) {
      const track = this.song.tracks[c]!, inst = AyTracker.instruments[track.instrument]!, notes = this.rows[c]!;
      const v = this.voices[c]!;
      if (first && notes.length) {
        const token = notes[row % notes.length]!, midi = AyTracker.midi(token);
        if (midi !== undefined) {
          v.note = midi + (inst.transpose ?? 0); v.at = 0; v.off = false;
          if (inst.buzz !== undefined) { buzzed = c; }
        }
        else if (token === '.') { v.off = true; }
      }
      const level = this.thinned(c, inst, AyTracker.level(inst, v));
      v.level = level; v.at++;
      if (v.note === undefined || level <= 0) { regs[8 + c] = 0; continue; }
      const period = AyTracker.period(inst, v);
      regs[c * 2] = period & 255; regs[c * 2 + 1] = period >> 8;
      regs[8 + c] = inst.buzz !== undefined ? 16 : Math.min(15, level);
      mixer &= ~(1 << c);
      if (inst.buzz !== undefined) {
        const e = Math.max(1, Math.round(period / 16));
        regs[11] = e & 255; regs[12] = e >> 8;
      }
    }
    regs[7] = mixer;
    for (let r = 0; r < 13; r++) {
      if (regs[r]! >= 0 && regs[r] !== this.written[r]) { out.push([r, regs[r]!]); this.written[r] = regs[r]!; }
    }
    if (buzzed >= 0) { out.push([13, AyTracker.instruments[this.song.tracks[buzzed]!.instrument]!.buzz!]); }
    this.frame++;
    return out;
  }
  // A channel's level as the night thins it: the third let go, the tune softer (never the bass's buzz).
  private thinned(c: number, inst: AyInstrument, level: number): number {
    const t = this.thinning;
    if (c === 2 && t > 0) { return Math.round(level * Math.max(0, 1 - t)); }
    const softer = Math.round(3 * Math.min(1, t - 1));
    return c === 1 && t > 1 && inst.buzz === undefined ? Math.max(0, level - softer) : level;
  }
  // A voice's level this frame: its instrument's from its start, held at the last; let go, falling by its release.
  private static level(inst: AyInstrument, v: Voice): number {
    if (v.note === undefined) { return 0; }
    if (v.off) { return inst.buzz !== undefined ? 0 : Math.max(0, v.level - inst.release); }
    return inst.levels[Math.min(v.at, inst.levels.length - 1)]!;
  }
  // A voice's period this frame: its note's, moved by its detune and its vibrato.
  private static period(inst: AyInstrument, v: Voice): number {
    const base = AyChip.period(AyTracker.hz(v.note!)), vib = inst.vibrato;
    let wobble = 0;
    if (vib && v.at >= vib.after) {
      const step = Math.max(1, Math.round(base * vib.depth));
      wobble = vib.depth ? Math.round(Math.sin((2 * Math.PI * (v.at - vib.after)) / vib.every) * step)
        : (v.at % vib.every < vib.every / 2 ? 1 : -1);
    }
    return Math.max(1, Math.min(4095, base + (inst.detune ?? 0) + wobble));
  }
}
