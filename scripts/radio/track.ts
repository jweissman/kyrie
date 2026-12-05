import type { Casting } from './casting';
import type { Item, Placed, Synth } from './script';

const GAP = { beat: 0.35, scene: 1.2, act: 2, line: 0.3 };

export class Track {
  static async assemble(items: Item[], casting: Casting, synth: Synth, rate: number) {
    const parts: Int16Array[] = [];
    const cues: Placed[] = [];
    let at = 0;
    for (const it of items) {
      if ('pause' in it) { at += Track.silence(parts, GAP[it.pause], rate); continue; }
      const voice = casting.voice(it);
      const pcm = Track.gain(await synth.speak(it.text, voice), voice.gain);
      cues.push({ line: it.line, speaker: it.speaker, voice: voice.id, text: it.text, start: at / rate,
        end: (at + pcm.length) / rate });
      parts.push(pcm);
      at += pcm.length;
      at += Track.silence(parts, GAP.line, rate);
    }
    return { pcm: Track.join(parts, at), cues, seconds: at / rate };
  }

  private static silence(parts: Int16Array[], sec: number, rate: number): number {
    const n = Math.round(sec * rate);
    parts.push(new Int16Array(n));
    return n;
  }

  private static gain(pcm: Int16Array, g: number): Int16Array {
    return g === 1 ? pcm : pcm.map((v) => Math.round(v * g));
  }

  private static join(parts: Int16Array[], n: number): Int16Array {
    const out = new Int16Array(n);
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }

  static wav(pcm: Int16Array, rate: number): Uint8Array {
    const b = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    Track.ascii(b, 0, 'RIFF'); b.setUint32(4, 36 + pcm.length * 2, true); Track.ascii(b, 8, 'WAVEfmt ');
    b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true);
    b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true);
    Track.ascii(b, 36, 'data'); b.setUint32(40, pcm.length * 2, true);
    pcm.forEach((v, i) => b.setInt16(44 + i * 2, v, true));
    return new Uint8Array(b.buffer);
  }

  private static ascii(b: DataView, o: number, s: string): void {
    for (let i = 0; i < s.length; i++) { b.setUint8(o + i, s.charCodeAt(i)); }
  }

  // The PCM of a mono 16-bit WAV, found by its data chunk.
  static pcm(wav: Uint8Array): Int16Array {
    const d = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    let o = 12;
    while (o + 8 <= wav.length) {
      const id = String.fromCharCode(...wav.subarray(o, o + 4));
      const n = d.getUint32(o + 4, true);
      if (id === 'data') {return new Int16Array(wav.slice(o + 8, o + 8 + n).buffer);}
      o += 8 + n + (n % 2);
    }
    return new Int16Array(0);
  }
}
