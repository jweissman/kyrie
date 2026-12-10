import type { Frame } from '../../src/creation/protocol';
import { Books } from '../../src/presentation/books';
import { Channel } from './channel';

// Whether a life in this browser has gone past its first few scenes, which opens the referee's guide (the owner, 13
// December: "maybe we gate the dmg _slightly_ to 'you have played at least one game past a few scenes'"; OR-8503): a
// name kept in the browser, in its channel, set once a frame's chronicle holds as many moments as Books.scenes, and
// never unset (a later life does not close the book again). The book apart reads the same name (EncyclopediaShelf).
export class BooksSeasoned {
  static get key(): string { return Channel.named(Books.seasoned); }
  static read(): boolean {
    try { return !!globalThis.localStorage?.getItem(BooksSeasoned.key); } catch { return false; }
  }
  // A frame come from play: the name kept once its life is past its first few scenes.
  static mark(frame: Frame): void {
    if (!Books.past(frame.chronicle.length) || BooksSeasoned.read()) { return; }
    try { globalThis.localStorage?.setItem(BooksSeasoned.key, '1'); } catch { /* a browser that keeps nothing */ }
  }
}
