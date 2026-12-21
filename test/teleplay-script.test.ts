import { describe, expect, it } from 'bun:test';
import { Teleplay, type Beat } from '../scripts/teleplay';

// scripts/teleplay.ts (the owner, 6 December): a run written as a radio script. Speakers are the engine's (a line's
// `by`, else the act's speaker), the words lifted out of their quotation marks, the rest an indication in brackets;
// scenes cut by place, talk, fight and day; nothing invented but the headings and marked [EDITOR] lines.
const beat = (b: Partial<Beat>): Beat => ({ turn: 0, chose: '', said: [], place: 'the pit', day: 0, fight: false, ...b });
const beats = [
  beat({ chose: 'Strike a light', said: [{ kind: 'event', text: 'Sparks, then flame.' }] }),
  beat({ turn: 1, chose: 'Swear to Wenna', talk: 'Wenna', said: [{ kind: 'speech', text: '‘A spy,’ she says. She picks up the rope.', by: 'Wenna' }] }),
  beat({ turn: 2, chose: 'Up to the cellar', place: 'the cellar' }),
];
describe('the teleplay script', () => {
  it('records the visible label of a led command while preferring an exact row id', () => {
    const way = { id: 'exit:cellar', does: 'go(stairs,cellar)', label: 'Up to the cellar' };
    expect(Teleplay.label([way], way.does)).toBe(way.label);
    expect(Teleplay.label([way, { id: way.does, label: 'Take the stair' }], way.does)).toBe('Take the stair');
    expect(Teleplay.label([], 'absent')).toBe('absent');
  });
  it('lifts speech by the engine\'s speaker and brackets what is seen', () => {
    expect(Teleplay.dialogue(beats).split('\n')).toEqual(['[chooses: Strike a light]', '[Sparks, then flame.]',
      '[chooses: Swear to Wenna]', 'WENNA. A spy.', '[She picks up the rope.]', '[chooses: Up to the cellar]']);
  });
  it('cuts scenes by the engine\'s semantics, and marks every line it adds', () => {
    const d = Teleplay.dramatic(beats);
    expect(d).toContain('== ACT. DAY 1 ==');
    expect(d).toContain('-- SCENE. the pit, with Wenna --');
    expect(d).toContain('-- SCENE. the cellar --\n[chooses: Up to the cellar]\n[EDITOR: nothing is told here.]');
    expect(Teleplay.full(beats)).toContain('> Swear to Wenna\n‘A spy,’ she says. She picks up the rope.');
  });
});
