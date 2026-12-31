import type { Frame } from '../creation/protocol';
import { MenuTree } from './menu-tree';
import { TalkQuestion } from './talk-question';
import { SheetTree, type Books, type SheetNode } from './sheet-tree';
import type { Menu, View } from './menu-model';
import { HeroPage } from './hero-page';
import { SheetMenu, type SheetAt, type SheetPage } from './sheet-menu';

// The menu a client draws of the frame's question (OR-2803: the page's own builder, MenuModel.build, retired), for the
// view it shows and the folds it has open, reading the question alone: in a talk, the talk's rows (TalkQuestion); a
// fight's hand (Question.fight); the pack (Question.books);
// a sheet read over the scene, the page of its own menu that is shown (SheetMenu: the character's, the notes', the
// log's), and a character's display page (HeroPage); else the resting scene (Question.resting) with its folds open.
// Which view, which of the company and which page of a sheet are still the client's (the map's and the sheets' focus
// are OR-1453 and OR-1454); a thing looked at is the session's, asked in place of the four (PlaceQuestion.asking).
// member: the one of the company whose page is shown, the first where none is; page: the page of the sheet's menu, its
// first where none is.
export class QuestionMenu {
  static readonly none: Menu = { sections: [], choices: [] };
  static drawn(frame: Pick<Frame, 'screen' | 'question' | 'combat' | 'rehearsal'> | undefined, view: View, open: string[],
    at: SheetAt = {}): Menu {
    if (!frame) { return this.none; }
    // A fight's own hand while it goes on, and its report's once it has ended, but for a page opened over the report.
    const fight = !!frame.combat && !(frame.combat.outcome && view !== 'here');
    const q = frame.question, opened = new Set(open), sheet = fight ? undefined : this.sheet(frame, view, at);
    if (sheet) { return this.paged(sheet); }
    if (view === 'hero' && !fight) {
      const shown = HeroPage.of(frame.screen, at.member, at.page);
      return { sections: [], choices: shown ? [...shown.rows, ...shown.rail] : [] };
    }
    if (!fight && view !== 'pack') {
      return (q?.talk && TalkQuestion.menu(frame)) ?? (q?.resting ? MenuTree.opened(q.resting, opened) : this.none);
    }
    return SheetTree.opened(fight ? q?.fight : this.book(q?.books, frame.screen, view, at.member), opened);
  }
  // The page shown of a sheet that is read over the scene; none for any other view.
  private static sheet(frame: Pick<Frame, 'screen' | 'question' | 'rehearsal'>, view: View, at: SheetAt): SheetPage | undefined {
    const books = frame.question?.books;
    if (view === 'company') {
      const sections = this.book(books, frame.screen, view, at.member)?.sections ?? [];
      return SheetMenu.character(frame.screen, sections, { ...at, dream: frame.rehearsal }, books?.notes);
    }
    return view === 'journal' ? SheetMenu.notes(books?.notes, at.page) : view === 'story' ? SheetMenu.log() : undefined;
  }
  // Its rows and its rail, as the menu every client draws.
  private static paged(page: SheetPage): Menu {
    return { page, sections: [{ id: `sheet:${page.id}`, title: page.ask, tone: 'member', glyph: '·', choices: page.rows }],
      choices: [...page.rows, ...page.rail] };
  }
  // The pack, or one of the company's own page: the one shown, the first where none is (or they are gone).
  static book(books: Books | undefined, screen: Frame['screen'], view: View, member?: string): SheetNode | undefined {
    const who = member && books?.company[member] ? member : screen.party[0]?.id;
    return view === 'pack' ? books?.pack : books?.company[who ?? ''];
  }
}
