import { describe, expect, it } from 'bun:test';
import { Books } from '../../src/presentation/books';
import { BookPages } from '../../src/creation/book-pages';

// The books ordered by urgency (OR-8506; the owner, 13 December: "It is not ordered by urgency ('how intolerable is it
// if the player does not know this')"): every subject states its urgency and why, and each book sets its subjects in
// that order, most urgent first, in the frame (its cards) as in the book apart (its page, read from the same order).
describe('the books ordered by urgency', () => {
  it('states every subject\'s urgency and why, and sets each book\'s subjects most urgent first', () => {
    for (const b of Books.books) {
      const said = b.chapters.map(c => Books.subject(c)!);
      expect(said.filter(s => !s?.why.trim()).length).toBe(0);
      expect([b.id, said.map(s => s.urgency)]).toEqual([b.id, said.map((_, i) => i + 1)]);
      const page = BookPages.page(BookPages.of(b.id), {}, { size: 'usual', rolls: 'shown', render: 'painted' }, true);
      expect(page.rows.filter(r => r.group === 'Subjects').map(r => r.id)).toEqual(b.chapters);
    }
  });
});
