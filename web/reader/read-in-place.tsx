import type { ReactNode } from 'react';

// A thing read in place, pressed again to close (an act's rule, a quality's score): the character page's one
// disclosure (doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28) §3: the reader's affordance, as
// scrolling is; no state written).
export class ReadInPlace {
  static Button({ id, read, set, said, children }: { id: string; read?: string; set: (id?: string) => void;
    said?: string; children: ReactNode }) {
    return <button type="button" data-action="read" aria-pressed={id === read} aria-label={said}
      onClick={() => set(id === read ? undefined : id)}>{children}</button>;
  }
}
