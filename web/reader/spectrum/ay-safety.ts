import { AyChip } from './ay-chip';

// What the Spectrum's sound may never do (the owner, 29 November, night: "validation that nothing in our custom engine
// produces anything too loud or fast for human hearing"): the bounds every piece is held to, and the guard that holds
// the chip's registers inside them whatever a tracker or the weather writes, frame by frame (AyDesk runs it after each
// frame's writes). The census (test/features/interface/spectrum-audio.pin) renders every mood and every weather over
// every mood and measures each against these.
// - Loudness: the master gain capped (most); a piece's peak and its loudest second's RMS under their ceilings, after
//   the output stage.
// - Nothing harsh or ultrasonic: no tone above highest (its period floored), no noise shifted faster than noise a
//   second (its period floored), so that no channel sounds near the top of hearing; and little energy above 12 kHz.
// - No click or pop: a volume written is eased over a millisecond and a half (AyChip's output stage); after the desk's
//   low-pass, no sample moves from the last by more than jump.
// - No fast flutter: no repeating envelope as a tremolo (cycling between slowest and fastest a second: it is slowed
//   to slowest), no swell of 6 dB or more more often than flutter a second.
// - No sudden swell: the level (RMS over 300 ms) rises by no more than swell in any 300 ms, thunder's too.
// - Soft (the owner, 29 November: "a bit harsh and painful"): the music's energy above 4 kHz under harsh (a weather's
//   hiss with it under hiss), and no attack steeper than onset (the level over 10 ms from one window to the next).
// The usual gain is set from the census, not by guess: the moods' level sits near listening (-30 dBFS RMS) at it, and
// every piece holds every ceiling at the most (test/features/interface/spectrum-audio.pin holds both).
export class AySafety {
  // The master gain, at most, whatever is asked; and the usual, what the page asks.
  static readonly most = 1;
  static readonly usual = 0.8;
  // The moods' level the usual gain is set for (RMS, dBFS): a little under the first, harsh version's -26.
  static readonly listening = -30;
  // Ceilings after the output stage: the peak (-6 dBFS), the loudest second's RMS (-18 dBFS).
  static readonly peak = 0.5;
  static readonly rms = 0.125;
  // The highest tone a channel may sound (Hz), and so the shortest period.
  static readonly highest = 5000;
  static readonly tone = Math.ceil(AyChip.clock / (16 * AySafety.highest));
  // The fastest the noise may shift (a second), and so its shortest period.
  static readonly noise = 14_000;
  static readonly noisePeriod = Math.ceil(AyChip.clock / (16 * AySafety.noise));
  // The share of a piece's energy that may lie above 12 kHz.
  static readonly ultra = 0.01;
  // A sample's largest move from the last, after the output stage.
  static readonly jump = 0.2;
  // A repeating envelope's cycles a second: at most slowest as a swell, at least fastest as a waveform (the buzz).
  static readonly slowest = 2;
  static readonly fastest = 30;
  // Swells of 6 dB or more a second, at most (a deep tremolo, an arpeggio's throb).
  static readonly flutter = 13;
  // The most the level (RMS over 300 ms) may rise in 300 ms.
  static readonly swell = 0.05;
  // The music's share of energy above 4 kHz, at most; a weather's hiss with it; and the steepest attack.
  static readonly harsh = 0.01;
  static readonly hiss = 0.05;
  static readonly onset = 0.12;
  // The registers held inside the bounds, after a frame's writes: each tone sounding at least the shortest period,
  // the noise where any channel takes it, and a repeating envelope a channel takes never a tremolo nor shriller than
  // the highest tone. What it changed, for the census (a guard never needed is the better design).
  static guard(chip: AyChip): number {
    const r = chip.regs, mix = r[7]!;
    let changed = 0;
    for (let c = 0; c < 3; c++) {
      const p = r[c * 2]! | (r[c * 2 + 1]! << 8);
      if (((mix >> c) & 1) === 0 && p < AySafety.tone) { AySafety.period(chip, c * 2, AySafety.tone); changed++; }
    }
    if ((mix & 0b111000) !== 0b111000 && r[6]! < AySafety.noisePeriod) {
      chip.write(6, AySafety.noisePeriod); changed++;
    }
    const shape = r[13]!, repeats = (shape & 8) !== 0 && (shape & 1) === 0;
    const used = [8, 9, 10].some(i => (r[i]! & 16) !== 0);
    if (used && repeats) { changed += AySafety.envelope(chip, (shape & 2) !== 0 ? 512 : 256); }
    return changed;
  }
  // A repeating envelope's period held out of the tremolo's band, and no shriller than the highest tone.
  private static envelope(chip: AyChip, clocks: number): number {
    const r = chip.regs, e = Math.max(1, r[11]! | (r[12]! << 8)), rate = AyChip.clock / (clocks * e);
    const want = rate > AySafety.highest ? Math.ceil(AyChip.clock / (clocks * AySafety.highest))
      : rate > AySafety.slowest && rate < AySafety.fastest ? Math.ceil(AyChip.clock / (clocks * AySafety.slowest)) : e;
    if (want === e) { return 0; }
    AySafety.period(chip, 11, Math.min(65535, want));
    return 1;
  }
  private static period(chip: AyChip, low: number, value: number) {
    chip.write(low, value & 255); chip.write(low + 1, value >> 8);
  }
}
