import type { Leaf } from '../presentation/fold';
import { Threads, type ThreadBreach } from './threads';

// One row's colours as each view draws it.
export class ThreadViews {
  readonly by = new Map<string, Map<string, string>>();
  put(view: string, id: string, leaves: readonly Leaf[]): void {
    const m = this.by.get(id) ?? new Map<string, string>();
    this.by.set(id, m);
    m.set(view, Threads.colours(leaves).join('+') || 'plain');
  }
  breaches(): ThreadBreach[] {
    return [...this.by].filter(([, m]) => new Set(m.values()).size > 1)
      .map(([id, m]) => ({ kind: 'views', row: id, said: [...m].map(([v, t]) => `${v} ${t}`).join(', ') }));
  }
}

