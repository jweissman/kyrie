import { EncyclopediaParts, type Part } from './encyclopedia-parts';

// A book of the encyclopedia: its title, what it is for, and the chapters it holds.
export interface Book { id: string; title: string; lede: string; chapters: string[] }

// The encyclopedia as three books (OR-7716, OR-7788; the owner, 4, 5 and 8 December: "a players', a bestiary, a
// keeper's: PHB, MM, DMG"): each chapter in one book, and the nine parts read within each, so that a part may appear in
// more than one book with that book's chapters alone. The books differ by the kind of knowledge, not by the ontology.
// Ancestries are the players' (creation asks for them), not the bestiary's.
export class EncyclopediaBooks {
  static readonly books: Book[] = [
    { id: 'players', title: 'The Players\' Book', lede: 'What a life is made of, and what it can do.',
      chapters: ['callings', 'perks', 'peoples', 'lives', 'magic', 'conditions', 'arms'] },
    { id: 'bestiary', title: 'The Bestiary', lede: 'What lives in the world besides its peoples.',
      chapters: ['creatures', 'plants'] },
    { id: 'keepers', title: 'The Keeper\'s Book', lede: 'The world\'s wonders, its gods, its past and its far places.',
      chapters: ['wonders', 'history', 'gods', 'tongues', 'planes', 'lands'] }];
  static book(chapter: string): Book | undefined { return this.books.find(b => b.chapters.includes(chapter)); }
  // A book's parts in the ontology's order, each holding only the book's own chapters; a part with none is left out.
  static parts(b: Book): Part[] {
    return EncyclopediaParts.parts.map(p => ({ ...p, chapters: p.chapters.filter(c => b.chapters.includes(c)) }))
      .filter(p => p.chapters.length);
  }
  // Chapters in the books' order (the players', the bestiary, the keeper's), each book's in its own; any no book holds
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
