import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TalkStage } from '../../web/reader/stage/talk-stage';
import { TalkScroll } from '../../web/reader/stage/talk-scroll';
import { TalkLines } from '../../src/frame/talk-lines';
import type { ReaderApp } from '../../web/reader/reader-app';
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
  // A child for whom no child's painting is left (OR-12900) had been a grown stranger, or an empty frame.
  it('is held over the place itself, with nobody painted there, where whoever it is with has no painting of theirs', () => {
    const drawn = (subject: object) => {
      const wood = { id: 'region__old_woods', name: 'The old woods', kind: 'room' };
      const screen = { path: [{ id: 'region', name: 'Marshfen', kind: 'region' }, wood], place: wood, dark: false,
        region: { areas: [], terrain: 'forest', edges: [], within: {} }, expedition: { daylight: 'day' },
        date: { short: '', long: 'the 25th of Haysel; summer' } };
      const app = { menu: { talk: { subject: { kind: 'person', emblem: 'human', ...subject } } }, state: { frame: { screen } } };
      return renderToStaticMarkup(createElement(TalkStage.Sitter, { app: app as unknown as ReaderApp }));
    };
    expect(drawn({ faceless: true })).toMatch(/class="sitter nobody".*paintings\//s);
    expect(drawn({ faceless: true })).not.toContain('sitter-emblem');
    // One known by their people's emblem keeps it.
    expect(drawn({ emblem: 'goblin' })).toContain('sitter-emblem');
  });
});
