#!/usr/bin/env bun
// Westernesse Radio (OR-7724): `bun scripts/radio.ts <script.txt> --out <dir> [--voices <dir>] [--narration
// full|brief|none]` reads a teleplay's dialogue or dramatic script aloud with a free, local, offline TTS (Piper, else
// espeak-ng) and writes <name>.wav (<name>.ogg too where ffmpeg is) and <name>.cues.json. No online service is called.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { Casting } from './radio/casting';
import { Espeak } from './radio/espeak';
import { Piper } from './radio/piper';
import { RadioScript, type Narration, type Synth } from './radio/script';
import { Shell } from './radio/shell';
import { Track } from './radio/track';

const RATE = 22050;
const INSTALL = `No text-to-speech engine found. Install Piper (no sudo):
  pip3 install --user piper-tts
  mkdir -p /var/tmp/kyrie/radio/voices && cd /var/tmp/kyrie/radio/voices
  for v in en/en_GB/alan/medium/en_GB-alan-medium en/en_US/ryan/medium/en_US-ryan-medium \\
           en/en_GB/jenny_dioco/medium/en_GB-jenny_dioco-medium en/en_US/amy/medium/en_US-amy-medium; do
    for e in onnx onnx.json; do curl -sfLO https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/$v.$e; done
  done
or, as the fallback with no download: sudo apt install espeak-ng`;

class Radio {
  static arg(name: string, fallback: string): string {
    const i = process.argv.indexOf(name);
    return (i > 0 ? process.argv[i + 1] : undefined) ?? fallback;
  }

  static engine(voices: string, tmp: string): { name: string; synth: Synth; casting: Casting } | undefined {
    const p = Shell.which('piper');
    const cast = p && existsSync(voices) ? Piper.casting(voices) : undefined;
    if (p && cast) { return { name: `piper (${voices})`, synth: new Piper(p, tmp), casting: cast }; }
    const es = Shell.which('espeak-ng') ?? Shell.which('espeak');
    return es ? { name: es, synth: new Espeak(es), casting: Espeak.casting() } : undefined;
  }

  static async main(): Promise<number> {
    const src = process.argv[2];
    const out = Radio.arg('--out', '/var/tmp/kyrie/radio');
    if (!src || !existsSync(src)) { console.error('usage: bun scripts/radio.ts <script.txt> --out <dir>'); return 2; }
    const tmp = join(out, '.tmp');
    mkdirSync(tmp, { recursive: true });
    const e = Radio.engine(Radio.arg('--voices', '/var/tmp/kyrie/radio/voices'), tmp);
    if (!e) { console.error(INSTALL); return 3; }
    const items = RadioScript.parse(readFileSync(src, 'utf8'), Radio.arg('--narration', 'brief') as Narration);
    const t = await Track.assemble(items, e.casting, e.synth, RATE);
    const stem = join(out, basename(src).replace(/\.txt$/, ''));
    writeFileSync(`${stem}.wav`, Track.wav(t.pcm, RATE));
    writeFileSync(`${stem}.cues.json`, JSON.stringify(t.cues, null, 1));
    rmSync(tmp, { recursive: true, force: true });
    const ff = Shell.which('ffmpeg');
    if (ff) { Shell.run([ff, '-y', '-loglevel', 'error', '-i', `${stem}.wav`, `${stem}.ogg`]); }
    console.log(`${e.name}: ${t.cues.length} lines, ${t.seconds.toFixed(1)} s → ${stem}.wav${ff ? ' (.ogg)' : ''}`);
    return 0;
  }
}

if (import.meta.main) { process.exit(await Radio.main()); }
