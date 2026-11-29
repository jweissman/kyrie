import { AyDesk, type AyAsk } from './ay-desk';

// The AY in an audio worklet (the owner, 29 November: emulate the AY-3-8912 at 1.7734 MHz in an AudioWorklet): the
// Spectrum's sound desk (AyDesk: the music's chip, its tracker and the composer, the weather's chip, the guard and the
// output stage) run on the audio thread, the same desk the census renders headless. The page sends only what to play
// (a seed and a mood, or nothing), the weather and the light (the engine's hint), and how loud (capped by the desk).
// Built to ay.js beside the page (SiteBuild.reader), fetched only once sound is on and asked for.
// The worklet's own globals, read where they are (a worklet's scope has them; nothing else runs this file).
interface Scope {
  sampleRate: number; registerProcessor(name: string, processor: unknown): void;
  AudioWorkletProcessor: new () => { readonly port: MessagePort };
}
const scope = globalThis as unknown as Scope;
class AyProcessor extends scope.AudioWorkletProcessor {
  private readonly desk = new AyDesk(scope.sampleRate);
  constructor() {
    super();
    this.port.onmessage = this.heard.bind(this);
  }
  private heard(e: MessageEvent<AyAsk>) { this.desk.heard(e.data); }
  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const out = outputs[0]!, first = out[0];
    if (!first) { return true; }
    this.desk.render(first);
    for (let c = 1; c < out.length; c++) { out[c]!.set(first); }
    return true;
  }
}
scope.registerProcessor('ay-3-8912', AyProcessor);
