import { Books, type Book, type Part } from '../presentation/books';
import { EncyclopediaParts } from './encyclopedia-parts';

export type { Book } from '../presentation/books';

// The three books as the book apart reads them (Books, the player's: the one source of the books, their subjects in
// the order of urgency and the referee's guide's gate, for the book in the frame and this alike): a book's parts, the
// chapters shelved in the books' order, and where each part stands in a book's index.
export class EncyclopediaBooks {
  static readonly books = Books.books;
  static readonly kept = Books.kept;
  static readonly keptSaid = Books.keptSaid;
  static readonly seasoned = Books.seasoned;
  static subject(chapter: string) { return Books.subject(chapter); }
  static title(chapter: string): string { return Books.title(chapter); }
  static book(chapter: string): Book | undefined { return Books.book(chapter); }
  static byId(id: string): Book | undefined { return Books.byId(id); }
  // A book's parts in the ontology's order, each holding only the book's own chapters; a part with none is left out.
  static parts(b: Book): Part[] {
    return EncyclopediaParts.parts.map(p => ({ ...p, chapters: p.chapters.filter(c => b.chapters.includes(c)) }))
      .filter(p => p.chapters.length);
  }
  // Chapters in the books' order (the player's, the bestiary, the referee's), each book's in its own; any no book holds
  // at the end, as they came.
  static shelved<T extends { id: string }>(chapters: readonly T[]): T[] {
    return [...chapters].sort((a, b) => this.place(a.id) - this.place(b.id));
  }
  private static place(chapter: string): number {
    const order = this.books.flatMap(b => b.chapters), i = order.indexOf(chapter);
    return i < 0 ? order.length : i;
  }
  // Where a part stands in the contents, within its book: one anchor for each book the part appears in.
  static anchor(b: Book, p: Part): string { return `part-${b.id}-${p.id}`; }
}
