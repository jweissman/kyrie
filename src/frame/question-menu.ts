import type { Choice } from '../presentation/choice-list';
import { SceneModel, type Scene } from '../presentation/scene';
import { Attending } from '../presentation/attending';
import type { Frame } from '../creation/protocol';
import { MenuTree } from './menu-tree';
import { TalkQuestion } from './talk-question';
import { SheetTree, type Books, type SheetNode } from './sheet-tree';
import type { Menu, View } from './menu-model';
import { HeroPage } from './hero-page';
import { SheetMenu, type SheetAt, type SheetPage } from './sheet-menu';

// The menu a client draws of the frame's question (OR-2803: the page's own builder, MenuModel.build, retired), for the
// view it shows and the folds it has open, reading the question alone: in a talk, the talk's rows (TalkQuestion); a
// thing looked at, its page of the scene (Attending.thing); a fight's hand (Question.fight); the pack (Question.books);
// a sheet read over the scene, the page of its own menu that is shown (SheetMenu: the character's, the notes', the
// log's), and a character's display page (HeroPage); else the resting scene (Question.resting) with its folds open.
// Which view, which thing, which of the company and which page of a sheet are still the client's (the map's, the
// sheets' and examination's focus are OR-1452 to OR-1454).
// examined: the thing looked at; member: the one of the company whose page is shown, the first where none is; page:
// the page of the sheet's menu, its first where none is.
export class QuestionMenu {
  static readonly none: Menu = { sections: [], choices: [] };
  static drawn(frame: Pick<Frame, 'screen' | 'question' | 'combat'> | undefined, view: View, open: string[],
    at: SheetAt & { examined?: string } = {}): Menu {
    if (!frame) { return this.none; }
    // A fight's own hand while it goes on, and its report's once it has ended, but for a page opened over the report.
    const fight = !!frame.combat && !(frame.combat.outcome && view !== 'here');
    const q = frame.question, opened = new Set(open), sheet = fight ? undefined : this.sheet(frame, view, at);
    if (sheet) { return this.paged(sheet); }
    if (view === 'hero' && !fight) {
      return { sections: [], choices: HeroPage.of(frame.screen, at.member)?.rows ?? [] };
    }
    if (!fight && view !== 'pack') {
      const attended = q?.talk ? TalkQuestion.menu(frame) : at.examined
        ? this.examining(SceneModel.build(frame.screen), opened, at.examined) : undefined;
      return attended ?? (q?.resting ? MenuTree.opened(q.resting, opened) : this.none);
    }
    return SheetTree.opened(fight ? q?.fight : this.book(q?.books, frame.screen, view, at.member), opened);
  }
  // The page shown of a sheet that is read over the scene; none for any other view.
  private static sheet(frame: Pick<Frame, 'screen' | 'question'>, view: View, at: SheetAt): SheetPage | undefined {
    const books = frame.question?.books;
    if (view === 'company') {
      const sections = this.book(books, frame.screen, view, at.member)?.sections ?? [];
      return SheetMenu.character(frame.screen, sections, at, books?.notes);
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
  // A thing looked at: its acts by kind, each with the rows opened beneath it, and back.
  static examining(scene: Scene, opened: Set<string>, id: string): Menu | undefined {
    const examined = Attending.thing(scene, id);
    const choices = examined && [...examined.groups.flatMap(g => g.choices.flatMap(c => this.unfold(c, opened))),
      examined.back];
    return examined && { scene, examined, choices: choices!, sections: examined.groups.map(g => ({ id: g.title,
      title: g.title, tone: 'thing' as const, glyph: '·', choices: g.choices })) };
  }
  private static unfold(c: Choice, open: Set<string>): Choice[] {
    return [c, ...open.has(c.id) && c.children ? c.children.flatMap(k => this.unfold(k, open)) : []];
  }
}
