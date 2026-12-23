import { describe, expect, it } from 'bun:test';
import type { Choice } from '../../src/presentation/choice-list';
import { TalkFocus } from '../../src/presentation/talk-focus';

// The rows of a talk do not change places between two presses with nothing changed about them (OR-10866;
// careful-reader-v3-8, P98 and P99: with the wagoner, "Help him" over "Leave him to it", and once he was asked what he
// was carrying, under it). What the place led with put one first; a question asked, it led no more, and the rows fell
// back to the order they were written in.
const said = (id: string): Choice => ({ id, label: id, tone: 'person', command: `ask(${id})`, does: 'ask' });
const [leave, help, load, road] = ['leave', 'help', 'load', 'road'].map(said) as [Choice, Choice, Choice, Choice];
const rows = (f: ReturnType<typeof TalkFocus.of>) => f.salient.map(c => c.id);

describe('the rows of a talk, from one press to the next', () => {
  it('stand in the order they stood, whatever led them there', () => {
    const first = rows(TalkFocus.of([leave, help, load], { asked: [], marked: ['ask(help)'] }));
    expect(first).toEqual(['help', 'leave', 'load']);
    expect(rows(TalkFocus.of([leave, help, load], { asked: ['load'], heard: first }))).toEqual(['help', 'leave']);
  });
  it('leave room for what is new, each of the rest in its order still', () => {
    const next = rows(TalkFocus.of([leave, help, load, road], { asked: ['load'], heard: ['help', 'leave', 'load'] }));
    expect([...next].sort()).toEqual(['help', 'leave', 'road']);
    expect(next.indexOf('help')).toBeLessThan(next.indexOf('leave'));
  });
});
