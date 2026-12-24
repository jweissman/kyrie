import type { ReaderApp } from './reader-app';
import { SerialSet } from './serial-set';

// The serial's keys and its picture's press, in both clients (DR-393): Space, the arrow on or a press on the picture
// goes on at once, the arrow back goes back, and Escape turns it off. A mark or a row under the hand keeps its own.
export class SerialKeys {
  private constructor(private readonly app: ReaderApp) {}
  static listen(app: ReaderApp): () => void {
    const keys = new SerialKeys(app);
    window.addEventListener('keydown', keys, true); window.addEventListener('click', keys);
    return keys.stop.bind(keys);
  }
  private stop(): void { window.removeEventListener('keydown', this, true); window.removeEventListener('click', this); }
  handleEvent(e: Event): void {
    const own = !!(e.target as HTMLElement).closest('button, a');
    if (!(e instanceof KeyboardEvent)) { if (!own) { SerialSet.turn(this.app, 1); } return; }
    if (e.metaKey || e.ctrlKey || e.altKey) { return; }
    const on = e.key === 'ArrowRight' || (e.key === ' ' && !own && !SerialSet.page(this.app).rows.length);
    if (e.key === 'Escape') { SerialSet.off(this.app); }
    else if (on || e.key === 'ArrowLeft') { SerialSet.turn(this.app, on ? 1 : -1); } else { return; }
    e.preventDefault(); e.stopImmediatePropagation();
  }
}
