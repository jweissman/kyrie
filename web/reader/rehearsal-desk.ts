import type { RehearsalView } from '../../src/presentation/rehearsal-view';
import type { AppState, ReaderApp } from './reader-app';

// A pulse asks the worker for the next exchange. Leaving the page discards even an answer already in flight.
export class RehearsalDesk {
  private timer?: number;
  private serial = 0;
  private pending = false;
  private queued?: string;
  constructor(private readonly app: ReaderApp) {}
  sync(prev: AppState) {
    const s = this.app.state;
    if ((this.pending || prev.trial || s.trial) && (s.frame !== prev.frame || s.phase !== 'play'
      || s.view !== 'company' || !this.app.menu.page?.rehearsal)) {
      this.close();
      if (s.trial) { this.app.setState({ trial: undefined }); }
    } else if (s.trial !== prev.trial && s.trial?.running) {
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.take('pulse'), 950);
    }
  }
  close() {
    clearTimeout(this.timer); this.serial++; this.pending = false; this.queued = undefined;
    this.leave(this.app.state.trial);
  }
  private leave(trial?: RehearsalView | null) {
    if (trial) { void this.app.engine.request({ kind: 'rehearsal', move: 'leave', bout: trial.bout }); }
  }
  take(move: string) {
    if (this.pending) { if (move !== 'pulse') { this.queued = move; } return; }
    clearTimeout(this.timer); this.pending = true;
    const before = this.app.state.trial, serial = ++this.serial;
    void this.app.engine.request<RehearsalView | null>({ kind: 'rehearsal', move, bout: before?.bout,
      revision: before?.revision }).then(trial => {
      if (this.serial !== serial) { this.leave(trial); return; }
      this.app.setState({ trial: trial ?? undefined, cursor: 0 }, () => {
        if (this.serial !== serial) { return; }
        this.pending = false;
        const next = this.queued; this.queued = undefined;
        if (next && trial?.rows.some(c => c.id === `trial:${next}`)) { this.take(next); }
      });
    }).catch(error => {
      if (serial === this.serial) { this.close(); this.app.setState({ trial: undefined, error: String(error) }); }
    });
  }
}
