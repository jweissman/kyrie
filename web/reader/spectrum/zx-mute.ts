import type { ReaderApp } from '../reader-app';
import { ReaderOptions } from '../reader-options';

// The M key, listening while the Spectrum is drawn: the sound off or on, never while a word is being typed.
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
    const was = this.app.state.options, options = { ...was, sound: was.sound === 'on' ? 'off' as const : 'on' as const };
    ReaderOptions.write(options);
    this.app.setState({ options });
  }
}
