import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tiny } from '../support/tiny';
import { QuestionMenu } from '../../src/frame/question-menu';
import { MenuTree } from '../../src/frame/menu-tree';
import { TalkQuestion } from '../../src/frame/talk-question';
import { Grave } from '../../src/presentation/grave';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';
import type { ReaderApp } from '../../web/reader/reader-app';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { Act } from '../../web/reader/stage/act';

// The frame's menu is not drawn differently by what a client remembers (OR-1455): a person attended to is the engine's
// question of a talk with them, its page and its trade the session's to ask (MenuModel.build keeps nothing asked,
// heard or traded of its own); and what a grave act says when chosen once is the engine's sentence, the same in every
// client (Grave.said: the Spectrum had said it in its own words, leaving out that it cannot be undone).
const yard = `
  Place yard "the yard" is room at 0, 0.
  Person ostler "the ostler" at yard { Role "ostler, who keeps the yard". }
  Company party "You" of 1 at yard.`;
describe('what a client remembers', () => {
  it('draws a person attended to as the engine\'s question of a talk with them, nothing of its own', async () => {
    const t = await Tiny.start(yard, { horizon: ['conflict'] });
    const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame) as Frame;
    const who = t.screen.people[0]!.id;
    for (const trading of [false, true]) {
      const menu = QuestionMenu.drawn(MenuTree.framed(frame, { kind: 'talk', with: who, page: 0, trading: trading }), 'here', []);
      const asked = MenuTree.question(frame, { kind: 'talk', with: who, page: 0, trading });
      expect(menu.choices).toEqual(TalkQuestion.menu({ screen: frame.screen, question: asked })!.choices);
      expect(menu.talk?.subject.id).toBe(who);
    }
  });
  it('says a grave act once in the engine\'s words, the same on the painted page and in the Spectrum', () => {
    const c: Choice = { id: 'jump', label: 'Jump into the well', tone: 'way', command: 'jump(well)',
      grave: 'there is no climbing back out' };
    const said = Grave.said(c)!;
    expect(said).toBe('There is no climbing back out. It cannot be undone. Choose it again to do it.');
    const app = { state: { frame: { screen: {}, leaf: {}, question: { focus: { kind: 'place' },
      armed: { command: c.command, said } } } },
      props: { query: new URLSearchParams() } };
    // Whole with the scene, its row under the hand saying only that it is chosen again (OR-11206).
    expect(ZxPlay.asked(app.state.frame as unknown as Frame).asked).toBe(said);
    expect(ZxPlay.row(app as unknown as ReaderApp, c, { depths: undefined }).say).toBe(`${Grave.again}.`);
    const draw = { app, index: new Map<string, number>(), open: new Set<string>() } as never;
    const html = renderToStaticMarkup(createElement(Act.View, { choice: c, draw }));
    // Whole on its row where the row has the room (RowAside.Fitted), else that it is chosen again.
    expect(html).toContain(`role="alert"><span class="whole">${said}</span>`);
    expect(html).toContain(`<span class="brief-said">${Grave.again}</span>`);
    expect(said.endsWith(`${Grave.again}.`)).toBe(true);
    expect(Grave.said({ ...c, grave: undefined })).toBeUndefined();
  });
});
