import { describe, expect, it } from 'bun:test';
import { Prologue, type Moment } from '../../src/presentation/prologue';

// What a page is, said by the engine (CN-09, the owner, 14 November: "Go on" after the road meeting, one choice and no
// stakes, had been drawn as a webapp button): the opening's beats and the first aim after it are no act (the page
// moves on by itself after a reading time, the terminal continues); a moment of the life's forming is one act, or
// several.
const moment = (n: number): Moment => ({ id: 'w', text: 'Before the road, one trade fed you.',
  choices: Array.from({ length: n }, (_, i) => ({ label: `act ${i}`, command: `act${i}` })) });

describe('the opening\'s pages', () => {
  it('are no act, but for a moment, one act or several', () => {
    expect(Prologue.pages()).toEqual({ beats: 'none', after: 'none' });
    expect(Prologue.pages([moment(1)])).toEqual({ beats: 'none', moments: 'one', after: 'none' });
    expect(Prologue.pages([moment(3)]).moments).toBe('several');
    expect([Prologue.page(0), Prologue.page(1), Prologue.page(2)]).toEqual(['none', 'one', 'several']);
  });
});
