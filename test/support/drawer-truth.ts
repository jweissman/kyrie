import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Frame } from '../../src/creation/protocol';
import { Emphasis } from '../../src/presentation/emphasis';
import { Indicator } from '../../src/presentation/indicator';
import { SceneModel } from '../../src/presentation/scene';
import { QuestionMenu } from '../../src/frame/question-menu';
import { MenuTree } from '../../src/frame/menu-tree';
import { TalkStage } from '../../web/reader/stage/talk-stage';

// A person's likeness against the drawer the page draws for them (OR-201, OR-178; AGENTS.md: marks derive from the
// rows their drawer shows): the talk drawer rendered as the page renders it (TalkStage.View, opened on them, nothing
// asked yet), the tones its rows and its More… carry, and the likeness the engine gives them (Glance.likenesses).
// Both ways: the one tone the likeness is drawn in (Indicator, by its precedence) is drawn on the drawer's first page
// or on its More…, and a tone drawn anywhere on the drawer is among the likeness's aspects (a row is drawn in one tone
// too: one gold and blue is drawn gold). An aim that asks to speak with them is kept by the talk's opening, whose press
// has done it, and by no row of the drawer it opens (an innkeeper asked after work, a1's first inn: OR-13490). Each
// disagreement is said, by whom and which tones.
export class DrawerTruth {
  static of(frame: Frame): string[] {
    const out: string[] = [], scene = SceneModel.build(frame.screen), g = frame.leaf.glance;
    for (const sub of scene.subjects.filter(x => x.kind === 'person' || x.kind === 'companion')) {
      const aspects = g?.likenesses?.[sub.id]?.aspects ?? [], tone = Indicator.of({ aspects }).tone;
      const has = new Set<string>(aspects.flatMap(a => Emphasis.tones[a] ?? []));
      const rows = this.drawn(frame, sub.id);
      if (!rows) { continue; }
      const drawn = new Set([...rows, ...this.opening(frame, sub.id) ? [Emphasis.tones.undertaking!] : []]);
      const extra = [...drawn].filter(t => !has.has(t));
      if ((tone && !drawn.has(tone)) || extra.length) {
        out.push(`${sub.name}: likeness ${[...has].join('+') || 'plain'}, drawer ${[...drawn].join('+') || 'plain'}`);
      }
    }
    return out;
  }
  // Whether the followed aim's step with them is the talk's own opening, as the glance has it (Promoted.for).
  private static opening(frame: Frame, id: string): boolean {
    return !!frame.leaf.glance?.acts.some(a => a.subject === id && a.continues && !!a.for && a.for === a.command);
  }
  // The tones the drawer draws on its rows and its More…, nothing asked: none where no talk is drawn for them.
  static drawn(frame: Frame, id: string): Set<string> | undefined {
    const menu = QuestionMenu.drawn(MenuTree.framed(frame, { kind: 'talk', with: id, page: 0, trading: false }), 'here', []);
    if (!menu.talk) { return undefined; }
    const app = { state: { frame, asked: [], talk: [], open: [], keyed: false }, menu,
      props: { query: new URLSearchParams() }, trade: () => undefined } as never;
    const html = renderToStaticMarkup(createElement(TalkStage.View, { app, talk: menu.talk }));
    const rows = /<div class="answer">(.*)/s.exec(html)?.[1] ?? '';
    return new Set([...this.said(rows, this.ways(frame, id)).matchAll(/--tone-(\w+)/g)].map(m => m[1]!));
  }
  // The drawer's rows less the ways out of the talk, which bear the aim's step beyond it (OR-9501, OR-13285), as a way
  // bears where it goes: what is said to them is theirs, the place's gold is not.
  static said(rows: string, ways: string[]): string {
    const labels = ways.map(w => renderToStaticMarkup(createElement('span', null, w)).slice(6, -7));
    return rows.replace(/<li[^>]*>(?:(?!<li).)*?<\/li>/gs, li => labels.some(l => li.includes(l)) ? '' : li);
  }
  // The ways out of the talk with them that a page of it draws, by their words: the turn to the place or their leave,
  // and the way on (TalkOnward).
  static ways(frame: Frame, id: string, page = 0): string[] {
    const q = MenuTree.question(frame, { kind: 'talk', with: id, page, trading: false }).talk;
    return q ? [q.talk.leave.label, ...q.onward ? [q.onward.label] : []] : [];
  }
}
