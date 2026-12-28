import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Frame } from '../../src/creation/protocol';
import { SceneModel } from '../../src/presentation/scene';
import { Attending } from '../../src/presentation/attending';
import { QuestionMenu } from '../../src/frame/question-menu';
import { MenuTree } from '../../src/frame/menu-tree';
import { TalkQuestion } from '../../src/frame/talk-question';
import { TalkStage } from '../../web/reader/stage/talk-stage';

// A conversation held to the focus contract (OR-212; BRIEF §5B: the census extended to the rendered talk drawer, its
// paging and its focus): each person's talk drawer rendered as the page renders it (TalkStage.View, opened on them,
// nothing asked), every page of it as More… turns them. On every page the way out of the talk is drawn: the way on (the
// one act of the place that its page would light, OR-13285), or else the turn to the place, or their leave; and past
// their last page the turn to the place always. Nothing else is drawn that is not an act of theirs the engine offers
// (the place's other acts recede), and every topic the
// engine offers with them is drawn on one page or another (their topics together, none out of reach). What is sold
// is drawn under Trade, not among the topics. Each breach is said, by whom and what.
export class TalkTruth {
  static of(frame: Frame): string[] {
    const out: string[] = [];
    for (const sub of SceneModel.build(frame.screen).subjects.filter(x => x.kind === 'person')) {
      const talk = this.drawn(frame, sub.id);
      if (!talk) { continue; }
      const { pages, leave } = talk, turn = (a: string) => a === TalkQuestion.away.id || a.endsWith('#leave');
      const theirs = Attending.all(sub.choices ?? []), ids = new Set(theirs.map(c => c.id));
      const drawn = new Set(pages.flat());
      for (const [i, page] of pages.entries()) {
        if (!page.some(a => a === leave || turn(a))) { out.push(`${sub.name}: no way out of the talk on page ${i + 1}`); }
        for (const a of page.filter(x => !ids.has(x) && x !== leave && !turn(x))) {
          out.push(`${sub.name}: drawn in their talk, not theirs: ${a}`);
        }
      }
      if (!pages.at(-1)!.some(turn)) { out.push(`${sub.name}: no turn to the place past their last page`); }
      const topics = theirs.filter(c => c.command && /\/0:Talk\/0:/.test(c.id));
      for (const t of topics.filter(c => !drawn.has(c.id))) { out.push(`${sub.name}: a topic out of reach: ${t.label}`); }
    }
    return out;
  }
  // The acts each page of their drawer draws, by the page's own ids, and which of them is the way out of the talk
  // (Talk.leave); none where no talk is drawn for them.
  static drawn(frame: Frame, id: string): { pages: string[][]; leave: string } | undefined {
    const menu = QuestionMenu.drawn(MenuTree.framed(frame, { kind: 'talk', with: id, page: 0, trading: false }), 'here', []);
    if (!menu.talk) { return undefined; }
    const app = { state: { frame, asked: [], talk: [], open: [], keyed: false }, menu,
      props: { query: new URLSearchParams() }, trade: () => undefined } as never;
    const html = (at: number) => renderToStaticMarkup(createElement(TalkStage.View, { app, talk: menu.talk!, at }));
    const first = html(0), of = Number(/more-talk[\s\S]*?\d+ of (\d+)/.exec(first)?.[1] ?? 1);
    const pages = Array.from({ length: of }, (_, at) => at ? html(at) : first)
      .map(h => [...h.matchAll(/data-act="([^"]*)"|data-action="leave-talk"/g)]
        .map(m => m[1] === undefined ? TalkQuestion.away.id : this.text(m[1])));
    return { pages, leave: menu.talk.leave.id };
  }
  // An attribute's text as written in the markup.
  private static text(html: string): string {
    return html.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
  }
}
