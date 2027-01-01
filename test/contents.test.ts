import { describe, expect, it } from 'bun:test';
import { Contents, type Asked } from '../src/world/contents';

// What a shelf, a crate or a tomb holds that the map drew for itself (OR-14141): answered by its name, from the tables
// alone, with no world begun.
class Shelves {
  static readonly rooms = ['library', 'larder', 'plate_room', 'crypt', 'forge', 'guardroom', 'chapel', 'cell_4', 'cistern'];
  static readonly themes = [undefined, 'manor', 'ice', 'coral'];
  static library(age: number, name = 'abbey/library/shelf/1'): Asked {
    return { name, kind: 'shelf', room: 'library', use: 'books', age };
  }
  // Every spine that can be read in a library of six shelves.
  static titles(age: number): string[] {
    return [1, 2, 3, 4, 5, 6].flatMap(n => Contents.of(this.library(age, `library/shelf/${n}`))!.books!.map(b => b.title));
  }
  // Every kind in every room, at every age: some hundreds of things, each with a name of its own.
  static get all(): Asked[] {
    return [...Contents.kinds].flatMap(kind => this.rooms.flatMap(room => [0, 1, 2, 3].flatMap(age =>
      this.themes.map(theme => ({ name: `${room}/${kind}/${age}/${theme ?? 'bare'}`, kind, room, age, theme })))));
  }
  static words(asked: Asked): string[] {
    const held = Contents.of(asked)!;
    return [held.title, ...held.says, ...(held.books ?? []).flatMap(b => [b.title, ...b.note ? [b.note] : []])];
  }
}

describe('what a thing holds that the map drew for itself', () => {
  it('is the same for the same thing whenever it is asked, and another for the shelf beside it', () => {
    const first = Shelves.all.map(a => Contents.of(a));
    expect([...Shelves.all].reverse().map(a => Contents.of(a)).reverse()).toEqual(first);
    expect(Contents.of(Shelves.library(1, 'abbey/library/shelf/2'))).not.toEqual(Contents.of(Shelves.library(1)));
  });

  it('is fitted to its age: two libraries of different ages hold different books', () => {
    const old = new Set(Shelves.titles(3)), shared = Shelves.titles(0).filter(t => old.has(t));
    expect(shared).toEqual([]);
  });

  it('is whole sentences with every name set in, no title twice on a shelf, and no find promised', () => {
    const words = Shelves.all.flatMap(a => Shelves.words(a));
    expect(words.filter(w => !w.trim() || /[{}]|undefined|\[object/.test(w))).toEqual([]);
    const finds = /\b(you|gold pieces|treasure|hidden|secret|magic|key|worth|valuable)\b/i;
    expect(words.filter(w => finds.test(w))).toEqual([]);
    for (const { books = [] } of Shelves.all.map(a => Contents.of(a)!)) {
      expect(new Set(books.map(b => b.title)).size).toBe(books.length);
      expect(books.length).toBeLessThanOrEqual(Contents.spines.books);
    }
  });

  it('has words of its own on every tomb of a floor, the same whatever order the tombs are named in', () => {
    const tombs = Array.from({ length: 20 }, (_, n) => `crypt/tomb/${n}`);
    const cut = (named: string[]) => tombs.map(name =>
      Contents.of({ name, kind: 'tomb', room: 'crypt', age: 2, tombs: named })!.says.find(s => s.startsWith('Cut in the stone'))!);
    expect(new Set(cut(tombs)).size).toBe(tombs.length);
    expect(cut([...tombs].reverse())).toEqual(cut(tombs));
  });

  it('is nothing for a kind that the world has no answer for yet', () => {
    expect(Contents.of({ name: 'hall/pillar/1', kind: 'pillar', room: 'hall' })).toBeUndefined();
  });
});
