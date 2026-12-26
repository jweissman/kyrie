import { describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FightStage } from '../../web/reader/stage/fight-stage';
import { ReaderApp } from '../../web/reader/reader-app';
import type { Frame } from '../../src/creation/protocol';

// What is still to do at a fight's end is the aim as the fight began (OR-10122; careful-reader-v3-3, P75): the half of
// the toll-silver counted out after Morrow yielded, told only on the page after, had made the aftermath read "You have
// the 50 coin you owe Myriil" over a purse of 21. An aim come of what followed is told with its cause, after.
describe('a fight\'s aftermath', () => {
  const drawn = (now: string, began?: string) => renderToStaticMarkup(createElement(FightStage.Aftermath, { app: {
    state: { frame: { combat: { allies: [] }, screen: { aims: [{ id: 'a', text: now, followed: true }] } },
      fight: { seen: 0, hp: {}, first: false, ...began ? { aim: began } : {} } } } as unknown as ReaderApp }));
  it('says the aim still to do as it stood when the fight began', () => {
    expect(drawn('Stop Morrow before noon.', 'Stop Morrow before noon.')).toContain('Stop Morrow before noon.');
  });
  // The mark of where the company last chose had dropped it at the first act, so that no fight but a foregone one ever
  // said what was still to do (OR-11904).
  it('keeps that aim past the company\'s own acts', () => {
    const { mark } = ReaderApp as unknown as { mark: (f: Frame, prev: object) => { aim?: string } };
    const frame = { combat: { exchanges: [], allies: [], foes: [] } } as unknown as Frame;
    expect(mark(frame, { seen: 0, hp: {}, first: true, aim: 'Stop Morrow before noon.' }).aim).toBe('Stop Morrow before noon.');
  });
  it('says no aim the fight\'s untold aftermath made', () => {
    expect(drawn('You have the 50 coin you owe Myriil.', 'Stop Morrow before noon.')).not.toContain('Still to do');
  });
});
