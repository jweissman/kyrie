import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { Grave } from '../../src/presentation/grave';
import { Focusing } from '../../src/session/focus';
import { Attending } from '../../src/presentation/attending';
import type { Frame } from '../../src/creation/protocol';
import { Played } from '../support/played';

// Which grave act has been chosen once is the session's (OR-2802), never a client's memory (the page's
// AppState.confirming had been it, the Spectrum taking it only through the page's own choose): a press on a row
// that asks arms it (Grave.press: the session's focus:arm, taking no time, a step as every focus command is), the
// question then saying it (Question.armed: its command and Grave.said), and pressed again it is done; anything else
// turned to or done lets it go. In a fight, within the battle's turn, the focus alone holds it (PlaySession.arm).
// Setting-independent: a one-way chute on the kernel.
const shaft = `
  Place top "the top of the shaft" is room at 0, 0 underground.
  Place pit "the bottom of the shaft" is room at 1, 0 underground.
  Place gallery "the gallery" is room at 0, 1 underground.
  Passage chute "the chute" is shaft between top and pit one way.
  Passage stair "the stair" is passage between top and gallery.
  Company party "You" of 1 at top.
  Goal false.`;
const ask = (t: Tiny) => {
  t.look();
  const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame);
  return { question: QuestionAsked.settle(t.session, framed), rows: Attending.all(framed.question!.resting!.choices) };
};
describe('a grave act chosen once', () => {
  it('is armed by the session and said by its question, then done when chosen again', async () => {
    const t = await Tiny.start(shaft, { horizon: [] });
    const { rows } = ask(t);
    let { question } = ask(t);
    const chute = rows.find(c => c.command && Grave.asks(c))!, elapsed = t.campaign.tickState.current.elapsed;
    expect(chute).toBeDefined();
    expect(question.armed).toBeUndefined();
    expect(question.told?.some(p => p.kind === 'asked')).toBeFalsy();
    const first = Grave.press(chute, question)!;
    expect(first).toBe(Focusing.arm(chute.command!));
    expect(Focusing.parse(first)).toEqual({ kind: 'arm', command: chute.command! });
    await Played.perform(t.session, first);
    ({ question } = ask(t));
    expect(question.armed).toEqual({ command: chute.command!, said: Grave.said(chute)! });
    // And told, whole, the last thing told (OR-10890), for every client.
    expect(question.told?.at(-1)).toEqual({ kind: 'asked', text: Grave.said(chute)! });
    expect(Grave.armed(chute, question)).toBe(Grave.said(chute));
    expect(t.campaign.tickState.current.elapsed).toBe(elapsed);
    expect(t.session.transcript.steps.at(-1)?.command).toBe(first);
    // Chosen again, it is the act itself.
    expect(Grave.press(chute, question)).toBe(chute.command);
    // A row that asks nothing is done at once.
    const stair = rows.find(c => c.command && !Grave.asks(c) && /gallery/.test(c.label))!;
    expect(Grave.press(stair, question)).toBe(stair.command);
  });
  it('is let go by anything else turned to or done', async () => {
    const t = await Tiny.start(shaft, { horizon: [] });
    const { rows } = ask(t), chute = rows.find(c => c.command && Grave.asks(c))!;
    await Played.perform(t.session, Focusing.arm(chute.command!));
    expect(t.session.focus.armed).toBe(chute.command);
    await Played.perform(t.session, 'focus:page:0');
    expect(ask(t).question.armed).toBeUndefined();
    await Played.perform(t.session, Focusing.arm(chute.command!));
    const stair = rows.find(c => c.command && /gallery/.test(c.label))!;
    await Played.perform(t.session, stair.command!);
    expect(t.session.focus.armed).toBeUndefined();
  });
  it('is held within a fight\'s turn by the focus alone, no step of the transcript', async () => {
    const t = await Tiny.start(shaft, { horizon: [] }), steps = t.session.transcript.steps.length;
    t.session.arm('flee');
    expect(t.session.focus.armed).toBe('flee');
    t.session.arm(undefined);
    expect(t.session.focus.armed).toBeUndefined();
    expect(t.session.transcript.steps.length).toBe(steps);
  });
});
