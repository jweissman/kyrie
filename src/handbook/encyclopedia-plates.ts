import type { Section } from './model';
import type { Chapter } from './encyclopedia';

// The books' plates printed in ink (OR-8507; the owner, 13 December: the photo negative on the dark glass "really
// doesn't work"; the lead's call, plates in 1-2 bit ink on the parchment): every painting an entry shows has its
// one-bit print under paintings/ink (scripts/ink-plates.py, from the painting itself), the book's ink on nothing, laid
// on the paper as it is: no filter, no blend, no negative. test/small/ink-plates holds every plate printed.
export class EncyclopediaPlates {
  static readonly dir = 'paintings/ink';
  // Where a painting's print is, from the site's root.
  static ink(painting: string): string { return `${EncyclopediaPlates.dir}/${painting}.png`; }
  // Every painting the book's entries show, once each, in the order they are met.
  static of(chapters: readonly Chapter[]): string[] {
    const seen = new Set<string>();
    for (const c of chapters) { EncyclopediaPlates.walk(c.sections, seen); }
    return [...seen];
  }
  private static walk(sections: readonly Section[], seen: Set<string>): void {
    for (const s of sections) {
      for (const e of s.entries ?? []) { if (e.painting) { seen.add(e.painting); } }
      EncyclopediaPlates.walk(s.sections ?? [], seen);
    }
  }
}
