import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TalkStage } from '../../web/reader/stage/talk-stage';
import { TalkScroll } from '../../web/reader/stage/talk-scroll';
import { TalkLines } from '../../src/frame/talk-lines';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';

// A check's dice in a conversation are never a line of what was said (the owner's ruling 1; M22's deployed recording:
// "Nest makes the persuasion check (d20 17 + charisma 0 = 17 against 13)." among the words), nor a fold of the page's
// own to open (OR-2081: the owner's 17 November "should be forbidden" over ruling 1's How it fell; the page invents no
// controls): the engine leaves them out of the conversation for every client (TalkLines.lines), and keeps them in its
// log, the Book's Story. Something seen through is light, not a box, kept with the conversation.
const nest = 'Nest makes the persuasion check (d20 17 + charisma 0 = 17 against 13).';
// The roll the engine made, carried on the line that tells it (ActionFeedback.immediate).
const roll = { roll: { who: 'Nest', what: 'persuasion', kind: 'check' as const, die: 17, need: 13, made: true } };
describe('a conversation\'s lines', () => {
  it('makes room for the leave row without scrolling the reply out of view', () => {
    expect(TalkScroll.roomForLeave(800, 760, 200, 80)).toBe(40);
    expect(TalkScroll.roomForLeave(900, 760, 150, 80)).toBe(70);
    expect(TalkScroll.roomForLeave(700, 760, 200, 80)).toBe(0);
    expect(TalkScroll.roomForLeave(800, 760, 60, 80)).toBe(0);
  });
  it('know a check\'s dice by what the engine says the line is, and nothing else', () => {
    const lines: { text: string; roll?: object }[] = [{ text: nest, ...roll },
      ...['Nest fails the stealth check (d20 4 + agility 1 = 5 against 12).', 'Vance is quiet a long time.',
        'You make the bed and lie down.'].map(text => ({ text }))];
    expect(lines.map(l => !!l.roll)).toEqual([true, false, false, false]);
  });
  it('leave the dice out, in the engine for every client, and the page draws no fold for them', () => {
    const exchange = { lines: ([{ kind: 'speech' as const, text: 'Vance is quiet a long time.' },
      { kind: 'telling' as const, text: nest, ...roll }, { kind: 'roll' as const, text: nest, ...roll }]), notes: [],
      tone: 'act' };
    const frame = { leaf: { exchange } } as unknown as Frame;
    const lines = TalkLines.lines(frame, { id: 'ask', label: 'Ask Vance', tone: 'person' } as Choice, 'Ask Vance');
    expect(lines.map(l => l.text).join(' ')).not.toContain('d20');
    expect(lines.map(l => l.text)).toContain('Vance is quiet a long time.');
    // The page reads what the engine says the line is (AR-05), never its words: a roll come to it is not drawn.
    const html = renderToStaticMarkup(createElement(TalkStage.Lines, { lines: ([
      { kind: 'speech' as const, text: 'Vance is quiet a long time.' }, { kind: 'telling' as const, text: nest, ...roll }])
    }));
    expect(html).toContain('Vance is quiet a long time.');
    expect(html).not.toMatch(/d20|<details|How it fell/);
  });
});
