import { z } from 'zod';
import { PlayNarration } from './play-narration';
import { BookPage } from './books/book-page';
import { MercyBook } from './books/mercy-book';
import { TableBook } from './books/table-book';
import { WorldBook } from './books/world-book';

const titles = { world: 'The World: Imbar, its year, peoples, gods, past and planes',
  kingdom: 'The Kingdom: the one country a life begins in; read it for a room, or for a seed and what was planned',
  narrating: 'How to Narrate: the ground rules, and how a turn is told',
  table: 'The Table: preparing, people, secrets, danger, pace and tone',
  mercy: 'Mercy: ruling what the player tries and the menu does not offer' } as const;

// The five books a narrator studies (OR-14000, DR-675), each a few pages and read whole. They are made as they are
// asked for, from what the game itself reads, so that none can say what the game no longer does.
export class PlayBooks {
  static readonly shelf = Object.entries(titles).map(([id, about]) => ({ id, about }));
  static readonly ids = Object.keys(titles) as [keyof typeof titles, ...(keyof typeof titles)[]];
  static readonly asked = z.enum(this.ids).describe('Which book');
  // Every book but the Kingdom, which is of one country (PlayPlan.kingdom).
  static text(book: Exclude<keyof typeof titles, 'kingdom'>): string {
    switch (book) {
      case 'world': return WorldBook.write();
      case 'table': return TableBook.write();
      case 'mercy': return MercyBook.write();
      default: return BookPage.set('How to Narrate', PlayNarration.welcome, [
        ['Getting ready', PlayNarration.ready.map((line, i) => `${i + 1}. ${line}`)],
        ['Ground rules', PlayNarration.rules.map((line, i) => `${i + 1}. ${line}`)],
        ['In play', PlayNarration.guide.map(line => `- ${line}`)]]);
    }
  }
}
