import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Frame } from '../../src/creation/protocol';
import { SceneModel } from '../../src/presentation/scene';
import { Attending } from '../../src/presentation/attending';
import { QuestionMenu } from '../../src/frame/question-menu';
import { MenuTree } from '../../src/frame/menu-tree';
import { TalkHire } from '../../src/frame/talk-hire';
import { TalkPages } from '../../src/frame/talk-pages';
import { TalkStage } from '../../web/reader/stage/talk-stage';

// A conversation held to the focus contract (OR-212; BRIEF §5B: the census extended to the rendered talk drawer, its
// paging and its focus): each person's talk drawer rendered as the page renders it (TalkStage.View, opened on them,
// nothing asked), every page of it as More… turns them. On every page the way out of it is drawn (the turn to the
// place's own rows, or their leave where they wait on an answer, by the corner's cross or a row: DR-332), nothing is
// drawn that is not an act of theirs the engine offers (the place's other acts recede) but the one way on from it
// (TalkOnward) and the rows that open a page of this same talk (what they can do, whoever would come along: TalkHire;
// what the company has of its own to say: TalkPages.own), and every topic the engine offers with them is drawn on one
// page or another (their topics together, none out of reach) but where they wait on an answer, and the rest on it
// (waits). What is sold is drawn under Trade, not among the topics. Each breach is said, by whom and what.
export class TalkTruth {
  private static readonly pagesOfTalk = new Set([TalkHire.brings, TalkPages.own.id]);
  static of(frame: Frame): string[] {
    const out: string[] = [];
    for (const sub of SceneModel.build(frame.screen).subjects.filter(x => x.kind === 'person')) {
      const pages = this.pages(frame, sub.id);
      if (!pages) { continue; }
      const theirs = Attending.all(sub.choices ?? []), ids = new Set(theirs.map(c => c.id));
      const drawn = new Set(pages.flat()), leaves = (a: string) => /[#:]leave$/.test(a);
      for (const [i, page] of pages.entries()) {
        if (!page.some(leaves)) { out.push(`${sub.name}: no way out of the talk on page ${i + 1}`); }
        const on = this.onward(frame, sub.id, i);
        for (const a of page.filter(x => !ids.has(x) && !leaves(x) && x !== on && !this.pagesOfTalk.has(x))) {
          out.push(`${sub.name}: drawn in their talk, not theirs: ${a}`);
        }
      }
      const topics = theirs.filter(c => c.command && /\/0:Talk\/0:/.test(c.id));
      if (this.waits(frame, sub.id, drawn)) { continue; }
      for (const t of topics.filter(c => !drawn.has(c.id))) { out.push(`${sub.name}: a topic out of reach: ${t.label}`); }
    }
    return out;
  }
  // Whether what else there is to say waits on the answer they are owed: the answers drawn, on a page with no other
  // after it, and the rest come once one is given (OR-13337: Holgar's news behind what is to be done of the boars).
  private static waits(frame: Frame, id: string, drawn: ReadonlySet<string>): boolean {
    const t = MenuTree.question(frame, { kind: 'talk', with: id, page: 0, trading: false }).talk;
    return !!t && t.page.of === 1 && t.answers.some(a => drawn.has(a.id));
  }
  // The way on from the talk with them that a page of it may draw, by the id of its row.
  static onward(frame: Frame, id: string, page: number): string | undefined {
    return MenuTree.question(frame, { kind: 'talk', with: id, page, trading: false }).talk?.onward?.id;
  }
  // The acts each page of their drawer draws, by the page's own ids, the cross that leaves it (PageAway) among them;
  // none where no talk is drawn for them.
  static pages(frame: Frame, id: string): string[][] | undefined {
    const menu = QuestionMenu.drawn(MenuTree.framed(frame, { kind: 'talk', with: id, page: 0, trading: false }), 'here', []);
    if (!menu.talk) { return undefined; }
    // The frame as the engine asks it at each page: what the page is gone back from by is its question's (WayOut).
    const asked = (page: number) => MenuTree.question(frame, { kind: 'talk', with: id, page, trading: false });
    const state = (page: number) => ({ frame: { ...frame, question: asked(page) }, asked: [], talk: [], open: [],
      keyed: false });
    const app = (page: number) => ({ state: state(page), menu, props: { query: new URLSearchParams() },
      trade: () => undefined }) as never;
    const html = (at: number) => renderToStaticMarkup(createElement(TalkStage.View,
      { app: app(at), talk: menu.talk!, at }));
    return Array.from({ length: asked(0).talk?.page.of ?? 1 }, (_, at) => html(at))
      .map(h => [...h.matchAll(/data-act="([^"]*)"|data-control="page-away"[^>]*data-action="([^"]*)"/g)]
        .map(m => this.text(m[1] ?? m[2]!)));
  }
  // An attribute's text as written in the markup.
  private static text(html: string): string {
    return html.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
  }
}
