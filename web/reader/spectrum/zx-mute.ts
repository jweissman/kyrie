import type { ReaderApp } from '../reader-app';
import { ReaderOptions } from '../reader-options';

// The M key, listening while the Spectrum is drawn, never while a word is being typed: all of it quiet where any of it
// sounds (the music and the sound), else the sound on again (the music stays as Options left it: off).
export class ZxMute {
  private constructor(private readonly app: ReaderApp) {}
  static on(app: ReaderApp): () => void {
    const m = new ZxMute(app);
    addEventListener('keydown', m);
    return m.off.bind(m);
  }
  off(): void { removeEventListener('keydown', this); }
  handleEvent(e: KeyboardEvent): void {
    if (e.key !== 'm' && e.key !== 'M' || (e.target as HTMLElement | null)?.closest?.('input, textarea')) { return; }
    const was = this.app.state.options, on = was.music === 'on' || was.sound !== 'off';
    const options = on ? { ...was, music: 'off' as const, sound: 'off' as const } : { ...was, sound: 'on' as const };
    ReaderOptions.write(options);
    this.app.setState({ options });
  }
}
